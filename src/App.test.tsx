import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from './App.tsx';
import { StoreProvider } from './context/StoreContext.tsx';
import type { Product } from '../shared/types.ts';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-carafe',
    slug: 'solis-pour-over-carafe',
    name: 'Solis Pour-Over Carafe',
    subtitle: 'Stoneware server with removable brushed brass dripper collar',
    description: 'Wheel-thrown stoneware pour-over.',
    category: 'tea-coffee',
    categoryLabel: 'Tea & Coffee',
    material: 'Stoneware & brass',
    origin: 'Portland, Oregon',
    careNote: 'Dishwasher safe carafe.',
    imageUrl: '/images/prod-carafe.jpg',
    secondaryImageUrl: '/images/hero-kiln.jpg',
    badge: 'Bestseller',
    featured: true,
    ratingAvg: 4.9,
    reviewCount: 2,
    specs: [{ label: 'Capacity', value: '600 ml' }],
    variants: [
      {
        id: 'var-carafe-bone',
        productId: 'prod-carafe',
        sku: 'KF-01-BN',
        label: 'Raw Bone',
        colorHex: '#EAE3D5',
        priceCents: 9400,
        stock: 14,
      },
      {
        id: 'var-carafe-basalt',
        productId: 'prod-carafe',
        sku: 'KF-01-BS',
        label: 'Basalt Matte',
        colorHex: '#33302C',
        priceCents: 9800,
        stock: 6,
      },
    ],
  },
];

