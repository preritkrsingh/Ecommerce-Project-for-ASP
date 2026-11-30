export type RiskDecision =
  | 'ALLOW'
  | 'CHALLENGE'
  | 'BLOCK'
  | 'SHADOW_ALLOW'
  | 'NETWORK_ERROR'
  | string;

export interface GatewayConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
}

export interface GatewayInspection {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  endpointPath: string;
  status: number;
  viaGateway: boolean;
  decision: RiskDecision | null;
  riskScore: string | null;
  owaspCategory: string | null;
  latencyMs: string | null;
  traceId: string | null;
  blockedReason: string | null;
  errorMessage?: string;
}

export class GatewayBlockedError extends Error {
  readonly status: number;
  readonly inspection: GatewayInspection;

  constructor(message: string, status: number, inspection: GatewayInspection) {
    super(message);
    this.name = 'GatewayBlockedError';
    this.status = status;
    this.inspection = inspection;
  }
}

export const GATEWAY_CONFIG_STORAGE_KEY = 'kf_gateway_config_v1';

export const DEFAULT_GATEWAY_CONFIG: GatewayConfig = {
  enabled: false,
  baseUrl: 'http://localhost:3000/proxy/ecommerce-api',
  apiKey: 'asp_live_641fdd88b7e872092b87123d92e0c4b6',
};

type InspectionListener = (inspection: GatewayInspection) => void;
const listeners = new Set<InspectionListener>();

export function subscribeGatewayInspection(listener: InspectionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitInspection(inspection: GatewayInspection): void {
  for (const listener of listeners) {
    listener(inspection);
  }
}

export function getGatewayConfig(): GatewayConfig {
  try {
    const raw = window.localStorage.getItem(GATEWAY_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GATEWAY_CONFIG };
    const parsed = JSON.parse(raw) as Partial<GatewayConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      baseUrl:
        typeof parsed.baseUrl === 'string'
          ? parsed.baseUrl
          : DEFAULT_GATEWAY_CONFIG.baseUrl,
      apiKey:
        typeof parsed.apiKey === 'string'
          ? parsed.apiKey
          : DEFAULT_GATEWAY_CONFIG.apiKey,
    };
  } catch {
    return { ...DEFAULT_GATEWAY_CONFIG };
  }
}

export function saveGatewayConfig(next: GatewayConfig): GatewayConfig {
  const sanitized: GatewayConfig = {
    enabled: Boolean(next.enabled),
    baseUrl: next.baseUrl.trim(),
    apiKey: next.apiKey.trim(),
  };
  try {
    window.localStorage.setItem(
      GATEWAY_CONFIG_STORAGE_KEY,
      JSON.stringify(sanitized),
    );
  } catch {
    // Ignore storage quota errors
  }
  return sanitized;
}

export function normalizeEndpointPath(endpointPath: string): string {
  const withLeadingSlash = endpointPath.startsWith('/')
    ? endpointPath
    : `/${endpointPath}`;
  const stripped = withLeadingSlash.replace(/^\/api(?=\/|\?|$)/, '');
  if (!stripped || stripped.startsWith('?')) {
    return `/${stripped}`;
  }
  return stripped.startsWith('/') ? stripped : `/${stripped}`;
}

export function buildApiUrl(
  endpointPath: string,
  config: GatewayConfig = getGatewayConfig(),
): string {
  const barePath = normalizeEndpointPath(endpointPath);
  if (!config.enabled) {
    return `/api${barePath === '/' ? '' : barePath}`;
  }
  const base = config.baseUrl.trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error(
      'Protected Gateway Base URL is required when gateway routing is enabled.',
    );
  }
  return `${base}${barePath}`;
}

function normalizeHeaders(headers?: HeadersInit): Record<string, string> {
  if (!headers) return {};
  if (headers instanceof Headers) {
    const result: Record<string, string> = {};
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return { ...headers };
}

function makeInspectionId(): string {
  return `gw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface GatewayRequestOptions extends RequestInit {
  forceGateway?: boolean;
}

export async function gatewayRequestJson<T>(
  endpointPath: string,
  options?: GatewayRequestOptions,
): Promise<T> {
  const storedConfig = getGatewayConfig();
  const effectiveConfig: GatewayConfig = options?.forceGateway
    ? { ...storedConfig, enabled: true }
    : storedConfig;
  const viaGateway = effectiveConfig.enabled;
  const method = (options?.method ?? 'GET').toUpperCase();
  const barePath = normalizeEndpointPath(endpointPath);
  const url = buildApiUrl(barePath, effectiveConfig);

  const { forceGateway: _force, headers: customHeaders, ...restOptions } =
    options ?? {};

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(viaGateway ? { 'X-API-Key': effectiveConfig.apiKey } : {}),
    ...normalizeHeaders(customHeaders),
  };

  let res: Response;
  try {
    res = await fetch(url, {
      ...restOptions,
      method,
      headers,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to reach API Security Gateway.';
    if (viaGateway) {
      emitInspection({
        id: makeInspectionId(),
        timestamp: new Date().toISOString(),
        method,
        url,
        endpointPath: barePath,
        status: 0,
        viaGateway: true,
        decision: 'NETWORK_ERROR',
        riskScore: null,
        owaspCategory: null,
        latencyMs: null,
        traceId: null,
        blockedReason: null,
        errorMessage: message,
      });
    }
    throw err;
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const decision = res.headers.get('X-Risk-Decision');
  const riskScore = res.headers.get('X-Risk-Score');
  const owaspCategory = res.headers.get('X-OWASP-Category');
  const latencyMs = res.headers.get('X-AI-Latency-Ms');
  const traceId = res.headers.get('X-Gateway-Trace-Id');
  const headerBlockedReason = res.headers.get('X-Blocked-Reason');

  const bodyError =
    typeof data.error === 'string'
      ? data.error
      : typeof data.message === 'string'
        ? data.message
        : typeof data.reason === 'string'
          ? data.reason
          : null;

  const isBlockedStatus = res.status === 403 || res.status === 429;
  const blockedReason =
    headerBlockedReason ||
    (isBlockedStatus
      ? bodyError || `Blocked by API Security AI Gateway (HTTP ${res.status})`
      : null);

  const inspection: GatewayInspection = {
    id: makeInspectionId(),
    timestamp: new Date().toISOString(),
    method,
    url,
    endpointPath: barePath,
    status: res.status,
    viaGateway,
    decision,
    riskScore,
    owaspCategory,
    latencyMs,
    traceId,
    blockedReason,
    errorMessage: !res.ok ? bodyError ?? undefined : undefined,
  };

  if (viaGateway || decision !== null || isBlockedStatus) {
    emitInspection(inspection);
  }

  if (isBlockedStatus) {
    throw new GatewayBlockedError(
      blockedReason || `Blocked by API Security AI Gateway (HTTP ${res.status})`,
      res.status,
      inspection,
    );
  }

  if (!res.ok) {
    throw new Error(bodyError || `Request failed (${res.status})`);
  }

  return data as T;
}
