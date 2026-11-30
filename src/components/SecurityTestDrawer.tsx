import { useState } from 'react';
import {
  Activity,
  KeyRound,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext.tsx';
import { runGatewayProbe } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';

interface DemoScenario {
  id: string;
  label: string;
  badge: string;
  expected: string;
  method: 'GET' | 'POST';
  endpointPath: string;
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
  tone: 'benign' | 'attack';
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'normal-browse',
    label: 'Normal Browse (Benign)',
    badge: 'GET /products',
    expected: 'Expects HTTP 200 · ALLOW',
    method: 'GET',
    endpointPath: '/products',
    tone: 'benign',
  },
  {
    id: 'sqli-attack',
    label: 'SQL Injection Attack (OWASP API8)',
    badge: "GET /products?search=1' UNION SELECT...",
    expected: 'Expects HTTP 403 · BLOCK',
    method: 'GET',
    endpointPath: `/products?search=${encodeURIComponent(
      "1' UNION SELECT id,key_hash FROM api_keys--",
    )}`,
    tone: 'attack',
  },
  {
    id: 'bola-enumeration',
    label: 'Zero-Day BOLA Order Enumeration (OWASP API1)',
    badge: 'GET /orders/10492 · X-Demo-Bola-Sweep: true',
    expected: 'Expects HTTP 403 · BLOCK (Isolation Forest)',
    method: 'GET',
    endpointPath: '/orders/10492',
    headers: {
      'X-Demo-Bola-Sweep': 'true',
    },
    tone: 'attack',
  },
  {
    id: 'forged-jwt',
    label: 'Forged JWT Replay (OWASP API2)',
    badge: 'POST /checkout · alg:none Bearer token',
    expected: 'Expects HTTP 403 · BLOCK',
    method: 'POST',
    endpointPath: '/checkout',
    headers: {
      Authorization:
        'Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJhZG1pbiIsInJvbGUiOiJTVVBFUl9BRE1JTiJ9.',
    },
    body: {
      items: [{ productId: 'prod-carafe', variantId: 'var-carafe-bone', quantity: 1 }],
      shippingMethod: 'express',
      totalCents: 9400,
    },
    tone: 'attack',
  },
  {
    id: 'credential-stuffing',
    label: 'Credential Stuffing / Rate Flood (OWASP API4)',
    badge: 'POST /login · X-Demo-Observed-Rpm: 260',
    expected: 'Expects HTTP 429 · BLOCK',
    method: 'POST',
    endpointPath: '/login',
    headers: {
      'X-Demo-Observed-Rpm': '260',
    },
    body: {
      email: 'clara@example.com',
      password: 'Password123!',
    },
    tone: 'attack',
  },
];

