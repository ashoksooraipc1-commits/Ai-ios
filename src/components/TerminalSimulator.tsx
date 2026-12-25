import { useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { DEFAULT_PROMPT, DEFAULT_SETTINGS, MODELS, type DefaultSettings, type ModelSpec } from '../data/isoProject';

type Screen = 'main' | 'wifi' | 'models' | 'settings' | 'status' | 'install' | 'chat';

const SAMPLE_NETWORKS = [
  { ssid: 'Home_Fiber_2.4G', signal: 84, security: 'WPA2' },
  { ssid: 'JioHotspot', signal: 68, security: 'WPA2' },
  { ssid: 'Neighbor_WiFi', signal: 41, security: 'WPA2' },
];

export default function TerminalSimulator() {
  const [screen, setScreen] = useState<Screen>('main');
  const [wifiConnected, setWifiConnected] = useState<string>('Not connected');
  const [selectedWifi, setSelectedWifi] = useState<string | null>(null);
  const [wifiPassword, setWifiPassword] = useState('');
  const [downloadedIds, setDownloadedIds] = useState<string[]>(['gemma4-e2b']);
  const [activeModel, setActiveModel] = useState<ModelSpec>(MODELS[0]);
  const [settings, setSettings] = useState<DefaultSettings>({ ...DEFAULT_SETTINGS });
  const [systemPrompt, setSystemPrompt] = useState<string>(DEFAULT_PROMPT);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<{ role: 'user' | 'ai'; text: string }[]>([
    { role: 'ai', text: 'Vanakkam! Naan offline AI. Tanglish-la edhuvum kelunga.' },
  ]);

  const handleConnectWifi = () => {
    if (!selectedWifi) return;
    setWifiConnected(selectedWifi);
    setSelectedWifi(null);
    setWifiPassword('');
  };

  const handleSelectModel = (model: ModelSpec) => {
    if (!downloadedIds.includes(model.id)) {
      setDownloadedIds((prev) => [...prev, model.id]);
    }
    setActiveModel(model);
    setChatLog([
      {
        role: 'ai',
        text: `${model.name} ready! (Thinking: ${settings.thinking ? 'ON' : 'OFF'}, CPU-only mode). Tanglish-la type pannunga.`,
      },
    ]);
    setScreen('chat');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg) return;
    setChatInput('');
    const reply = settings.thinking
      ? `[Thinking enabled — extra wait time on E41-15 CPU]\nPreview mode reply for "${msg}" using ${activeModel.name}.`
      : `Preview mode: "${msg}" — real ISO boot pannumbodhu ${activeModel.name} direct-a badhil sollum (fast reply, Thinking OFF).`;
    setChatLog((prev) => [...prev, { role: 'user', text: msg }, { role: 'ai', text: reply }]);
  };

  return (
    <div className="bg-black border border-white/[0.12] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#0d0f12] border-b border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          {screen !== 'main' && (
            <button
              type="button"
              onClick={() => setScreen('main')}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Menu
            </button>
          )}
          <span className="font-mono text-xs text-neutral-400 truncate">
            tty1 — e41-ai-os (Pure Black Interactive Preview)
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setScreen('main');
            setSettings({ ...DEFAULT_SETTINGS });
            setSystemPrompt(DEFAULT_PROMPT);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      <div className="p-5 sm:p-6 font-mono text-[13px] leading-relaxed text-[#e6e8ec] min-h-[430px] overflow-x-auto">
        {screen === 'main' && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.12] pb-3 space-y-1">
              <div className="text-white font-semibold tracking-wide">
                E41 AI OS  |  Debian 12 Black Menu
              </div>
              <div className="text-neutral-400 text-xs flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                <span>Wi-Fi: {wifiConnected}</span>
                <span>Storage: aimodel (Saved)</span>
                <span>RAM Free: 6.4 GB / 7.0 GB</span>
                <span>Thinking: {settings.thinking ? 'ON' : 'OFF'}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              {[
                { num: '1', label: 'Wi-Fi Connect', hint: 'Oru murai password', target: 'wifi' as Screen },
                { num: '2', label: 'Models & Chat', hint: '5 models + download', target: 'models' as Screen },
                { num: '3', label: 'Settings', hint: 'Thinking / Prompt / Top-K / Top-P', target: 'settings' as Screen },
                { num: '4', label: 'Status', hint: 'RAM / CPU / Process', target: 'status' as Screen },
                { num: '5', label: 'Install & Safe Guide', hint: 'aimodel 30 GB / Dual-boot', target: 'install' as Screen },
              ].map((item) => (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => setScreen(item.target)}
                  className="w-full text-left px-3 py-2.5 rounded hover:bg-white/[0.06] focus-visible:outline-1 focus-visible:outline-emerald-500 transition-colors flex items-baseline justify-between gap-4"
                >
                  <span className="whitespace-nowrap">
                    <span className="text-emerald-400 tabular-nums mr-2">{item.num}.</span>
                    <span className="text-white">{item.label}</span>
                  </span>
                  <span className="text-neutral-500 text-xs truncate">({item.hint})</span>
                </button>
              ))}
              <div className="px-3 py-2 text-neutral-500 flex items-baseline justify-between gap-4">
                <span>
                  <span className="tabular-nums mr-2">6.</span>Terminal Shell
                </span>
                <span className="text-xs">(Advanced Linux bash — exit adicha menu)</span>
              </div>
              <div className="px-3 py-2 text-neutral-500 flex items-baseline justify-between gap-4">
                <span>
                  <span className="tabular-nums mr-2">7.</span>Reboot / Shutdown
                </span>
                <span className="text-xs">(Confirm y/n)</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.08] text-neutral-400 text-xs">
              Click any menu item above to test how it behaves on the laptop.
            </div>
          </div>
        )}

        {screen === 'wifi' && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.12] pb-2">
              <div className="text-white font-semibold">WI-FI CONNECT (Tanglish Guide)</div>
              <div className="text-xs text-neutral-400 mt-1">
                Current Wi-Fi: {wifiConnected} · Password aimodel/config/wifi.json-la auto save aagum
              </div>
            </div>

            <div className="space-y-1.5">
              {SAMPLE_NETWORKS.map((net, i) => (
                <button
                  key={net.ssid}
                  type="button"
                  onClick={() => setSelectedWifi(net.ssid)}
                  className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center justify-between gap-4 ${
                    selectedWifi === net.ssid ? 'bg-white/[0.1] text-white' : 'hover:bg-white/[0.05]'
                  }`}
                >
                  <span>
                    <span className="text-emerald-400 tabular-nums mr-2">{i + 1}.</span>
                    {net.ssid}
                  </span>
                  <span className="text-xs text-neutral-400 tabular-nums">
                    {net.signal}% · {net.security}
                  </span>
                </button>
              ))}
            </div>

            {selectedWifi && (
              <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
                <div className="text-xs text-neutral-300">
                  &apos;{selectedWifi}&apos; password type pannunga (oru murai podhum):
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Enter password (preview)"
                    className="flex-1 bg-[#0d0f12] border border-white/[0.15] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleConnectWifi}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    Connect &amp; Save
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {screen === 'models' && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.12] pb-2">
              <div className="text-white font-semibold">AI MODELS &amp; CHAT (Tanglish Guide)</div>
              <div className="text-xs text-neutral-400 mt-1 tabular-nums">
                RAM Available: 6.4 GB / 7.0 GB · Storage: /mnt/aimodel/models
              </div>
            </div>

            <div className="space-y-2">
              {MODELS.map((m, idx) => {
                const ready = downloadedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectModel(m)}
                    className="w-full text-left px-3 py-2.5 rounded hover:bg-white/[0.06] transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-white">
                        <span className="text-emerald-400 tabular-nums mr-2">{idx + 1}.</span>
                        {m.name}
                      </span>
                      <span className={`text-xs tabular-nums ${ready ? 'text-emerald-400' : 'text-neutral-400'}`}>
                        [{ready ? 'READY' : 'DOWNLOAD'}]
                      </span>
                    </div>
                    <div className="text-xs text-neutral-400 pl-5 tabular-nums">
                      {m.role} · {m.size_gb.toFixed(2)} GB · {m.speed_note}
                    </div>
                    <div className="text-xs text-neutral-500 pl-5">{m.fit_note}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {screen === 'settings' && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.12] pb-2">
              <div className="text-white font-semibold">SETTINGS (Thinking / Prompt / Params)</div>
              <div className="text-xs text-neutral-400 mt-1">
                Changes save to /mnt/aimodel/config/settings.json
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-neutral-300">1. Thinking Mode</span>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, thinking: !s.thinking }))}
                  className={`px-3 py-1.5 rounded text-xs transition-colors whitespace-nowrap shrink-0 ${
                    settings.thinking
                      ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {settings.thinking ? 'ON (Slower)' : 'OFF (Fast default)'}
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-neutral-300 text-xs">2. System Prompt (Tanglish default):</div>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={3}
                  className="w-full bg-[#0d0f12] border border-white/[0.15] rounded p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 tabular-nums">
                <label className="space-y-1">
                  <span className="block text-[11px] text-neutral-400">Temperature</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    value={settings.temperature}
                    onChange={(e) => setSettings((s) => ({ ...s, temperature: Number(e.target.value) }))}
                    className="w-full bg-[#0d0f12] border border-white/[0.15] rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-neutral-400">Top-K</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.top_k}
                    onChange={(e) => setSettings((s) => ({ ...s, top_k: Number(e.target.value) }))}
                    className="w-full bg-[#0d0f12] border border-white/[0.15] rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-neutral-400">Top-P</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    max="1"
                    value={settings.top_p}
                    onChange={(e) => setSettings((s) => ({ ...s, top_p: Number(e.target.value) }))}
                    className="w-full bg-[#0d0f12] border border-white/[0.15] rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[11px] text-neutral-400">Context (-c)</span>
                  <select
                    value={settings.ctx_size}
                    onChange={(e) => setSettings((s) => ({ ...s, ctx_size: Number(e.target.value) }))}
                    className="w-full bg-[#0d0f12] border border-white/[0.15] rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value={1024}>1024</option>
                    <option value={2048}>2048</option>
                    <option value={4096}>4096</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        )}

        {screen === 'status' && (
          <div className="space-y-4 tabular-nums">
            <div className="border-b border-white/[0.12] pb-2 text-white font-semibold">
              SYSTEM STATUS (Sample Lenovo E41-15)
            </div>
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-neutral-400">RAM Used</span><span>0.60 GB / 7.00 GB (9%)</span></div>
              <div className="flex justify-between"><span className="text-neutral-400">RAM Free (for AI)</span><span className="text-emerald-400">6.40 GB</span></div>
              <div className="flex justify-between"><span className="text-neutral-400">Graphics Reserved</span><span>1.00 GB (AMD Radeon R4)</span></div>
              <div className="flex justify-between"><span className="text-neutral-400">Wi-Fi</span><span>{wifiConnected}</span></div>
              <div className="flex justify-between"><span className="text-neutral-400">aimodel Drive</span><span>NTFS /mnt/aimodel</span></div>
              <div className="flex justify-between"><span className="text-neutral-400">Thinking Default</span><span>{settings.thinking ? 'ON' : 'OFF'}</span></div>
            </div>
            <div className="pt-3 border-t border-white/[0.08] space-y-1 text-xs">
              <div className="text-neutral-400">Compiled llama.cpp flags:</div>
              <div>GGML_NATIVE=OFF · GGML_AVX=ON · GGML_F16C=ON · GGML_AVX2=OFF · GGML_FMA=OFF · GGML_BMI2=OFF</div>
            </div>
          </div>
        )}

        {screen === 'install' && (
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="border-b border-white/[0.12] pb-2 text-sm text-white font-semibold">
              INSTALL &amp; SAFE GUIDE (aimodel 30 GB)
            </div>
            <p className="text-neutral-300">
              1. Pendrive-la irundhu safe-a boot aagum — Windows C: drive matrum D: drive 100% safe, thodave illa.
            </p>
            <p className="text-neutral-300">
              2. Windows Disk Management-la C: drive-la irundhu 30 GB pirichu, NTFS format panni{' '}
              <span className="text-emerald-400">aimodel</span> (all small letters, no space) nu peru vainga.
            </p>
            <p className="text-neutral-300">
              3. Download panna models, Wi-Fi password, settings ellame{' '}
              <span className="text-white">/mnt/aimodel</span> la save aagum — reboot pannalum azhiyadhu.
            </p>
            <p className="text-neutral-400 pt-1">
              Note: Real menu shows live <span className="text-white">lsblk</span> partition table and UEFI / Legacy BIOS detection.
            </p>
          </div>
        )}

        {screen === 'chat' && (
          <div className="flex flex-col h-full space-y-4">
            <div className="border-b border-white/[0.12] pb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-white font-semibold">CHAT: {activeModel.name}</span>
              <span className="text-xs text-neutral-400 tabular-nums">
                CPU-only · Thinking {settings.thinking ? 'ON' : 'OFF'} · Temp {settings.temperature}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
              {chatLog.map((entry, idx) => (
                <div key={idx} className="text-xs whitespace-pre-wrap">
                  <span className={entry.role === 'user' ? 'text-emerald-400 mr-2' : 'text-neutral-400 mr-2'}>
                    {entry.role === 'user' ? 'you >' : 'ai  >'}
                  </span>
                  <span className={entry.role === 'user' ? 'text-white' : 'text-neutral-200'}>{entry.text}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="pt-2 border-t border-white/[0.08] flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="oru kathai sollu..."
                className="flex-1 bg-[#0d0f12] border border-white/[0.15] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded transition-colors whitespace-nowrap shrink-0"
              >
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
