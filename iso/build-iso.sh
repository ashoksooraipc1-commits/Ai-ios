#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "ERROR: build-iso.sh must be run as root (sudo)."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LLAMA_BIN_DIR="${1:-$REPO_ROOT/.cache/llama-bin}"
OUT_DIR="${2:-$REPO_ROOT/dist-iso}"
WORK_DIR="/tmp/e41-iso-work"
ROOTFS="$WORK_DIR/chroot"
ISO_DIR="$WORK_DIR/iso"
ISO_NAME="e41-ai-os-debian12.iso"

if [ ! -x "$LLAMA_BIN_DIR/llama-cli" ]; then
  echo "ERROR: llama-cli not found at $LLAMA_BIN_DIR/llama-cli"
  exit 1
fi

echo "=== Preparing clean workspace ==="
rm -rf "$WORK_DIR" "$OUT_DIR"
mkdir -p "$ROOTFS" "$ISO_DIR/live" "$ISO_DIR/boot/grub" "$OUT_DIR"

cleanup() {
  for mp in dev/pts dev proc sys; do
    if mountpoint -q "$ROOTFS/$mp"; then
      umount -lf "$ROOTFS/$mp" || true
    fi
  done
}
trap cleanup EXIT

echo "=== Bootstrapping minimal Debian 12 (Bookworm) ==="
debootstrap \
  --arch=amd64 \
  --variant=minbase \
  --components=main,contrib,non-free,non-free-firmware \
  bookworm \
  "$ROOTFS" \
  http://deb.debian.org/debian

cat > "$ROOTFS/etc/apt/sources.list" <<'EOF'
deb http://deb.debian.org/debian bookworm main contrib non-free non-free-firmware
deb http://deb.debian.org/debian bookworm-updates main contrib non-free non-free-firmware
deb http://deb.debian.org/debian-security bookworm-security main contrib non-free non-free-firmware
EOF

echo "e41-ai-os" > "$ROOTFS/etc/hostname"
cat > "$ROOTFS/etc/hosts" <<'EOF'
127.0.0.1   localhost
127.0.1.1   e41-ai-os
EOF

# Mount virtual filesystems for chroot configuration
mount --bind /dev "$ROOTFS/dev"
mount --bind /dev/pts "$ROOTFS/dev/pts"
mount -t proc proc "$ROOTFS/proc"
mount -t sysfs sysfs "$ROOTFS/sys"
cp /etc/resolv.conf "$ROOTFS/etc/resolv.conf"

echo "=== Installing kernel, Wi-Fi firmware, and minimal tools ==="
chroot "$ROOTFS" /bin/bash -e <<'CHROOT_INSTALL'
export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y --no-install-recommends \
  linux-image-amd64 \
  live-boot \
  systemd-sysv \
  udev \
  dbus \
  kmod \
  network-manager \
  wpasupplicant \
  wireless-tools \
  rfkill \
  iproute2 \
  iputils-ping \
  curl \
  ca-certificates \
  python3 \
  ntfs-3g \
  dosfstools \
  e2fsprogs \
  parted \
  util-linux \
  procps \
  pciutils \
  kbd \
  nano \
  less \
  libgomp1 \
  libstdc++6 \
  libssl3 \
  grub-pc-bin \
  grub-efi-amd64 \
  grub-efi-amd64-bin \
  grub2-common \
  grub-common \
  initramfs-tools \
  efibootmgr \
  rsync \
  os-prober \
  firmware-linux-free \
  firmware-linux-nonfree \
  firmware-realtek \
  firmware-atheros \
  firmware-iwlwifi \
  firmware-misc-nonfree

# Clean root password for direct local console convenience
passwd -d root

# Enable NetworkManager only (keep RAM usage ultra-low)
systemctl enable NetworkManager.service || true

