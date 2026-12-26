#!/usr/bin/env python3
import getpass
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

ETC_DIR = Path("/etc/ai-os")
MOUNT_DIR = Path("/mnt/aimodel")
DEV_FILE = Path("/run/e41-aimodel-dev")
MODELS_JSON = ETC_DIR / "models.json"
DEFAULT_SETTINGS_JSON = ETC_DIR / "default_settings.json"
DEFAULT_PROMPT_TXT = ETC_DIR / "default_prompt.txt"
LLAMA_BIN = "/usr/local/bin/llama-cli"


def is_mounted_rw(path: Path) -> bool:
    if Path("/etc/e41-installed").exists():
        return True
    if not os.path.ismount(path):
        return False
    probe = path / ".e41_write_test"
    try:
        probe.write_text("ok")
        probe.unlink()
        return True
    except Exception:
        return False


def get_data_root() -> tuple[Path, bool]:
    """Return (data_dir, is_persistent_aimodel)."""
    if is_mounted_rw(MOUNT_DIR):
        (MOUNT_DIR / "models").mkdir(parents=True, exist_ok=True)
        (MOUNT_DIR / "config").mkdir(parents=True, exist_ok=True)
        return MOUNT_DIR, True
    fallback = Path("/tmp/aimodel")
    (fallback / "models").mkdir(parents=True, exist_ok=True)
    (fallback / "config").mkdir(parents=True, exist_ok=True)
    return fallback, False


def clear():
    os.system("clear")


def pause(msg="Enter azhuthunga menu-ku thirumba..."):
    try:
        input(f"\n{msg}")
    except (EOFError, KeyboardInterrupt):
        pass


def run_cmd(cmd: list[str], capture: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, text=True, capture_output=capture)


def load_models() -> list[dict]:
    with open(MODELS_JSON, "r", encoding="utf-8") as f:
        return json.load(f)


def load_settings(data_root: Path) -> dict:
    defaults = json.loads(DEFAULT_SETTINGS_JSON.read_text(encoding="utf-8"))
    cfg = data_root / "config" / "settings.json"
    if cfg.exists():
        try:
            saved = json.loads(cfg.read_text(encoding="utf-8"))
            defaults.update(saved)
        except Exception:
            pass
    return defaults


def save_settings(data_root: Path, settings: dict):
    cfg = data_root / "config" / "settings.json"
    cfg.parent.mkdir(parents=True, exist_ok=True)
    cfg.write_text(json.dumps(settings, indent=2), encoding="utf-8")


def load_prompt(data_root: Path) -> str:
    p = data_root / "config" / "system_prompt.txt"
    if p.exists():
        text = p.read_text(encoding="utf-8").strip()
        if text:
            return text
    return DEFAULT_PROMPT_TXT.read_text(encoding="utf-8").strip()


def save_prompt(data_root: Path, text: str):
    p = data_root / "config" / "system_prompt.txt"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text.strip() + "\n", encoding="utf-8")


def load_wifi_saved(data_root: Path) -> list[dict]:
    p = data_root / "config" / "wifi.json"
    if p.exists():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            return []
    return []


def save_wifi_entry(data_root: Path, ssid: str, password: str):
    items = [x for x in load_wifi_saved(data_root) if x.get("ssid") != ssid]
    items.insert(0, {"ssid": ssid, "password": password})
    p = data_root / "config" / "wifi.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(items, indent=2), encoding="utf-8")


def get_active_wifi() -> str:
    try:
        res = run_cmd(["nmcli", "-t", "-f", "ACTIVE,SSID", "dev", "wifi"], capture=True)
        for line in res.stdout.splitlines():
            if line.startswith("yes:"):
                return line.split(":", 1)[1] or "Connected"
    except Exception:
        pass
    return "Not connected"


def auto_connect_saved_wifi(data_root: Path):
    if get_active_wifi() != "Not connected":
        return
    saved = load_wifi_saved(data_root)
    if not saved:
        return
    try:
        run_cmd(["nmcli", "dev", "wifi", "rescan"], capture=True)
        res = run_cmd(["nmcli", "-t", "-f", "SSID", "dev", "wifi", "list"], capture=True)
        visible = {line.strip() for line in res.stdout.splitlines() if line.strip()}
        for entry in saved:
            ssid = entry.get("ssid", "")
            pw = entry.get("password", "")
            if ssid and ssid in visible:
                cmd = ["nmcli", "dev", "wifi", "connect", ssid]
                if pw:
                    cmd += ["password", pw]
                r = run_cmd(cmd, capture=True)
                if r.returncode == 0:
                    return
    except Exception:
        pass


