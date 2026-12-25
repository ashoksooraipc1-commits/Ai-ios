# E41 AI OS — Minimal Debian 12 ISO (Lenovo E41-15)

Pure black terminal Linux OS built on **Debian 12 (Bookworm)** with **`llama.cpp`** compiled specifically for **Lenovo E41-15** (AMD Radeon R4, ~7 GB usable RAM) — zero desktop, English + Tanglish terminal menu, no command typing needed.

## Locked `llama.cpp` CPU Flags (From Tested Laptop Settings)
```text
GGML_NATIVE = OFF
GGML_AVX    = ON
GGML_F16C   = ON
GGML_AVX2   = OFF
GGML_FMA    = OFF
GGML_BMI2   = OFF
CPU-ONLY    (CUDA/Vulkan/Metal = OFF)
```

## 5 Included Models (Auto-Download to `aimodel`)
1. **Gemma 4 E2B (Q4_K_M)** — ~3.43 GB — Tamil / Tanglish chat (~3.1 tok/s tested)
2. **Qwen2.5-Coder 3B (Q4_K_M)** — ~2.00 GB — Coding #1 (fast)
3. **Qwen3 4B (Q4_K_M)** — ~2.50 GB — Coding #2 & logic
4. **Phi-4-mini 3.8B (Q4_K_M)** — ~2.49 GB — Reasoning & math
5. **Qwen3 1.7B (Q4_K_M)** — ~1.11 GB — Fastest daily helper

## Step-by-Step Guide (Tanglish)

### 1. GitHub-la ISO Build & Direct Download
1. Indha project-a **GitHub**-ku push pannunga (AI Studio GitHub sync button moolama — copy-paste thevai illa).
2. GitHub repo **Public**-a vacha Actions free minutes limit varadhu (6–15 hours wait prachanai varadhu!).
3. Push aanadhum **GitHub Actions** (`Build E41 AI OS ISO`) automatic-a ~15–20 nimishathula ISO build pannum.
4. Build mudinjadhum **Releases → `E41 AI OS (Latest ISO)`** la direct-a **`e41-ai-os-debian12.iso`** download pannikkonga (zip extract panna kooda thevai illa!).
   - Backup download: **Actions → Artifacts → `e41-ai-os-debian12-iso`**.

### 2. Windows-la `aimodel` 30 GB Partition Ready Pannuradhu
1. Windows **Disk Management** open pannunga (`Win + X` → Disk Management).
2. `C:` SSD drive-la right-click → **Shrink Volume** → `30720` MB (30 GB).
3. Pudhusa vandha unallocated space-la right-click → **New Simple Volume** → Format as **NTFS**.
4. Volume Label exact-a **`aimodel`** (all small letters, no space, no underscore) nu vainga.
5. `C:` (Windows) matrum `D:` drives-a indha OS thodave thodadhu!

### 3. Pendrive Boot
1. **Rufus**, **Ventoy**, illa **BalenaEtcher** use panni `e41-ai-os-debian12.iso` file-a pendrive-la flash pannunga.
2. Pendrive boot menu-la select panni laptop start pannunga.
3. Direct-a black **Tanglish terminal menu** varum:
   - `1. Wi-Fi Connect` — Oru murai password podunga, auto-save aagum.
   - `2. Models & Chat` — Number azhuthina download aagi chat start aagum (`Ctrl+C` azhuthina menu-ku thirumbum).
   - `3. Settings` — **Thinking ON/OFF** (default OFF!), System Prompt, Temperature, Top-K, Top-P, Context Size, Threads.
   - `4. Status` — RAM free/used, disk space, running processes.
   - `5. Install & Safe Guide` — Boot mode, `aimodel` check, dual-boot safety guide.
   - `6. Terminal Shell` — Advanced commands running option.
