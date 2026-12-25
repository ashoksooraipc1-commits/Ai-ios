import { useState } from 'react';
import { Check, Copy, Cpu, FileCode2, HardDrive, Terminal } from 'lucide-react';
import TerminalSimulator from './components/TerminalSimulator';
import { BUILD_FLAGS, MODELS, REPO_FILES } from './data/isoProject';

type Tab = 'terminal' | 'models' | 'guide' | 'files';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('terminal');
  const [selectedFilePath, setSelectedFilePath] = useState<string>(REPO_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = REPO_FILES.find((f) => f.path === selectedFilePath) ?? REPO_FILES[0];

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPath(key);
      window.setTimeout(() => setCopiedPath(null), 1500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="min-h-screen bg-[#08090a] text-[#f2f4f7] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#08090a]/95 backdrop-blur border-b border-white/[0.08]">
        <div className="max-w-[1160px] mx-auto px-5 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('terminal');
            }}
            className="text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            E41 AI OS
          </a>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-neutral-400">
            {[
              { id: 'terminal' as Tab, label: 'Menu Preview' },
              { id: 'models' as Tab, label: 'Models & CPU' },
              { id: 'guide' as Tab, label: 'Setup Guide' },
              { id: 'files' as Tab, label: 'Build Files' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                  activeTab === item.id
                    ? 'text-white border-b border-emerald-500'
                    : 'hover:text-white border-b border-transparent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className="px-4 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            View ISO Files
          </button>
        </div>

        <div className="sm:hidden flex items-center gap-1 px-4 pb-2.5 overflow-x-auto">
          {[
            { id: 'terminal' as Tab, label: 'Preview' },
            { id: 'models' as Tab, label: 'Models' },
            { id: 'guide' as Tab, label: 'Guide' },
            { id: 'files' as Tab, label: 'Files' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 text-xs rounded whitespace-nowrap shrink-0 transition-colors ${
                activeTab === item.id
                  ? 'bg-white/[0.12] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1160px] w-full mx-auto px-5 py-8 sm:py-10 space-y-8">
        <section className="space-y-2 border-b border-white/[0.08] pb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
            Minimal Debian 12 AI OS for Lenovo E41-15
          </h1>
          <p className="text-sm text-neutral-400 max-w-2xl leading-relaxed">
            Pure black terminal menu with Tanglish guides, CPU-only llama.cpp locked to your tested flags,
            5 curated models, and GitHub Actions cloud ISO build with direct Releases download.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 pt-1 tabular-nums">
            <span>Debian 12 Bookworm</span>
            <span aria-hidden="true">·</span>
            <span>AMD Radeon R4 (~7 GB usable RAM)</span>
            <span aria-hidden="true">·</span>
            <span>Partition label: aimodel (30 GB NTFS)</span>
            <span aria-hidden="true">·</span>
            <span>Pendrive Hybrid Boot</span>
          </div>
        </section>

        {activeTab === 'terminal' && (
          <section className="space-y-6">
            <TerminalSimulator />

            <div className="grid md:grid-cols-3 gap-6 pt-2">
              <div className="space-y-1.5 border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
                  Pure Black + Tanglish
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  No desktop, no Tamil box-font glitches. System prompt defaults to Tanglish replies and Thinking defaults to OFF.
                </p>
              </div>
              <div className="space-y-1.5 border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
                  Exact E41-15 CPU Flags
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Built with AVX and F16C enabled, and NATIVE, AVX2, FMA, BMI2 disabled so it never crashes on your laptop.
                </p>
              </div>
              <div className="space-y-1.5 border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
                  Safe aimodel Storage
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Mounts only the partition labeled <span className="font-mono text-white">aimodel</span>. Never touches C: (Windows) or D: drives.
                </p>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'models' && (
          <section className="space-y-8">
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-white">01. Curated Models (Auto-Download to aimodel)</h2>
              <div className="overflow-x-auto border border-white/[0.08] rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#0f1114] text-neutral-400 border-b border-white/[0.08]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Model</th>
                      <th className="py-2.5 px-4 font-medium">Role</th>
                      <th className="py-2.5 px-4 font-medium text-right">Size</th>
                      <th className="py-2.5 px-4 font-medium text-right">RAM Est.</th>
                      <th className="py-2.5 px-4 font-medium">Speed Note</th>
                      <th className="py-2.5 px-4 font-medium">7 GB RAM Fit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] tabular-nums">
                    {MODELS.map((m) => (
                      <tr key={m.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3 px-4 font-mono text-white whitespace-nowrap">{m.name}</td>
                        <td className="py-3 px-4 text-neutral-300 whitespace-nowrap">{m.role}</td>
                        <td className="py-3 px-4 text-right text-neutral-200 whitespace-nowrap">{m.size_gb.toFixed(2)} GB</td>
                        <td className="py-3 px-4 text-right text-neutral-300 whitespace-nowrap">{m.ram_needed_gb.toFixed(1)} GB</td>
                        <td className="py-3 px-4 text-neutral-400 whitespace-nowrap">{m.speed_note}</td>
                        <td className="py-3 px-4 text-neutral-400">{m.fit_note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-white">02. Locked llama.cpp Build Flags</h2>
              <div className="overflow-x-auto border border-white/[0.08] rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#0f1114] text-neutral-400 border-b border-white/[0.08]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Flag</th>
                      <th className="py-2.5 px-4 font-medium">Value</th>
                      <th className="py-2.5 px-4 font-medium">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] font-mono">
                    {BUILD_FLAGS.map((flag) => (
                      <tr key={flag.key} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 px-4 text-white whitespace-nowrap">{flag.key}</td>
                        <td className={`py-2.5 px-4 whitespace-nowrap ${flag.value === 'ON' ? 'text-emerald-400' : 'text-neutral-400'}`}>
                          {flag.value}
                        </td>
                        <td className="py-2.5 px-4 font-sans text-neutral-400">{flag.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'guide' && (
          <section className="grid md:grid-cols-3 gap-6">
            <div className="bg-[#0f1114] border border-white/[0.08] rounded-lg p-5 space-y-3">
              <div className="text-sm font-semibold text-white">01. GitHub ISO Download</div>
              <ol className="space-y-2 text-xs text-neutral-300 leading-relaxed list-decimal pl-4">
                <li>Indha project-a GitHub-ku sync pannunga (copy-paste illa).</li>
                <li>Repo Public-a vacha free minutes limit varadhu (6–15 hr wait illa).</li>
                <li>GitHub Actions ~15–20 nimishathula build mudichidum.</li>
                <li>
                  <span className="text-white font-medium">Releases → latest</span> la direct-a{' '}
                  <span className="font-mono text-emerald-400">e41-ai-os-debian12.iso</span> download pannunga.
                </li>
              </ol>
            </div>

            <div className="bg-[#0f1114] border border-white/[0.08] rounded-lg p-5 space-y-3">
              <div className="text-sm font-semibold text-white">02. Windows aimodel (30 GB)</div>
              <ol className="space-y-2 text-xs text-neutral-300 leading-relaxed list-decimal pl-4">
                <li>
                  <span className="font-mono text-white">Win + X</span> → Disk Management open pannunga.
                </li>
                <li>C: SSD-la right-click → Shrink Volume → <span className="font-mono tabular-nums text-white">30720</span> MB.</li>
                <li>New Simple Volume → format as <span className="text-white font-medium">NTFS</span>.</li>
                <li>
                  Label exact-a <span className="font-mono text-emerald-400">aimodel</span> (all small letters, no space) nu vainga.
                </li>
              </ol>
            </div>

            <div className="bg-[#0f1114] border border-white/[0.08] rounded-lg p-5 space-y-3">
              <div className="text-sm font-semibold text-white">03. Pendrive Boot</div>
              <ol className="space-y-2 text-xs text-neutral-300 leading-relaxed list-decimal pl-4">
                <li>Rufus, Ventoy, illa BalenaEtcher-la ISO flash pannunga.</li>
                <li>Boot menu-la pendrive select panni start pannunga.</li>
                <li>Menu 1-la Wi-Fi password oru murai podunga (auto save aagum).</li>
                <li>Menu 2-la model number azhuthina download aagi chat start aagum.</li>
              </ol>
            </div>
          </section>
        )}

        {activeTab === 'files' && (
          <section className="grid lg:grid-cols-[260px_1fr] gap-6 items-start">
            <div className="border border-white/[0.08] rounded-lg bg-[#0f1114] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/[0.08] text-xs font-medium text-neutral-400">
                ISO Build Files ({REPO_FILES.length})
              </div>
              <div className="divide-y divide-white/[0.06]">
                {REPO_FILES.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedFilePath(file.path)}
                    className={`w-full text-left px-4 py-3 transition-colors space-y-0.5 ${
                      selectedFilePath === file.path ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-mono text-xs text-white truncate">
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{file.label}</span>
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate pl-5">{file.path}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-white/[0.08] rounded-lg bg-black overflow-hidden min-w-0">
              <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#0f1114] border-b border-white/[0.08]">
                <div className="min-w-0">
                  <div className="font-mono text-xs text-white truncate">{activeFile.path}</div>
                  <div className="text-[11px] text-neutral-400 truncate">{activeFile.note}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(activeFile.content, activeFile.path)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white/[0.08] hover:bg-white/[0.14] text-white rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedPath === activeFile.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 font-mono text-xs leading-relaxed text-neutral-200 overflow-x-auto max-h-[540px] overflow-y-auto">
                <code>{activeFile.content}</code>
              </pre>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
