import buildIsoYml from '../../.github/workflows/build-iso.yml?raw';
import buildLlamaSh from '../../iso/build-llama.sh?raw';
import buildIsoSh from '../../iso/build-iso.sh?raw';
import mountScript from '../../iso/rootfs/usr/local/bin/ai-mount-aimodel?raw';
import installScript from '../../iso/rootfs/usr/local/bin/ai-install-aimodel?raw';
import menuScript from '../../iso/rootfs/usr/local/bin/ai-menu.py?raw';
import modelsRaw from '../../iso/rootfs/etc/ai-os/models.json?raw';
import defaultSettingsRaw from '../../iso/rootfs/etc/ai-os/default_settings.json?raw';
import defaultPromptRaw from '../../iso/rootfs/etc/ai-os/default_prompt.txt?raw';

export interface ModelSpec {
  id: string;
  name: string;
  role: string;
  size_gb: number;
  ram_needed_gb: number;
  speed_note: string;
  fit_note: string;
  repo: string;
  filename: string;
  url: string;
}

export interface DefaultSettings {
  thinking: boolean;
  temperature: number;
  top_k: number;
  top_p: number;
  ctx_size: number;
  max_tokens: number;
  threads: number;
}

export interface RepoFileEntry {
  path: string;
  label: string;
  note: string;
  content: string;
}

export const MODELS: ModelSpec[] = JSON.parse(modelsRaw) as ModelSpec[];
export const DEFAULT_SETTINGS: DefaultSettings = JSON.parse(defaultSettingsRaw) as DefaultSettings;
export const DEFAULT_PROMPT: string = defaultPromptRaw.trim();

export const BUILD_FLAGS = [
  { key: 'GGML_NATIVE', value: 'OFF', note: 'Modern GitHub CPU instructions block pannum (crash aagadhu)' },
  { key: 'GGML_AVX', value: 'ON', note: 'Lenovo E41-15 CPU-la tested & supported' },
  { key: 'GGML_F16C', value: 'ON', note: 'Half-precision speed boost, zero lag' },
  { key: 'GGML_AVX2', value: 'OFF', note: 'E41-15 support illa — Illegal instruction crash thadukkum' },
  { key: 'GGML_FMA', value: 'OFF', note: 'Disabled for exact tested stability' },
  { key: 'GGML_BMI2', value: 'OFF', note: 'Disabled for exact tested stability' },
  { key: 'CUDA / Vulkan / Metal', value: 'OFF', note: 'CPU-only mode — GPU terminal display-ku mattum' },
];

export const REPO_FILES: RepoFileEntry[] = [
  {
    path: '.github/workflows/build-iso.yml',
    label: 'build-iso.yml',
    note: 'GitHub Actions cloud ISO builder with cache + Release direct .iso download',
    content: buildIsoYml,
  },
  {
    path: 'iso/build-llama.sh',
    label: 'build-llama.sh',
    note: 'Compiles llama.cpp with exact Lenovo E41-15 flags',
    content: buildLlamaSh,
  },
  {
    path: 'iso/build-iso.sh',
    label: 'build-iso.sh',
    note: 'Builds Debian 12 minimal hybrid BIOS + UEFI bootable ISO',
    content: buildIsoSh,
  },
  {
    path: 'iso/rootfs/usr/local/bin/ai-mount-aimodel',
    label: 'ai-mount-aimodel',
    note: 'Safe case-insensitive auto-mounter for the aimodel NTFS partition',
    content: mountScript,
  },
  {
    path: 'iso/rootfs/usr/local/bin/ai-install-aimodel',
    label: 'ai-install-aimodel',
    note: 'Safe UEFI dual-boot installer targeting ONLY the 30 GB aimodel partition',
    content: installScript,
  },
  {
    path: 'iso/rootfs/usr/local/bin/ai-menu.py',
    label: 'ai-menu.py',
    note: 'Black terminal Tanglish menu (Wi-Fi, 5 models, Thinking ON/OFF, prompt, params)',
    content: menuScript,
  },
  {
    path: 'iso/rootfs/etc/ai-os/models.json',
    label: 'models.json',
    note: '5 verified Hugging Face Q4_K_M GGUF model definitions',
    content: modelsRaw,
  },
];