# Verify required installer tools actually exist before packing ISO
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
for req_bin in grub-install efibootmgr mkfs.ext4 blkid rsync; do
  if ! command -v "$req_bin" >/dev/null 2>&1; then
    echo "FATAL: Required tool missing in ISO rootfs: $req_bin"
    exit 1
  fi
done
if ! command -v ntfs-3g >/dev/null 2>&1 && ! command -v mount.ntfs-3g >/dev/null 2>&1; then
  echo "FATAL: Required tool missing in ISO rootfs: ntfs-3g"
  exit 1
fi
echo "Verified installer tools: grub-install ($(command -v grub-install)), efibootmgr, mkfs.ext4, blkid, rsync, ntfs-3g"

# Clean apt caches to keep ISO small
apt-get clean
rm -rf /var/lib/apt/lists/* /usr/share/doc/* /usr/share/man/* /usr/share/info/*
CHROOT_INSTALL

echo "=== Installing llama.cpp binary and config files ==="
mkdir -p "$ROOTFS/opt/llama" "$ROOTFS/etc/ai-os" "$ROOTFS/usr/local/bin" "$ROOTFS/mnt/aimodel"
cp -P "$LLAMA_BIN_DIR"/* "$ROOTFS/opt/llama/"
chmod +x "$ROOTFS/opt/llama/llama-cli"
ln -sf /opt/llama/llama-cli "$ROOTFS/usr/local/bin/llama-cli"
echo "/opt/llama" > "$ROOTFS/etc/ld.so.conf.d/llama.conf"
chroot "$ROOTFS" ldconfig || true

# Copy rootfs overlay (scripts, configs, auto-login profile)
cp -a "$SCRIPT_DIR/rootfs/." "$ROOTFS/"
chmod +x "$ROOTFS/usr/local/bin/ai-mount-aimodel"
chmod +x "$ROOTFS/usr/local/bin/ai-install-aimodel"
chmod +x "$ROOTFS/usr/local/bin/ai-menu.py"

# Unmount chroot virtual filesystems before packing squashfs
cleanup

echo "=== Copying kernel and initrd ==="
KERNEL="$(ls "$ROOTFS"/boot/vmlinuz-* | sort -V | tail -n1)"
INITRD="$(ls "$ROOTFS"/boot/initrd.img-* | sort -V | tail -n1)"
cp "$KERNEL" "$ISO_DIR/live/vmlinuz"
cp "$INITRD" "$ISO_DIR/live/initrd"

echo "=== Creating compressed squashfs (xz) ==="
mksquashfs "$ROOTFS" "$ISO_DIR/live/filesystem.squashfs" \
  -comp xz \
  -b 1M \
  -Xbcj x86 \
  -e boot/vmlinuz-* boot/initrd.img-*

echo "=== Writing GRUB boot menu (BIOS + UEFI hybrid) ==="
cat > "$ISO_DIR/boot/grub/grub.cfg" <<'EOF'
set default=0
set timeout=3

set menu_color_normal=light-gray/black
set menu_color_highlight=white/dark-gray

menuentry "E41 AI OS — Start Black Terminal Menu (Tanglish)" {
    linux /live/vmlinuz boot=live quiet loglevel=3 components systemd.show_status=0 vt.global_cursor_default=1 console=tty1
    initrd /live/initrd
}

menuentry "E41 AI OS — Safe Graphics Mode (nomodeset)" {
    linux /live/vmlinuz boot=live nomodeset quiet loglevel=3 components console=tty1
    initrd /live/initrd
}

menuentry "Reboot Laptop" {
    reboot
}

menuentry "Shutdown Laptop" {
    halt
}
EOF

echo "=== Generating hybrid ISO ($OUT_DIR/$ISO_NAME) ==="
grub-mkrescue \
  -o "$OUT_DIR/$ISO_NAME" \
  "$ISO_DIR" \
  -- -volid "E41_AI_OS"

echo "=== ISO build finished! ==="
ls -lh "$OUT_DIR/$ISO_NAME"
