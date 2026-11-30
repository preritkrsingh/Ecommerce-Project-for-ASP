import { useEffect } from 'react';
import { RotateCcw, Shield, ShieldCheck, X } from 'lucide-react';
import { useGateway } from '../context/GatewayContext.tsx';
import { DEFAULT_GATEWAY_CONFIG } from '../lib/gateway.ts';

export function SecurityGatewayModal() {
  const { config, updateConfig, isConfigOpen, setIsConfigOpen } = useGateway();

  useEffect(() => {
    if (!isConfigOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsConfigOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isConfigOpen, setIsConfigOpen]);

  if (!isConfigOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-[#1f1b16]/35 px-4 pt-16 backdrop-blur-[2px] sm:pt-24"
      onClick={() => setIsConfigOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Security Gateway Configuration"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[16px] border border-[#1f1b16]/12 bg-[#fdfbf7] shadow-[0_20px_50px_rgba(31,27,22,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1f1b16]/8 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {config.enabled ? (
              <ShieldCheck size={18} strokeWidth={1.6} className="text-[#16a34a]" />
            ) : (
              <Shield size={18} strokeWidth={1.6} className="text-[#5e554a]" />
            )}
            <div>
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Security Gateway
              </h2>
              <p className="text-[12px] text-[#7b7266]">
                Configure external API Security reverse proxy routing
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsConfigOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#7b7266] transition-colors hover:bg-[#efe9df] hover:text-[#1f1b16]"
            aria-label="Close Security Gateway settings"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="flex items-center justify-between gap-4 rounded-[12px] border border-[#1f1b16]/10 bg-[#f7f4ee] px-4 py-3.5">
            <div>
              <label
                htmlFor="gateway-routing-toggle"
                className="block text-[14px] font-medium text-[#1f1b16]"
              >
                Route traffic through API Security Gateway
              </label>
              <p className="mt-0.5 text-[12px] text-[#5e554a]">
                {config.enabled
                  ? 'ON — Requests route to Protected Gateway Base URL with X-API-Key'
                  : 'OFF — Requests use the normal direct backend URL (/api)'}
              </p>
            </div>

            <button
              id="gateway-routing-toggle"
              type="button"
              role="switch"
              aria-checked={config.enabled}
              onClick={() => updateConfig({ ...config, enabled: !config.enabled })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 ${
                config.enabled ? 'bg-[#16a34a]' : 'bg-[#1f1b16]/25'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-[#fdfbf7] shadow-sm transition-transform duration-150 ${
                  config.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <label
              htmlFor="gateway-base-url"
              className="block text-[13px] font-medium text-[#1f1b16]"
            >
              Protected Gateway Base URL
            </label>
            <input
              id="gateway-base-url"
              type="url"
              value={config.baseUrl}
              onChange={(e) => updateConfig({ ...config, baseUrl: e.target.value })}
              placeholder="https://your-security-platform-url/proxy/ecommerce-api"
              className="mt-1.5 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 font-mono text-[13px] text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#1f1b16]/35 focus:outline-none"
            />
            {config.enabled && !config.baseUrl.trim() && (
              <p className="mt-1 text-[12px] text-[#dc2626]">
                Enter a Protected Gateway Base URL while gateway routing is ON.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="gateway-api-key"
              className="block text-[13px] font-medium text-[#1f1b16]"
            >
              Gateway API Key (X-API-Key)
            </label>
            <input
              id="gateway-api-key"
              type="text"
              value={config.apiKey}
              onChange={(e) => updateConfig({ ...config, apiKey: e.target.value })}
              placeholder="asp_live_..."
              className="mt-1.5 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 font-mono text-[13px] text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#1f1b16]/35 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1f1b16]/8 pt-4">
            <button
              type="button"
              onClick={() =>
                updateConfig({
                  ...DEFAULT_GATEWAY_CONFIG,
                  enabled: config.enabled,
                })
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[12px] font-medium text-[#5e554a] transition-colors hover:bg-[#efe9df] hover:text-[#1f1b16]"
            >
              <RotateCcw size={13} strokeWidth={1.5} />
              <span>Reset defaults</span>
            </button>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-[#7b7266]">
                Saved in localStorage
              </span>
              <button
                type="button"
                onClick={() => setIsConfigOpen(false)}
                className="inline-flex h-9 items-center rounded-[8px] bg-[#1f1b16] px-4 text-[13px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