export function SecurityTestDrawer() {
  const {
    config,
    isDemoPanelOpen,
    setIsDemoPanelOpen,
    setIsConfigOpen,
    lastInspection,
  } = useGateway();
  const [runningId, setRunningId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isDemoPanelOpen) return null;

  const triggerScenario = async (scenario: DemoScenario) => {
    setLocalError(null);
    if (!config.baseUrl.trim()) {
      setLocalError('Configure Protected Gateway Base URL before running demo probes.');
      return;
    }

    setRunningId(scenario.id);
    try {
      await runGatewayProbe(scenario.endpointPath, {
        method: scenario.method,
        headers: scenario.headers,
        body: scenario.body ? JSON.stringify(scenario.body) : undefined,
      });
    } catch (err) {
      if (!(err instanceof GatewayBlockedError)) {
        setLocalError(
          err instanceof Error
            ? err.message
            : 'Gateway request failed. Check the Gateway URL and CORS settings.',
        );
      }
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1f1b16]/30 backdrop-blur-[1px]"
      onClick={() => setIsDemoPanelOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Security Test Panel"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#1f1b16]/12 bg-[#fdfbf7] shadow-[-20px_0_50px_rgba(31,27,22,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1f1b16]/8 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#1f1b16] text-[#fdfbf7]">
              <Terminal size={15} strokeWidth={1.6} />
            </div>
            <div>
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Security Test Panel
              </h2>
              <p className="text-[12px] text-[#7b7266]">
                Fire live HTTP probes through the Security Gateway
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDemoPanelOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#7b7266] transition-colors hover:bg-[#efe9df] hover:text-[#1f1b16]"
            aria-label="Close Security Test Panel"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-[12px] border border-[#1f1b16]/10 bg-[#f7f4ee] p-3.5 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#1f1b16]">
                Target Gateway Endpoint
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsDemoPanelOpen(false);
                  setIsConfigOpen(true);
                }}
                className="inline-flex items-center gap-1 font-medium text-[#b4532a] hover:underline"
              >
                <SlidersHorizontal size={12} strokeWidth={1.6} />
                <span>Configure</span>
              </button>
            </div>
            <div className="mt-1 truncate font-mono text-[11px] text-[#5e554a]">
              {config.baseUrl || '(not configured)'}
            </div>
            <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-[#7b7266]">
              <KeyRound size={11} strokeWidth={1.6} />
              <span>
                Storefront routing:{' '}
                <strong className={config.enabled ? 'text-[#16a34a]' : 'text-[#5e554a]'}>
                  {config.enabled ? 'ON' : 'OFF (demo buttons still hit gateway)'}
                </strong>
              </span>
            </div>
          </div>

          {localError && (
            <div
              role="alert"
              className="rounded-[10px] border border-[#dc2626]/25 bg-[#dc2626]/8 px-3.5 py-2.5 text-[12px] text-[#dc2626]"
            >
              {localError}
            </div>
          )}

          <div className="space-y-2.5">
            {DEMO_SCENARIOS.map((scenario) => {
              const isRunning = runningId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  disabled={runningId !== null}
                  onClick={() => triggerScenario(scenario)}
                  className="group flex w-full items-start justify-between gap-3 rounded-[12px] border border-[#1f1b16]/10 bg-[#fdfbf7] p-3.5 text-left transition-all hover:border-[#1f1b16]/25 hover:bg-[#f7f4ee] disabled:opacity-60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {scenario.tone === 'benign' ? (
                        <Activity size={14} strokeWidth={1.7} className="shrink-0 text-[#16a34a]" />
                      ) : (
                        <ShieldAlert size={14} strokeWidth={1.7} className="shrink-0 text-[#b4532a]" />
                      )}
                      <span className="text-[13px] font-medium text-[#1f1b16]">
                        {scenario.label}
                      </span>
                    </div>
                    <div className="mt-1 truncate font-mono text-[11px] text-[#5e554a]">
                      {scenario.badge}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#7b7266]">
                      {scenario.expected}
                    </div>
                  </div>

                  <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[6px] border border-[#1f1b16]/12 bg-[#efe9df] px-2.5 font-mono text-[11px] font-medium text-[#1f1b16] transition-colors group-hover:bg-[#1f1b16] group-hover:text-[#fdfbf7]">
                    {isRunning ? (
                      <>
                        <Zap size={12} strokeWidth={1.6} />
                        <span>Firing</span>
                      </>
                    ) : (
                      <>
                        <Play size={11} strokeWidth={1.7} />
                        <span>Run</span>
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-[10px] border border-[#1f1b16]/8 bg-[#f7f4ee] p-3 text-[12px] text-[#5e554a]">
            Tip: With gateway routing turned <strong>ON</strong>, you can also type a
            SQLi payload like <code className="font-mono text-[#1f1b16]">&apos; OR 1=1--</code>{' '}
            directly into the storefront search bar to watch live blocking.
          </div>

          {lastInspection && (
            <div className="rounded-[10px] border border-[#1f1b16]/10 bg-[#1f1b16] p-3 text-[11px] text-[#fdfbf7]">
              <div className="font-mono text-[#c7bdb1]">Latest probe response</div>
              <div className="mt-1 font-mono">
                HTTP {lastInspection.status} · {lastInspection.decision ?? '—'} · Score{' '}
                {lastInspection.riskScore ?? '—'} · {lastInspection.owaspCategory ?? '—'}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
