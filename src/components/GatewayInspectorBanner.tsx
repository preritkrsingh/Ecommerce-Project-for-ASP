import { AlertOctagon, ShieldCheck, X } from 'lucide-react';
import { useGateway } from '../context/GatewayContext.tsx';

function decisionBadgeClass(decision: string | null, status: number): string {
  if (status === 403 || status === 429 || decision === 'BLOCK') {
    return 'bg-[#dc2626]/15 text-[#fca5a5] border-[#dc2626]/40';
  }
  if (decision === 'CHALLENGE') {
    return 'bg-[#d97706]/15 text-[#fcd34d] border-[#d97706]/40';
  }
  if (decision === 'SHADOW_ALLOW') {
    return 'bg-[#2563eb]/15 text-[#93c5fd] border-[#2563eb]/40';
  }
  return 'bg-[#16a34a]/18 text-[#86efac] border-[#16a34a]/40';
}

export function GatewayInspectorBanner() {
  const { lastInspection, clearInspection } = useGateway();

  if (!lastInspection) return null;

  const isBlocked = lastInspection.status === 403 || lastInspection.status === 429;
  const isNetworkError = lastInspection.status === 0;

  if (isBlocked) {
    return (
      <aside
        role="alert"
        aria-live="assertive"
        data-testid="gateway-blocked-alert"
        className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-[14px] border border-[#dc2626]/45 bg-[#1f1b16] p-4 text-[#fdfbf7] shadow-[0_18px_45px_rgba(31,27,22,0.34)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#dc2626]/20 text-[#f87171]">
              <AlertOctagon size={19} strokeWidth={1.7} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-semibold text-[#fdfbf7]">
                  Blocked by API Security AI Gateway
                </span>
                <span className="rounded-[6px] border border-[#dc2626]/40 bg-[#dc2626]/20 px-2 py-0.5 font-mono text-[11px] font-medium text-[#fca5a5]">
                  HTTP {lastInspection.status}
                </span>
                <span className="rounded-[6px] border border-[#dc2626]/40 bg-[#dc2626]/20 px-2 py-0.5 font-mono text-[11px] font-medium text-[#fca5a5]">
                  {lastInspection.decision ?? 'BLOCK'}
                </span>
              </div>

              <p className="mt-1 text-[13px] text-[#efe9df]">
                {lastInspection.blockedReason ||
                  'Request rejected by gateway security policy.'}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#c7bdb1]">
                <span>
                  Risk Score:{' '}
                  <strong className="text-[#fdfbf7]">
                    {lastInspection.riskScore ?? '—'}
                  </strong>
                </span>
                <span>
                  OWASP:{' '}
                  <strong className="text-[#fdfbf7]">
                    {lastInspection.owaspCategory ?? '—'}
                  </strong>
                </span>
                <span>
                  Latency:{' '}
                  <strong className="text-[#fdfbf7]">
                    {lastInspection.latencyMs ? `${lastInspection.latencyMs} ms` : '—'}
                  </strong>
                </span>
                <span>
                  Trace:{' '}
                  <strong className="text-[#fdfbf7]">
                    {lastInspection.traceId ?? '—'}
                  </strong>
                </span>
                <span className="truncate">
                  {lastInspection.method} {lastInspection.endpointPath}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={clearInspection}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#c7bdb1] transition-colors hover:bg-[#fdfbf7]/10 hover:text-[#fdfbf7]"
            aria-label="Dismiss gateway alert"
          >
            <X size={15} strokeWidth={1.6} />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      data-testid="gateway-inspector-bar"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl rounded-[12px] border border-[#1f1b16]/15 bg-[#1f1b16] px-4 py-2.5 text-[#fdfbf7] shadow-[0_14px_34px_rgba(31,27,22,0.24)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#efe9df]">
            <ShieldCheck size={15} strokeWidth={1.6} className="text-[#86efac]" />
            <span>Gateway</span>
          </span>

          <span className="rounded-[5px] bg-[#fdfbf7]/10 px-2 py-0.5 font-mono text-[11px] tabular-nums">
            {isNetworkError ? 'ERR' : `HTTP ${lastInspection.status}`}
          </span>

          <span
            className={`rounded-[5px] border px-2 py-0.5 font-mono text-[11px] font-medium ${decisionBadgeClass(
              lastInspection.decision,
              lastInspection.status,
            )}`}
          >
            {lastInspection.decision ?? 'INSPECTED'}
          </span>

          {isNetworkError ? (
            <span className="text-[#fca5a5]">
              {lastInspection.errorMessage || 'Unable to reach Gateway URL'}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#c7bdb1]">
              <span>
                Score:{' '}
                <strong className="text-[#fdfbf7]">
                  {lastInspection.riskScore ?? '—'}
                </strong>
              </span>
              <span>
                OWASP:{' '}
                <strong className="text-[#fdfbf7]">
                  {lastInspection.owaspCategory ?? '—'}
                </strong>
              </span>
              <span>
                Latency:{' '}
                <strong className="text-[#fdfbf7]">
                  {lastInspection.latencyMs ? `${lastInspection.latencyMs} ms` : '—'}
                </strong>
              </span>
              {lastInspection.traceId && (
                <span>
                  Trace:{' '}
                  <strong className="text-[#fdfbf7]">{lastInspection.traceId}</strong>
                </span>
              )}
              <span className="text-[#9e9488]">
                {lastInspection.method} {lastInspection.endpointPath}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={clearInspection}
          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[#c7bdb1] transition-colors hover:bg-[#fdfbf7]/10 hover:text-[#fdfbf7]"
          aria-label="Dismiss gateway status"
        >
          <X size={14} strokeWidth={1.6} />
        </button>
      </div>
    </aside>
  );
}
