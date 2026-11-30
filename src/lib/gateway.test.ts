import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GatewayBlockedError,
  buildApiUrl,
  gatewayRequestJson,
  getGatewayConfig,
  saveGatewayConfig,
  subscribeGatewayInspection,
  type GatewayInspection,
} from './gateway.ts';

describe('gateway client', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('builds bare resource URLs with normalized trailing slashes when enabled and /api URLs when disabled', () => {
    expect(
      buildApiUrl('/products?search=mug', {
        enabled: true,
        baseUrl: 'https://gw.example.com/proxy/ecommerce-api/',
        apiKey: 'secret-key',
      }),
    ).toBe('https://gw.example.com/proxy/ecommerce-api/products?search=mug');

    expect(
      buildApiUrl('/api/orders/10492', {
        enabled: true,
        baseUrl: 'https://gw.example.com/proxy/ecommerce-api',
        apiKey: 'secret-key',
      }),
    ).toBe('https://gw.example.com/proxy/ecommerce-api/orders/10492');

    expect(
      buildApiUrl('/products', {
        enabled: false,
        baseUrl: 'https://gw.example.com/proxy/ecommerce-api',
        apiKey: 'secret-key',
      }),
    ).toBe('/api/products');
  });

  it('throws a clear validation error when enabled with an empty gateway base URL', () => {
    expect(() =>
      buildApiUrl('/products', {
        enabled: true,
        baseUrl: '   ',
        apiKey: 'secret-key',
      }),
    ).toThrow(/Protected Gateway Base URL/i);
  });

  it('persists config in localStorage and sends X-API-Key plus Content-Type headers when enabled', async () => {
    saveGatewayConfig({
      enabled: true,
      baseUrl: 'https://gw.example.com/proxy/ecommerce-api',
      apiKey: 'demo-api-key',
    });
    expect(getGatewayConfig()).toEqual({
      enabled: true,
      baseUrl: 'https://gw.example.com/proxy/ecommerce-api',
      apiKey: 'demo-api-key',
    });

    const events: GatewayInspection[] = [];
    const unsubscribe = subscribeGatewayInspection((e) => events.push(e));

    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ products: [] }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'X-Risk-Decision': 'ALLOW',
          'X-Risk-Score': '0.04',
          'X-OWASP-Category': 'NONE',
          'X-AI-Latency-Ms': '9',
          'X-Gateway-Trace-Id': 'trace-allow-1',
        },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    await gatewayRequestJson<{ products: unknown[] }>('/products?search=vase');
    unsubscribe();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe('https://gw.example.com/proxy/ecommerce-api/products?search=vase');
    const headers = init.headers as Record<string, string>;
    expect(headers['X-API-Key']).toBe('demo-api-key');
    expect(headers['Content-Type']).toBe('application/json');

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      status: 200,
      viaGateway: true,
      decision: 'ALLOW',
      riskScore: '0.04',
      owaspCategory: 'NONE',
      latencyMs: '9',
      traceId: 'trace-allow-1',
      blockedReason: null,
    });
  });

  it('extracts gateway headers and throws GatewayBlockedError on 403 and 429 responses', async () => {
    saveGatewayConfig({
      enabled: true,
      baseUrl: 'https://gw.example.com/proxy/ecommerce-api',
      apiKey: 'demo-api-key',
    });

    const events: GatewayInspection[] = [];
    const unsubscribe = subscribeGatewayInspection((e) => events.push(e));

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(
          JSON.stringify({ error: 'Blocked by gateway policy' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'X-Risk-Decision': 'BLOCK',
              'X-Risk-Score': '0.98',
              'X-OWASP-Category': 'OWASP API8',
              'X-AI-Latency-Ms': '14',
              'X-Gateway-Trace-Id': 'trace-block-8',
              'X-Blocked-Reason': 'SQL injection pattern detected',
            },
          },
        );
      }),
    );

    let caught: unknown;
    try {
      await gatewayRequestJson('/products?search=1%27+OR+1%3D1--');
    } catch (err) {
      caught = err;
    }
    unsubscribe();

    expect(caught).toBeInstanceOf(GatewayBlockedError);
    const blocked = caught as GatewayBlockedError;
    expect(blocked.status).toBe(403);
    expect(blocked.inspection).toMatchObject({
      status: 403,
      decision: 'BLOCK',
      riskScore: '0.98',
      owaspCategory: 'OWASP API8',
      latencyMs: '14',
      traceId: 'trace-block-8',
      blockedReason: 'SQL injection pattern detected',
    });
    expect(events).toHaveLength(1);
  });

  it('emits NETWORK_ERROR inspection on fetch rejection when viaGateway is true', async () => {
    saveGatewayConfig({
      enabled: true,
      baseUrl: 'https://unreachable.example.com/proxy/ecommerce-api',
      apiKey: 'demo-api-key',
    });

    const events: GatewayInspection[] = [];
    const unsubscribe = subscribeGatewayInspection((e) => events.push(e));

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );

    await expect(gatewayRequestJson('/products')).rejects.toThrow('Failed to fetch');
    unsubscribe();

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      status: 0,
      viaGateway: true,
      decision: 'NETWORK_ERROR',
      errorMessage: 'Failed to fetch',
    });
  });

  it('supports forceGateway and throws GatewayBlockedError on 429 rate limit responses', async () => {
    saveGatewayConfig({
      enabled: false,
      baseUrl: 'https://gw.example.com/proxy/ecommerce-api',
      apiKey: 'probe-key',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(JSON.stringify({ error: 'Too many requests' }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-Risk-Decision': 'BLOCK',
            'X-Risk-Score': '0.99',
            'X-OWASP-Category': 'OWASP API4',
            'X-AI-Latency-Ms': '5',
            'X-Gateway-Trace-Id': 'trace-429',
            'X-Blocked-Reason': 'Rate flood exceeded',
          },
        });
      }),
    );

    await expect(
      gatewayRequestJson('/login', {
        method: 'POST',
        forceGateway: true,
        body: JSON.stringify({ email: 'a@b.com' }),
      }),
    ).rejects.toMatchObject({
      name: 'GatewayBlockedError',
      status: 429,
    });
  });
});