def wifi_menu(data_root: Path, persistent: bool):
    clear()
    print("========================================")
    print("  WI-FI CONNECT  (Tanglish Guide)")
    print("========================================")
    print(f"Current Wi-Fi : {get_active_wifi()}")
    saved = load_wifi_saved(data_root)
    if saved:
        print(f"Saved Wi-Fi   : {', '.join(x['ssid'] for x in saved[:4])}")
    if not persistent:
        print("\nNote: 'aimodel' drive mount aagala — password reboot apram poidum.")
    print("\nArugula irukura Wi-Fi networks thedrom...")

    run_cmd(["rfkill", "unblock", "wifi"], capture=True)
    run_cmd(["nmcli", "radio", "wifi", "on"], capture=True)
    run_cmd(["nmcli", "dev", "wifi", "rescan"], capture=True)
    res = run_cmd(["nmcli", "-t", "-f", "SIGNAL,SECURITY,SSID", "dev", "wifi", "list"], capture=True)

    networks = []
    seen = set()
    for line in res.stdout.splitlines():
        parts = line.split(":", 2)
        if len(parts) < 3:
            continue
        sig, sec, ssid = parts[0].strip(), parts[1].strip(), parts[2].strip()
        if not ssid or ssid in seen:
            continue
        seen.add(ssid)
        networks.append((sig, sec or "Open", ssid))

    if not networks:
        print("\nWi-Fi networks kidaikkala.")
        print("1. Marupadiyum scan pannu")
        print("0. Back to Menu")
        ch = input("\nNumber type panni Enter: ").strip()
        if ch == "1":
            wifi_menu(data_root, persistent)
        return

    print("")
    for idx, (sig, sec, ssid) in enumerate(networks, start=1):
        print(f"  {idx}. {ssid:<28} ({sig}% | {sec})")
    print("  R. Rescan Wi-Fi")
    print("  0. Back to Menu")

    ch = input("\nWi-Fi number type panni Enter azhuthunga: ").strip().lower()
    if ch == "0" or not ch:
        return
    if ch == "r":
        wifi_menu(data_root, persistent)
        return
    if not ch.isdigit() or not (1 <= int(ch) <= len(networks)):
        print("Thappana number.")
        pause()
        return

    _, sec, ssid = networks[int(ch) - 1]
    pw = ""
    if sec != "Open" and sec != "--":
        print(f"\n'{ssid}' password type pannunga (screen-la kaattadhu, oru murai podhum):")
        pw = getpass.getpass("Password: ")

    print(f"\n'{ssid}' connect aagudhu...")
    cmd = ["nmcli", "dev", "wifi", "connect", ssid]
    if pw:
        cmd += ["password", pw]
    r = run_cmd(cmd, capture=True)
    if r.returncode == 0:
        save_wifi_entry(data_root, ssid, pw)
        print(f"\nSUCCESS! '{ssid}' connect aayiduchu & save aayiduchu.")
    else:
        print("\nConnect aagala! Password check pannunga.")
        if r.stderr.strip():
            print(r.stderr.strip())
    pause()


