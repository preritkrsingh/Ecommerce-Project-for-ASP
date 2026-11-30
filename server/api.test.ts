// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { createApp } from './index.ts';

let baseUrl = '';
let closeServer: () => Promise<void>;

beforeAll(async () => {
  const { app, db } = createApp(':memory:');
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
  closeServer = () =>
    new Promise((resolve, reject) => {
      server.close((err) => {
        db.close();
        if (err) reject(err);
        else resolve();
      });
    });
});

afterAll(async () => {
  await closeServer();
});

describe('Kiln & Form API', () => {
  it('lists seeded products and supports category and search filtering', async () => {
    const allRes = await fetch(`${baseUrl}/api/products`);
    expect(allRes.status).toBe(200);
    const allData = await allRes.json();
    expect(allData.products).toHaveLength(10);

    const teaRes = await fetch(`${baseUrl}/api/products?category=tea-coffee`);
    const teaData = await teaRes.json();
    expect(teaData.products.length).toBe(3);
    expect(teaData.products.every((p: { category: string }) => p.category === 'tea-coffee')).toBe(
      true,
    );

    const searchRes = await fetch(`${baseUrl}/api/products?q=walnut`);
    const searchData = await searchRes.json();
    expect(searchData.products.some((p: { slug: string }) => p.slug === 'vesper-walnut-serving-board')).toBe(
      true,
    );
  });

  it('validates promo codes with minimum subtotal thresholds', async () => {
    const lowRes = await fetch(`${baseUrl}/api/promo/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'WELCOME20', subtotalCents: 5000 }),
    });
    const lowData = await lowRes.json();
    expect(lowData.valid).toBe(false);
    expect(lowData.discountCents).toBe(0);

    const okRes = await fetch(`${baseUrl}/api/promo/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'kiln10', subtotalCents: 10000 }),
    });
    const okData = await okRes.json();
    expect(okData.valid).toBe(true);
    expect(okData.discountCents).toBe(1000);
  });

  it('creates an order atomically, decrements stock, and rejects over-stock requests', async () => {
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            productId: 'prod-vase',
            variantId: 'var-vase-tall',
            quantity: 2,
          },
        ],
        shippingAddress: {
          fullName: 'Ada Lovelace',
          email: 'ada@example.com',
          phone: '555-0101',
          line1: '14 Plaster Lane',
          city: 'Portland',
          state: 'OR',
          postalCode: '97205',
          country: 'United States',
        },
        shippingMethod: 'standard',
        promoCode: 'KILN10',
      }),
    });

    expect(orderRes.status).toBe(201);
    const { order } = await orderRes.json();
    expect(order.orderNumber).toMatch(/^KF-2026-/);
    // 2 * $168 = $336 (33600 cents), 10% off = 3360, discounted = 30240 -> free shipping -> tax 8% = 2419 -> total = 32659
    expect(order.subtotalCents).toBe(33600);
    expect(order.discountCents).toBe(3360);
    expect(order.shippingCents).toBe(0);
    expect(order.taxCents).toBe(2419);
    expect(order.totalCents).toBe(32659);

    // Stock was 2, now 0 -> second order must return 409 conflict
    const conflictRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            productId: 'prod-vase',
            variantId: 'var-vase-tall',
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: 'Grace Hopper',
          email: 'grace@example.com',
          phone: '555-0102',
          line1: '22 Oak St',
          city: 'Seattle',
          state: 'WA',
          postalCode: '98101',
          country: 'United States',
        },
        shippingMethod: 'standard',
      }),
    });
    expect(conflictRes.status).toBe(409);

    // Order lookup works
    const lookupRes = await fetch(`${baseUrl}/api/orders/${order.orderNumber}`);
    expect(lookupRes.status).toBe(200);
    const lookupData = await lookupRes.json();
    expect(lookupData.order.customerEmail).toBe('ada@example.com');
  });

  it('adds product reviews and updates product rating average', async () => {
    const postRes = await fetch(`${baseUrl}/api/products/vesper-walnut-serving-board/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorName: 'Liam N.',
        rating: 4,
        title: 'Solid joinery',
        body: 'Heavy walnut slab with very clean chamfered edges.',
      }),
    });
    expect(postRes.status).toBe(201);
    const data = await postRes.json();
    expect(data.reviewCount).toBe(2);
    expect(data.ratingAvg).toBe(4.5);
  });

  it('supports bare resource paths, ?search= queries, /login, and /checkout', async () => {
    const searchRes = await fetch(`${baseUrl}/products?search=walnut`);
    expect(searchRes.status).toBe(200);
    const searchData = await searchRes.json();
    expect(
      searchData.products.some((p: { slug: string }) => p.slug === 'vesper-walnut-serving-board'),
    ).toBe(true);

    const orderRes = await fetch(`${baseUrl}/orders/10492`);
    expect(orderRes.status).toBe(404);
    const orderData = await orderRes.json();
    expect(orderData.error).toBe('Order not found.');

    const loginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'clara@example.com', password: 'demo-password' }),
    });
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.authenticated).toBe(true);
    expect(loginData.user.email).toBe('clara@example.com');

    const checkoutRes = await fetch(`${baseUrl}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: 'prod-carafe', variantId: 'var-carafe-bone', quantity: 1 }],
        totalCents: 9400,
      }),
    });
    expect(checkoutRes.status).toBe(200);
    const checkoutData = await checkoutRes.json();
    expect(checkoutData.ok).toBe(true);
  });
});