describe('Kiln & Form Storefront UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.startsWith('/api/products')) {
          return new Response(JSON.stringify({ products: MOCK_PRODUCTS }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      }),
    );
  });

  it('renders catalog items, switches variants, and adds to shopping bag', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Solis Pour-Over Carafe')).toBeInTheDocument();
    const header = screen.getByRole('banner');
    expect(header).not.toHaveTextContent('All objects');
    expect(header).not.toHaveTextContent('Tableware');
    expect(header).not.toHaveTextContent('Tea & coffee');
    expect(header).not.toHaveTextContent('Wood & brass');
    expect(header).not.toHaveTextContent('Craft');
    expect(screen.queryByText('⌘K')).not.toBeInTheDocument();
    expect(screen.getByText('$94.00')).toBeInTheDocument();

    // Switch variant to Basalt Matte ($98.00)
    fireEvent.click(screen.getByLabelText('Select Basalt Matte'));
    expect(screen.getByText('$98.00')).toBeInTheDocument();

    // Quick add to bag opens CartDrawer and updates bag count
    fireEvent.click(
      screen.getByLabelText('Quick add Solis Pour-Over Carafe (Basalt Matte) to bag'),
    );

    await waitFor(() => {
      expect(screen.getByTestId('bag-count')).toHaveTextContent('1');
      expect(screen.getByText('Your bag')).toBeInTheDocument();
      expect(screen.getByText('Proceed to checkout')).toBeInTheDocument();
    });
  });

  it('configures Security Gateway in localStorage, routes search through gateway, and shows 403 block alert without crashing', async () => {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.startsWith('https://gw.demo.local/proxy/ecommerce-api/products') && url.includes('OR')) {
        return new Response(JSON.stringify({ error: 'SQLi detected' }), {
          status: 403,
          headers: {
            'Content-Type': 'application/json',
            'X-Risk-Decision': 'BLOCK',
            'X-Risk-Score': '0.97',
            'X-OWASP-Category': 'OWASP API8',
            'X-AI-Latency-Ms': '11',
            'X-Gateway-Trace-Id': 'trace-sqli-99',
            'X-Blocked-Reason': 'SQL injection signature in search parameter',
          },
        });
      }
      if (url.startsWith('https://gw.demo.local/proxy/ecommerce-api/products')) {
        return new Response(JSON.stringify({ products: MOCK_PRODUCTS }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-Risk-Decision': 'ALLOW',
            'X-Risk-Score': '0.02',
            'X-OWASP-Category': 'NONE',
            'X-AI-Latency-Ms': '6',
            'X-Gateway-Trace-Id': 'trace-ok-1',
          },
        });
      }
      if (url.startsWith('/api/products')) {
        return new Response(JSON.stringify({ products: MOCK_PRODUCTS }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Solis Pour-Over Carafe')).toBeInTheDocument();

    // Open Security Gateway settings modal from Navbar
    fireEvent.click(screen.getByLabelText('Security Gateway settings'));
    const toggle = screen.getByRole('switch', {
      name: /Route traffic through API Security Gateway/i,
    });
    const urlInput = screen.getByLabelText(/Protected Gateway Base URL/i);
    const keyInput = screen.getByLabelText(/Gateway API Key/i);

    fireEvent.change(urlInput, {
      target: { value: 'https://gw.demo.local/proxy/ecommerce-api' },
    });
    fireEvent.change(keyInput, { target: { value: 'demo-key-123' } });
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    const saved = JSON.parse(
      window.localStorage.getItem('kf_gateway_config_v1') || '{}',
    );
    expect(saved).toEqual({
      enabled: true,
      baseUrl: 'https://gw.demo.local/proxy/ecommerce-api',
      apiKey: 'demo-key-123',
    });

    // Type SQLi payload directly into the storefront filter search bar
    const searchInput = screen.getByLabelText('Filter catalog');
    fireEvent.change(searchInput, { target: { value: "' OR 1=1--" } });

    await waitFor(() => {
      expect(screen.getByTestId('gateway-blocked-alert')).toBeInTheDocument();
    });

    const alertCard = screen.getByTestId('gateway-blocked-alert');
    expect(alertCard).toHaveTextContent('Blocked by API Security AI Gateway');
    expect(alertCard).toHaveTextContent('0.97');
    expect(alertCard).toHaveTextContent('SQL injection signature in search parameter');

    const sqliCall = fetchMock.mock.calls.find(([u]) =>
      String(u).startsWith('https://gw.demo.local/proxy/ecommerce-api/products?search='),
    );
    expect(sqliCall).toBeDefined();
    expect((sqliCall?.[1]?.headers as Record<string, string>)['X-API-Key']).toBe(
      'demo-key-123',
    );
  });

  it('opens Security Test Panel and fires all 5 attack/benign demo triggers through gateway', async () => {
    window.localStorage.setItem(
      'kf_gateway_config_v1',
      JSON.stringify({
        enabled: true,
        baseUrl: 'https://gw.demo.local/proxy/ecommerce-api',
        apiKey: 'test-gw-key',
      }),
    );

    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.endsWith('/orders/10492') || url.endsWith('/checkout') || url.includes('UNION')) {
        return new Response(JSON.stringify({ error: 'Blocked' }), {
          status: 403,
          headers: {
            'Content-Type': 'application/json',
            'X-Risk-Decision': 'BLOCK',
            'X-Risk-Score': '0.96',
            'X-OWASP-Category': 'API',
            'X-AI-Latency-Ms': '12',
            'X-Gateway-Trace-Id': 'trace-demo',
            'X-Blocked-Reason': 'Demo attack blocked',
          },
        });
      }
      if (url.endsWith('/login')) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-Risk-Decision': 'BLOCK',
            'X-Risk-Score': '0.99',
            'X-OWASP-Category': 'OWASP API4',
            'X-AI-Latency-Ms': '8',
            'X-Gateway-Trace-Id': 'trace-rate',
            'X-Blocked-Reason': 'Credential stuffing rate flood detected',
          },
        });
      }
      return new Response(JSON.stringify({ products: MOCK_PRODUCTS }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'X-Risk-Decision': 'ALLOW',
          'X-Risk-Score': '0.01',
          'X-OWASP-Category': 'NONE',
          'X-AI-Latency-Ms': '5',
          'X-Gateway-Trace-Id': 'trace-benign',
        },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByLabelText('Security Demo panel'));
    expect(screen.getByRole('dialog', { name: 'Security Test Panel' })).toBeInTheDocument();

    fireEvent.click(screen.getByText('Normal Browse (Benign)'));
    await waitFor(() => expect(screen.getByTestId('gateway-inspector-bar')).toBeInTheDocument());

    fireEvent.click(screen.getByText('SQL Injection Attack (OWASP API8)'));
    await waitFor(() => expect(screen.getByTestId('gateway-blocked-alert')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Zero-Day BOLA Order Enumeration (OWASP API1)'));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([u]) =>
        String(u).endsWith('/orders/10492'),
      );
      expect(call).toBeDefined();
      expect(
        (call?.[1]?.headers as Record<string, string>)['X-Demo-Bola-Sweep'],
      ).toBe('true');
    });

    fireEvent.click(screen.getByText('Forged JWT Replay (OWASP API2)'));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([u]) =>
        String(u).endsWith('/checkout'),
      );
      expect(call).toBeDefined();
      expect((call?.[1]?.headers as Record<string, string>)['Authorization']).toContain(
        'Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.',
      );
    });

    fireEvent.click(screen.getByText('Credential Stuffing / Rate Flood (OWASP API4)'));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([u]) =>
        String(u).endsWith('/login'),
      );
      expect(call).toBeDefined();
      expect(
        (call?.[1]?.headers as Record<string, string>)['X-Demo-Observed-Rpm'],
      ).toBe('260');
      expect(screen.getByTestId('gateway-blocked-alert')).toHaveTextContent('HTTP 429');
    });
  });

  it('closes SecurityTestDrawer when clicking Configure so SecurityGatewayModal is visible', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ products: MOCK_PRODUCTS }), { status: 200 })),
    );

    render(
      <MemoryRouter initialEntries={['/']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByLabelText('Security Demo panel'));
    expect(screen.getByRole('dialog', { name: 'Security Test Panel' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Configure' }));

    expect(
      screen.queryByRole('dialog', { name: 'Security Test Panel' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: 'Security Gateway Configuration' }),
    ).toBeInTheDocument();
  });

  it('handles 403 gateway blocks cleanly in SearchModal, OrdersPage, WishlistPage, ProductDetailPage, and OrderConfirmationPage', async () => {
    window.localStorage.setItem(
      'kf_gateway_config_v1',
      JSON.stringify({
        enabled: true,
        baseUrl: 'https://gw.demo.local/proxy/ecommerce-api',
        apiKey: 'test-gw-key',
      }),
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('OR') || url.includes('/orders') || url.includes('/products')) {
          return new Response(JSON.stringify({ error: 'Blocked by gateway' }), {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'X-Risk-Decision': 'BLOCK',
              'X-Risk-Score': '0.95',
              'X-OWASP-Category': 'OWASP API8',
              'X-AI-Latency-Ms': '10',
              'X-Gateway-Trace-Id': 'trace-ui-403',
              'X-Blocked-Reason': 'Blocked for demo',
            },
          });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      }),
    );

    // SearchModal 403
    const searchView = render(
      <MemoryRouter initialEntries={['/']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText('Search catalog'));
    const modalInput = screen.getByPlaceholderText(/Search stoneware/i);
    fireEvent.change(modalInput, { target: { value: "' OR 1=1--" } });
    await waitFor(() => {
      expect(screen.getAllByRole('alert').some((el) => el.textContent?.includes('Blocked by API Security AI Gateway'))).toBe(true);
    });
    searchView.unmount();

    // OrdersPage 403
    const ordersView = render(
      <MemoryRouter initialEntries={['/orders']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getAllByRole('alert').some((el) => el.textContent?.includes('HTTP 403'))).toBe(true);
    });
    ordersView.unmount();

    // WishlistPage 403
    const wishlistView = render(
      <MemoryRouter initialEntries={['/saved']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getAllByRole('alert').some((el) => el.textContent?.includes('HTTP 403'))).toBe(true);
    });
    expect(screen.queryByText('No saved objects yet')).not.toBeInTheDocument();
    wishlistView.unmount();

    // ProductDetailPage 403
    const detailView = render(
      <MemoryRouter initialEntries={['/product/solis-pour-over-carafe']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Blocked by API Security AI Gateway' })).toBeInTheDocument();
    });
    detailView.unmount();

    // OrderConfirmationPage 403
    render(
      <MemoryRouter initialEntries={['/orders/10492']}>
        <StoreProvider>
          <AppShell />
        </StoreProvider>
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Blocked by API Security AI Gateway' })).toBeInTheDocument();
    });
  });
});