def resolve_hf_q4_url(repo: str, default_url: str) -> str:
    """Try Hugging Face API fallback if the exact filename ever changes."""
    api_url = f"https://huggingface.co/api/models/{repo}"
    try:
        req = urllib.request.Request(api_url, headers={"User-Agent": "e41-ai-os/1.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for sib in data.get("siblings", []):
            name = sib.get("rfilename", "")
            if name.lower().endswith(".gguf") and "q4_k_m" in name.lower():
                return f"https://huggingface.co/{repo}/resolve/main/{name}"
    except Exception:
        pass
    return default_url


def get_model_state(model: dict, model_path: Path) -> tuple[str, float]:
    """Return ('ready'|'partial'|'none', size_gb)."""
    part_path = model_path.with_name(model_path.name + ".part")
    if model_path.exists():
        sz_gb = model_path.stat().st_size / (1024 ** 3)
        expected = float(model.get("size_gb", 0.5))
        # Guard against older interrupted downloads saved without .part
        if sz_gb >= max(0.05, expected * 0.80):
            return "ready", sz_gb
        return "partial", sz_gb
    if part_path.exists():
        return "partial", part_path.stat().st_size / (1024 ** 3)
    return "none", 0.0


def download_model(model: dict, dest: Path, restart: bool = False) -> bool:
    part_path = dest.with_name(dest.name + ".part")
    if restart:
        for p in (part_path, dest):
            if p.exists():
                p.unlink()
    elif dest.exists() and not part_path.exists():
        # Move legacy partial file into .part so curl resumes it cleanly
        dest.rename(part_path)

    print(f"\nDownloading: {model['name']} (~{model['size_gb']:.2f} GB)")
    print("Internet cut aanaalum kavala illa — Menu 2-la Resume / Restart option varum.")
    print(f"Saving to: {dest}\n")

    url = model["url"]
    r = run_cmd(["curl", "-fL", "-C", "-", "--progress-bar", "-o", str(part_path), url])
    if r.returncode == 0 and part_path.exists() and part_path.stat().st_size > 50 * 1024 * 1024:
        part_path.replace(dest)
        return True

    print("\nDirect link-la problem / cut aayiduchu.")
    print("Hugging Face-la alternate link check pannrom...")
    alt_url = resolve_hf_q4_url(model["repo"], url)
    if alt_url != url:
        r2 = run_cmd(["curl", "-fL", "-C", "-", "--progress-bar", "-o", str(part_path), alt_url])
        if r2.returncode == 0 and part_path.exists() and part_path.stat().st_size > 50 * 1024 * 1024:
            part_path.replace(dest)
            return True

    if part_path.exists():
        done_mb = part_path.stat().st_size / (1024 * 1024)
        print(f"\nPause aayiduchu ({done_mb:.0f} MB saved in .part). Internet connect pannitu Resume pannunga!")
    else:
        print("\nDownload fail aayiduchu. Wi-Fi connect aagiruka nu check pannunga.")
    return False


def list_importable_partitions() -> list[dict]:
    """List non-aimodel NTFS/exFAT/FAT/ext4 partitions for safe read-only scanning."""
    parts = []
    try:
        res = run_cmd(["lsblk", "-lnpo", "NAME,TYPE"], capture=True)
        for line in res.stdout.splitlines():
            cols = line.split()
            if len(cols) != 2 or cols[1] != "part":
                continue
            dev = cols[0]
            if not dev.startswith("/dev/"):
                continue
            fstype = run_cmd(["blkid", "-s", "TYPE", "-o", "value", dev], capture=True).stdout.strip().lower()
            if fstype not in ("ntfs", "exfat", "vfat", "ext4"):
                continue
            lbl = run_cmd(["blkid", "-s", "LABEL", "-o", "value", dev], capture=True).stdout.strip()
            mp = run_cmd(["lsblk", "-no", "MOUNTPOINT", dev], capture=True).stdout.strip()
            if mp in ("/", "/mnt/aimodel", "/boot/efi"):
                continue
            if lbl.lower() == "aimodel":
                continue
            sz_str = run_cmd(["lsblk", "-bnro", "SIZE", dev], capture=True).stdout.strip()
            try:
                sz_bytes = int(sz_str)
            except ValueError:
                sz_bytes = 0
            if sz_bytes < 2 * (1024 ** 3):
                continue
            size_hr = run_cmd(["lsblk", "-nro", "SIZE", dev], capture=True).stdout.strip()
            parts.append({
                "dev": dev,
                "size": size_hr,
                "fstype": fstype,
                "label": lbl or "(Windows / Data)",
                "mountpoint": mp,
            })
    except Exception:
        pass
    return parts


def copy_with_progress(src: Path, dest: Path) -> bool:
    part = dest.with_name(dest.name + ".part")
    total = src.stat().st_size
    copied = 0
    chunk_size = 4 * 1024 * 1024
    try:
        with open(src, "rb") as fin, open(part, "wb") as fout:
            while True:
                buf = fin.read(chunk_size)
                if not buf:
                    break
                fout.write(buf)
                copied += len(buf)
                pct = (copied / total * 100.0) if total else 100.0
                mb_done = copied / (1024 ** 2)
                mb_tot = total / (1024 ** 2)
                sys.stdout.write(f"\rCopying: {mb_done:.0f} MB / {mb_tot:.0f} MB ({pct:.1f}%)   ")
                sys.stdout.flush()
        print("")
        part.replace(dest)
        return True
    except KeyboardInterrupt:
        print("\nCopy cancelled.")
        if part.exists():
            part.unlink()
        return False
    except Exception as e:
        print(f"\nCopy failed: {e}")
        if part.exists():
            part.unlink()
        return False


def import_from_windows_menu(data_root: Path):
    clear()
    print("========================================")
    print("  IMPORT .gguf FROM WINDOWS  (Read-Only)")
    print("========================================")
    print("Note: Windows C: / D: drive-a READ-ONLY mode-la mattum")
    print("open pannrom — oru file kooda edit/delete aagadhu (100% safe!).")
    print("----------------------------------------")

    parts = list_importable_partitions()
    if not parts:
        print("\nScan panna suitable drive (C: / D: / USB) kidaikkala.")
        pause()
        return

    for idx, p in enumerate(parts, start=1):
        print(f"  {idx}. {p['dev']:<12} {p['size']:>6}  {p['fstype']:<6}  {p['label']}")
    print("  0. Back")

    ch = input("\nEndha drive-la .gguf models iruku? Number type pannunga: ").strip()
    if ch == "0" or not ch:
        return
    if not ch.isdigit() or not (1 <= int(ch) <= len(parts)):
        print("Thappana number.")
        pause()
        return

    target = parts[int(ch) - 1]
    ro_mp = Path("/tmp/e41-win-ro")
    ro_mp.mkdir(parents=True, exist_ok=True)
    mounted_here = False
    scan_root = Path(target["mountpoint"]) if target["mountpoint"] else ro_mp

    try:
        if not target["mountpoint"]:
            print(f"\nMounting {target['dev']} safely in READ-ONLY mode...")
            if target["fstype"] == "ntfs":
                r = run_cmd(["mount", "-t", "ntfs-3g", "-o", "ro,utf8", target["dev"], str(ro_mp)], capture=True)
            else:
                r = run_cmd(["mount", "-o", "ro", target["dev"], str(ro_mp)], capture=True)
            if r.returncode != 0:
                print("Mount fail aayiduchu! Windows Fast Startup ON irundhaa Restart pannitu try pannunga.")
                if r.stderr.strip():
                    print(r.stderr.strip())
                pause()
                return
            mounted_here = True

        print("Searching for .gguf model files (Windows/Program Files skip pannrom — fast!)...")
        skip_dirs = {
            "windows", "program files", "program files (x86)",
            "$recycle.bin", "system volume information", "recovery",
            "perflogs", "node_modules", ".git",
        }
        found: list[Path] = []
        for cur_root, dirs, files in os.walk(scan_root):
            dirs[:] = [d for d in dirs if d.lower() not in skip_dirs]
            for fn in files:
                if fn.lower().endswith(".gguf"):
                    full = Path(cur_root) / fn
                    try:
                        if full.stat().st_size >= 50 * 1024 * 1024:
                            found.append(full)
                    except Exception:
                        pass

        if not found:
            print("\nIndha drive-la .gguf model file (>50 MB) kidaikkala.")
            pause()
            return

        found.sort(key=lambda x: x.name.lower())
        free_gb = shutil.disk_usage(data_root).free / (1024 ** 3)
        clear()
        print("========================================")
        print(f"  FOUND {len(found)} .gguf MODEL(S)")
        print("========================================")
        print(f"aimodel Free Space : {free_gb:.1f} GB")
        print("----------------------------------------")
        for idx, fpath in enumerate(found, start=1):
            sz_gb = fpath.stat().st_size / (1024 ** 3)
            rel = str(fpath).replace(str(scan_root), "").lstrip("/")
            print(f"  {idx}. {fpath.name}  ({sz_gb:.2f} GB)")
            print(f"     Path: {rel}")
        print("----------------------------------------")
        print("  0. Back")

        pick = input("\nImport panna model number type panni Enter: ").strip()
        if pick == "0" or not pick:
            return
        if not pick.isdigit() or not (1 <= int(pick) <= len(found)):
            print("Thappana number.")
            pause()
            return

        src = found[int(pick) - 1]
        sz_gb = src.stat().st_size / (1024 ** 3)
        if sz_gb + 0.3 > free_gb:
            print(f"\nSpace pathala! Need ~{sz_gb:.2f} GB, free {free_gb:.1f} GB.")
            pause()
            return

        dest = data_root / "models" / src.name
        print(f"\nImporting '{src.name}' -> {dest}")
        if copy_with_progress(src, dest):
            print(f"\nSUCCESS! '{src.name}' import aayiduchu. Menu 2-la direct-a chat pannalaam!")
        pause()
    finally:
        if mounted_here:
            run_cmd(["umount", str(ro_mp)], capture=True)


def list_all_models(data_root: Path) -> list[dict]:
    """Return the 5 curated models PLUS any extra imported .gguf files."""
    curated = load_models()
    known_names = {m["filename"].lower() for m in curated}
    extra = []
    models_dir = data_root / "models"
    if models_dir.exists():
        for p in sorted(models_dir.iterdir(), key=lambda x: x.name.lower()):
            if p.is_file() and p.name.lower().endswith(".gguf") and p.name.lower() not in known_names:
                sz_gb = p.stat().st_size / (1024 ** 3)
                extra.append({
                    "id": f"custom-{p.stem}",
                    "name": p.stem,
                    "role": "Imported from Windows",
                    "size_gb": round(sz_gb, 2),
                    "ram_needed_gb": round(sz_gb + 1.2, 1),
                    "speed_note": "Custom .gguf",
                    "fit_note": "7 GB RAM-ku OK" if sz_gb <= 4.5 else "Periya model — RAM tight aagalam",
                    "repo": "",
                    "filename": p.name,
                    "url": "",
                    "custom": True,
                })
    return curated + extra


def detect_llama_flags() -> str:
    try:
        res = run_cmd([LLAMA_BIN, "--help"], capture=True)
        return (res.stdout or "") + "\n" + (res.stderr or "")
    except Exception:
        return ""


def get_ram_gb() -> tuple[float, float]:
    total_kb = 0
    avail_kb = 0
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemTotal:"):
                total_kb = int(line.split()[1])
            elif line.startswith("MemAvailable:"):
                avail_kb = int(line.split()[1])
    except Exception:
        pass
    return total_kb / (1024 * 1024), avail_kb / (1024 * 1024)


def run_chat(model: dict, model_path: Path, data_root: Path):
    settings = load_settings(data_root)
    sys_prompt = load_prompt(data_root)
    help_text = detect_llama_flags()

    threads = int(settings.get("threads", 0))
    if threads <= 0:
        threads = max(1, os.cpu_count() or 2)

    cmd = [
        LLAMA_BIN,
        "-m", str(model_path),
        "--n-gpu-layers", "0",
        "-t", str(threads),
        "-c", str(settings.get("ctx_size", 2048)),
        "-n", str(settings.get("max_tokens", 512)),
        "--temp", str(settings.get("temperature", 0.7)),
        "--top-k", str(settings.get("top_k", 40)),
        "--top-p", str(settings.get("top_p", 0.9)),
    ]

    def has_flag(flag: str) -> bool:
        return bool(re.search(rf"(?<![\w-]){re.escape(flag)}(?![\w-])", help_text))

    # Interactive conversation flag (avoid false match with --no-cnv)
    if has_flag("--conversation") or has_flag("-cnv"):
        cmd.append("-cnv")
    elif has_flag("-i") and not has_flag("--no-conversation"):
        cmd.append("-i")

    # System prompt flag (varies across llama.cpp versions)
    if has_flag("--system-prompt"):
        cmd += ["--system-prompt", sys_prompt]
    elif has_flag("-sys"):
        cmd += ["-sys", sys_prompt]

    # Thinking ON / OFF toggle (prevents slow thinking output on Gemma 4 / Qwen 3)
    thinking_on = bool(settings.get("thinking", False))
    if not thinking_on:
        if has_flag("--reasoning-budget"):
            cmd += ["--reasoning-budget", "0"]
        elif has_flag("--reasoning"):
            cmd += ["--reasoning", "off"]
        if has_flag("--chat-template-kwargs"):
            cmd += ["--chat-template-kwargs", '{"enable_thinking":false}']
    else:
        if has_flag("--reasoning"):
            cmd += ["--reasoning", "on"]
        if has_flag("--chat-template-kwargs"):
            cmd += ["--chat-template-kwargs", '{"enable_thinking":true}']

    clear()
    print("========================================")
    print(f"  CHAT: {model['name']}")
    print("========================================")
    print("Mode     : CPU only (Lenovo E41-15 safe flags)")
    print(f"Thinking : {'ON' if thinking_on else 'OFF (Fast reply)'}")
    print(f"Threads  : {threads} | Context: {settings.get('ctx_size', 2048)} | Temp: {settings.get('temperature', 0.7)}")
    print("Guide    : Tanglish-la type pannunga. Menu-ku thirumba Ctrl+C azhuthunga.")
    print("----------------------------------------\n")

    try:
        subprocess.run(cmd)
    except KeyboardInterrupt:
        pass
    except FileNotFoundError:
        print(f"ERROR: {LLAMA_BIN} kidaikkala!")
    pause("Chat mudinjadhu. Enter azhuthunga menu-ku thirumba...")


def models_menu(data_root: Path, persistent: bool):
    while True:
        clear()
        models = list_all_models(data_root)
        total_ram, avail_ram = get_ram_gb()
        free_gb = shutil.disk_usage(data_root).free / (1024 ** 3)
        print("========================================")
        print("  AI MODELS & CHAT  (Tanglish Guide)")
        print("========================================")
        print(f"RAM Available : {avail_ram:.1f} GB / {total_ram:.1f} GB | Disk Free: {free_gb:.1f} GB")
        print(f"Storage       : {data_root}/models ({'aimodel SSD' if persistent else 'TEMP RAM'})")
        print("----------------------------------------")
        for idx, m in enumerate(models, start=1):
            p = data_root / "models" / m["filename"]
            if m.get("custom"):
                state, sz = "ready", m["size_gb"]
            else:
                state, sz = get_model_state(m, p)
            if state == "ready":
                badge = "READY"
            elif state == "partial":
                badge = f"RESUME: {sz:.2f} GB"
            else:
                badge = "DOWNLOAD"
            print(f"  {idx}. {m['name']}  [{badge}]")
            print(f"     Role  : {m['role']} | Size: {m['size_gb']:.2f} GB | {m['speed_note']}")
            print(f"     RAM   : {m['fit_note']}")
        print("----------------------------------------")
        print("  I. Import .gguf from Windows C: / D: / USB (Read-Only Safe)")
        print("  D. Delete a downloaded / partial model")
        print("  0. Back to Menu")

        ch = input("\nNumber / I / D type panni Enter azhuthunga: ").strip().lower()
        if ch == "0" or not ch:
            return
        if ch == "i":
            import_from_windows_menu(data_root)
            continue
        if ch == "d":
            pick = input("Delete panna model number type pannunga (0=cancel): ").strip()
            if pick.isdigit() and 1 <= int(pick) <= len(models):
                dm = models[int(pick) - 1]
                dp = data_root / "models" / dm["filename"]
                dpart = dp.with_name(dp.name + ".part")
                confirm = input(f"'{dm['name']}' delete pannalama? (y/n): ").strip().lower()
                if confirm == "y":
                    for f in (dp, dpart):
                        if f.exists():
                            f.unlink()
                    print("Deleted!")
                    pause()
            continue

        if not ch.isdigit() or not (1 <= int(ch) <= len(models)):
            print("Thappana number.")
            pause()
            continue

        m = models[int(ch) - 1]
        dest = data_root / "models" / m["filename"]
        if m.get("custom"):
            run_chat(m, dest, data_root)
            continue

        state, sz = get_model_state(m, dest)
        if state == "ready":
            run_chat(m, dest, data_root)
            continue

        if state == "partial":
            clear()
            print(f"Model: {m['name']} — Pathiyil ninnu poiruku ({sz:.2f} GB saved).")
            print("----------------------------------------")
            print("  1. Resume download (ninnadhu irundhu continue)")
            print("  2. Delete partial & Restart from 0%")
            print("  0. Cancel")
            sub = input("\nSelect: ").strip()
            if sub == "0" or not sub:
                continue
            if get_active_wifi() == "Not connected":
                print("\nWi-Fi connect aagala! First Menu -> 1. Wi-Fi connect pannunga.")
                pause()
                continue
            ok = download_model(m, dest, restart=(sub == "2"))
            if not ok:
                pause()
                continue
            run_chat(m, dest, data_root)
            continue

        # state == "none"
        if get_active_wifi() == "Not connected":
            print("\nWi-Fi connect aagala! First Menu -> 1. Wi-Fi connect pannunga.")
            pause()
            continue
        ok = download_model(m, dest, restart=False)
        if not ok:
            pause()
            continue
        run_chat(m, dest, data_root)


def settings_menu(data_root: Path):
    while True:
        clear()
        s = load_settings(data_root)
        prompt = load_prompt(data_root)
        cpu_count = os.cpu_count() or 2
        threads_label = f"Auto ({cpu_count})" if int(s["threads"]) <= 0 else str(s["threads"])

        print("========================================")
        print("  SETTINGS  (Thinking / Prompt / Params)")
        print("========================================")
        print(f"  1. Thinking Mode  : {'ON' if s['thinking'] else 'OFF (Recommended — Fast)'}")
        print(f"  2. System Prompt  : {prompt[:52]}{'...' if len(prompt) > 52 else ''}")
        print(f"  3. Temperature    : {s['temperature']}")
        print(f"  4. Top-K          : {s['top_k']}")
        print(f"  5. Top-P          : {s['top_p']}")
        print(f"  6. Context Size   : {s['ctx_size']} tokens")
        print(f"  7. Max Reply      : {s['max_tokens']} tokens")
        print(f"  8. CPU Threads    : {threads_label}")
        print("  9. Reset Defaults")
        print("  0. Back to Menu")

        ch = input("\nMaatha vendiya number type panni Enter: ").strip()
        if ch == "0" or not ch:
            return
        elif ch == "1":
            s["thinking"] = not bool(s["thinking"])
            save_settings(data_root, s)
        elif ch == "2":
            clear()
            print("Current System Prompt:")
            print("----------------------------------------")
            print(prompt)
            print("----------------------------------------")
            print("1. Puthiyadha type pannu")
            print("2. Tanglish default-ku reset pannu")
            print("0. Cancel")
            sub = input("\nSelect: ").strip()
            if sub == "1":
                new_p = input("\nNew System Prompt (Enter azhuthi save):\n> ").strip()
                if new_p:
                    save_prompt(data_root, new_p)
                    print("Saved!")
                    pause()
            elif sub == "2":
                save_prompt(data_root, DEFAULT_PROMPT_TXT.read_text(encoding="utf-8"))
                print("Default Tanglish prompt set aayiduchu!")
                pause()
        elif ch == "3":
            val = input(f"New Temperature (0.0 - 2.0) [{s['temperature']}]: ").strip()
            try:
                f = float(val)
                if 0.0 <= f <= 2.0:
                    s["temperature"] = round(f, 2)
                    save_settings(data_root, s)
            except ValueError:
                pass
        elif ch == "4":
            val = input(f"New Top-K (1 - 100) [{s['top_k']}]: ").strip()
            try:
                i = int(val)
                if 1 <= i <= 100:
                    s["top_k"] = i
                    save_settings(data_root, s)
            except ValueError:
                pass
        elif ch == "5":
            val = input(f"New Top-P (0.1 - 1.0) [{s['top_p']}]: ").strip()
            try:
                f = float(val)
                if 0.1 <= f <= 1.0:
                    s["top_p"] = round(f, 2)
                    save_settings(data_root, s)
            except ValueError:
                pass
        elif ch == "6":
            val = input(f"New Context Size (512 / 1024 / 2048 / 4096) [{s['ctx_size']}]: ").strip()
            try:
                i = int(val)
                if 256 <= i <= 8192:
                    s["ctx_size"] = i
                    save_settings(data_root, s)
            except ValueError:
                pass
        elif ch == "7":
            val = input(f"New Max Reply Tokens (128 - 4096) [{s['max_tokens']}]: ").strip()
            try:
                i = int(val)
                if 64 <= i <= 4096:
                    s["max_tokens"] = i
                    save_settings(data_root, s)
            except ValueError:
                pass
        elif ch == "8":
            val = input(f"CPU Threads (0 = Auto, 1 - {cpu_count}) [{s['threads']}]: ").strip()
            try:
                i = int(val)
                if 0 <= i <= 16:
                    s["threads"] = i
                    save_settings(data_root, s)
            except ValueError:
                pass
        elif ch == "9":
            save_settings(data_root, json.loads(DEFAULT_SETTINGS_JSON.read_text(encoding="utf-8")))
            save_prompt(data_root, DEFAULT_PROMPT_TXT.read_text(encoding="utf-8"))
            print("All settings default-ku reset aayiduchu.")
            pause()


def status_menu(data_root: Path, persistent: bool):
    clear()
    total_ram, avail_ram = get_ram_gb()
    used_ram = max(0.0, total_ram - avail_ram)
    pct = (used_ram / total_ram * 100.0) if total_ram > 0 else 0.0

    usage = shutil.disk_usage(data_root)
    free_gb = usage.free / (1024 ** 3)
    total_gb = usage.total / (1024 ** 3)
    dev_info = DEV_FILE.read_text().strip() if DEV_FILE.exists() else "Not mounted (RAM mode)"

    print("========================================")
    print("  SYSTEM STATUS  (RAM / Disk / Process)")
    print("========================================")
    print(f"RAM Usage     : {used_ram:.2f} GB / {total_ram:.2f} GB ({pct:.0f}% used)")
    print(f"RAM Free      : {avail_ram:.2f} GB (AI models-ku available)")
    print(f"Wi-Fi         : {get_active_wifi()}")
    print(f"aimodel Drive : {dev_info}")
    print(f"Disk Free     : {free_gb:.1f} GB / {total_gb:.1f} GB")
    print("----------------------------------------")
    print("llama.cpp Build Info:")
    info_file = Path("/opt/llama/BUILD_INFO.txt")
    if info_file.exists():
        for line in info_file.read_text().splitlines():
            print(f"  {line}")
    print("----------------------------------------")
    print("Top Running Processes:")
    res = run_cmd(["ps", "-eo", "pid,comm,pmem,pcpu", "--sort=-pmem"], capture=True)
    for line in res.stdout.splitlines()[:10]:
        print(f"  {line}")
    pause()


def install_guide_menu(data_root: Path, persistent: bool):
    clear()
    boot_mode = "UEFI" if Path("/sys/firmware/efi").exists() else "Legacy BIOS"
    dev_info = DEV_FILE.read_text().strip() if DEV_FILE.exists() else "aimodel partition not found"
    installed = Path("/etc/e41-installed").exists()

    print("========================================")
    print("  INSTALL TO 'aimodel'  (30 GB Dual-Boot)")
    print("========================================")
    print(f"Boot Mode     : {boot_mode}")
    print(f"aimodel Drive : {dev_info}")
    print(f"OS Status     : {'INSTALLED on SSD' if installed else 'Running from Pendrive (Live)'}")

    if installed:
        print("\nSuper! Indha OS already unga 'aimodel' SSD-la install aayiduchu.")
        print("Pendrive illamale direct-a boot panna mudiyum!")
        pause()
        return

    print("\nCurrent partitions:")
    res = run_cmd(["lsblk", "-o", "NAME,SIZE,FSTYPE,LABEL,MOUNTPOINT"], capture=True)
    print(res.stdout)
    print("----------------------------------------")
    print("  1. INSTALL E41 AI OS to 'aimodel' (Dual-Boot with Windows)")
    print("     (Windows C:, D:, EFI format PANNAMAATTOM — 100% safe!)")
    print("  0. Back to Menu")
    print("----------------------------------------")

    ch = input("\nNumber type panni Enter azhuthunga: ").strip()
    if ch == "1":
        run_cmd(["/usr/local/bin/ai-install-aimodel"])
        pause()


def main():
    data_root, persistent = get_data_root()
    auto_connect_saved_wifi(data_root)

    while True:
        data_root, persistent = get_data_root()
        total_ram, avail_ram = get_ram_gb()
        settings = load_settings(data_root)
        clear()
        print("========================================")
        print("  E41 AI OS  |  Debian 12 Black Menu")
        print("========================================")
        print(f"Wi-Fi    : {get_active_wifi()}")
        print(f"Storage  : {'aimodel (Saved)' if persistent else 'RAM Temp (aimodel not found)'}")
        print(f"RAM Free : {avail_ram:.1f} GB / {total_ram:.1f} GB | Thinking: {'ON' if settings['thinking'] else 'OFF'}")
        print("----------------------------------------")
        print("  1. Wi-Fi Connect          (Oru murai password)")
        print("  2. Models & Chat          (5 models + download)")
        print("  3. Settings               (Thinking / Prompt / Top-K / Top-P)")
        print("  4. Status                 (RAM / CPU / Process)")
        print("  5. Install to 'aimodel'   (30 GB Dual-Boot SSD)")
        print("  6. Terminal Shell         (Advanced commands)")
        print("  7. Reboot Laptop")
        print("  8. Shutdown Laptop")
        print("----------------------------------------")

        try:
            choice = input("Number type panni Enter azhuthunga: ").strip()
        except (EOFError, KeyboardInterrupt):
            continue

        if choice == "1":
            wifi_menu(data_root, persistent)
        elif choice == "2":
            models_menu(data_root, persistent)
        elif choice == "3":
            settings_menu(data_root)
        elif choice == "4":
            status_menu(data_root, persistent)
        elif choice == "5":
            install_guide_menu(data_root, persistent)
        elif choice == "6":
            clear()
            print("Advanced Linux shell open aayiduchu.")
            print("Menu-ku thirumba 'exit' nu type panni Enter azhuthunga.\n")
            subprocess.run(["/bin/bash"])
        elif choice == "7":
            confirm = input("Reboot pannalama? (y/n): ").strip().lower()
            if confirm == "y":
                subprocess.run(["reboot"])
        elif choice == "8":
            confirm = input("Shutdown pannalama? (y/n): ").strip().lower()
            if confirm == "y":
                subprocess.run(["poweroff"])
        else:
            print("Thappana number. 1-8 la onnu type pannunga.")
            pause()


if __name__ == "__main__":
    main()
