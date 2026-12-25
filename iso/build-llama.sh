#!/usr/bin/env bash
set -euo pipefail

OUT_DIR="${1:-.cache/llama-bin}"
SRC_DIR="/tmp/llama.cpp-src"
BUILD_DIR="/tmp/llama.cpp-build"

echo "=== Building llama.cpp for Lenovo E41-15 (CPU only, no AVX2/FMA/BMI2) ==="
echo "Flags: GGML_NATIVE=OFF GGML_AVX=ON GGML_F16C=ON GGML_AVX2=OFF GGML_FMA=OFF GGML_BMI2=OFF"

rm -rf "$SRC_DIR" "$BUILD_DIR" "$OUT_DIR"
mkdir -p "$OUT_DIR"

git clone --depth 1 https://github.com/ggml-org/llama.cpp.git "$SRC_DIR"

export GGML_NATIVE="OFF"
export GGML_AVX="ON"
export GGML_F16C="ON"
export GGML_AVX2="OFF"
export GGML_FMA="OFF"
export GGML_BMI2="OFF"

# Explicit compiler guards ensure the modern GitHub Actions runner CPU
# never emits AVX2/FMA/BMI2 instructions that crash on Lenovo E41-15.
PORTABLE_FLAGS="-O3 -mavx -mf16c -mno-avx2 -mno-fma -mno-bmi2 -msse4.2"

cmake -S "$SRC_DIR" -B "$BUILD_DIR" \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_C_FLAGS="$PORTABLE_FLAGS" \
  -DCMAKE_CXX_FLAGS="$PORTABLE_FLAGS" \
  -DBUILD_SHARED_LIBS=OFF \
  -DGGML_NATIVE=OFF \
  -DGGML_AVX=ON \
  -DGGML_F16C=ON \
  -DGGML_AVX2=OFF \
  -DGGML_FMA=OFF \
  -DGGML_BMI2=OFF \
  -DGGML_AVX512=OFF \
  -DGGML_CUDA=OFF \
  -DGGML_VULKAN=OFF \
  -DGGML_METAL=OFF \
  -DLLAMA_BUILD_TESTS=OFF \
  -DLLAMA_BUILD_EXAMPLES=ON \
  -DLLAMA_BUILD_TOOLS=ON \
  -DLLAMA_BUILD_SERVER=OFF \
  -DLLAMA_CURL=OFF

# llama.cpp v1.2+ replaced standalone llama-cli with unified llama-app (llama).
# Detect whichever target exists in this revision so builds never break.
HELP_OUT="$(cmake --build "$BUILD_DIR" --target help 2>/dev/null || true)"
if printf '%s\n' "$HELP_OUT" | grep -qE '^\s*\.\.\.\s+llama-cli\s*$'; then
  echo "Building target: llama-cli"
  cmake --build "$BUILD_DIR" --config Release --target llama-cli -j"$(nproc)"
elif printf '%s\n' "$HELP_OUT" | grep -qE '^\s*\.\.\.\s+llama-app\s*$'; then
  echo "Building target: llama-app (unified llama binary)"
  cmake --build "$BUILD_DIR" --config Release --target llama-app -j"$(nproc)"
else
  echo "Building full release targets..."
  cmake --build "$BUILD_DIR" --config Release -j"$(nproc)"
fi

echo "=== Available binaries in $BUILD_DIR/bin ==="
ls -lh "$BUILD_DIR/bin/" || true

# Copy built executables and any shared libraries
for bin_name in llama-cli llama llama-app; do
  if [ -x "$BUILD_DIR/bin/$bin_name" ]; then
    cp "$BUILD_DIR/bin/$bin_name" "$OUT_DIR/$bin_name"
    chmod +x "$OUT_DIR/$bin_name"
    strip "$OUT_DIR/$bin_name" || true
  fi
done
find "$BUILD_DIR" -name "*.so*" -type f -exec cp -P {} "$OUT_DIR/" \; || true

# If only the unified binary (llama / llama-app) exists, create a llama-cli wrapper
if [ ! -x "$OUT_DIR/llama-cli" ]; then
  if [ -x "$OUT_DIR/llama" ]; then
    cat > "$OUT_DIR/llama-cli" <<'WRAPPER'
#!/bin/sh
exec /opt/llama/llama cli "$@"
WRAPPER
    chmod +x "$OUT_DIR/llama-cli"
  elif [ -x "$OUT_DIR/llama-app" ]; then
    cat > "$OUT_DIR/llama-cli" <<'WRAPPER'
#!/bin/sh
exec /opt/llama/llama-app cli "$@"
WRAPPER
    chmod +x "$OUT_DIR/llama-cli"
  else
    echo "ERROR: No llama-cli / llama / llama-app binary found in $BUILD_DIR/bin!"
    exit 1
  fi
fi

# Record exact flags for inspection inside the OS
cat > "$OUT_DIR/BUILD_INFO.txt" <<EOF
target=Lenovo E41-15 (AMD Radeon R4, ~7GB usable RAM)
GGML_NATIVE=OFF
GGML_AVX=ON
GGML_F16C=ON
GGML_AVX2=OFF
GGML_FMA=OFF
GGML_BMI2=OFF
GGML_CUDA=OFF
GGML_VULKAN=OFF
compiler_flags=$PORTABLE_FLAGS
built_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

echo "=== llama.cpp build complete ==="
ls -lh "$OUT_DIR"
