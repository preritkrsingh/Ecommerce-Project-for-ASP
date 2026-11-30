import crypto from 'node:crypto';
import express, { type Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import type {
  CreateOrderRequest,
  OrderItemRecord,
  OrderRecord,
  Product,
  ProductReview,
  ProductVariant,
  ShippingAddress,
} from '../shared/types.ts';
import {
  calculateShippingCents,
  calculateTaxCents,
  validatePromoCode,
} from './pricing.ts';

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category: Product['category'];
  category_label: string;
  material: string;
  origin: string;
  care_note: string;
  image_url: string;
  secondary_image_url: string;
  badge: string | null;
  featured: number;
  specs_json: string;
  created_at: string;
}

interface VariantRow {
  id: string;
  product_id: string;
  sku: string;
  label: string;
  color_hex: string | null;
  price_cents: number;
  stock: number;
}

interface ReviewRow {
  id: string;
  product_id: string;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  verified_purchase: number;
  created_at: string;
}

function hydrateProducts(db: DatabaseSync, productRows: ProductRow[]): Product[] {
  if (productRows.length === 0) return [];

  const allVariants = db
    .prepare('SELECT * FROM product_variants ORDER BY price_cents ASC')
    .all() as unknown as VariantRow[];
  const reviewStats = db
    .prepare(
      `SELECT product_id, COALESCE(AVG(rating), 0) as avg_rating, COUNT(*) as review_count
       FROM reviews GROUP BY product_id`,
    )
    .all() as unknown as Array<{
    product_id: string;
    avg_rating: number;
    review_count: number;
  }>;

  const variantsByProduct = new Map<string, ProductVariant[]>();
  for (const v of allVariants) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
      id: v.id,
      productId: v.product_id,
      sku: v.sku,
      label: v.label,
      colorHex: v.color_hex,
      priceCents: v.price_cents,
      stock: v.stock,
    });
    variantsByProduct.set(v.product_id, list);
  }

  const statsByProduct = new Map<string, { avg: number; count: number }>();
  for (const s of reviewStats) {
    statsByProduct.set(s.product_id, {
      avg: Math.round(s.avg_rating * 10) / 10,
      count: s.review_count,
    });
  }

  return productRows.map((row) => {
    const stats = statsByProduct.get(row.id) ?? { avg: 5, count: 0 };
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      subtitle: row.subtitle,
      description: row.description,
      category: row.category,
      categoryLabel: row.category_label,
      material: row.material,
      origin: row.origin,
      careNote: row.care_note,
      imageUrl: row.image_url,
      secondaryImageUrl: row.secondary_image_url,
      badge: row.badge,
      featured: Boolean(row.featured),
      ratingAvg: stats.avg,
      reviewCount: stats.count,
      specs: JSON.parse(row.specs_json),
      variants: variantsByProduct.get(row.id) ?? [],
    };
  });
}

function validateShippingAddress(addr: ShippingAddress | undefined): string | null {
  if (!addr) return 'Shipping address is required.';
  if (!addr.fullName?.trim()) return 'Full name is required.';
  if (!addr.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr.email.trim())) {
    return 'A valid email address is required.';
  }
  if (!addr.line1?.trim()) return 'Street address is required.';
  if (!addr.city?.trim()) return 'City is required.';
  if (!addr.postalCode?.trim()) return 'Postal code is required.';
  if (!addr.country?.trim()) return 'Country is required.';
  return null;
}

export function createApiRouter(db: DatabaseSync): Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  router.get('/products', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const rawSearch =
      typeof req.query.search === 'string'
        ? req.query.search
        : typeof req.query.q === 'string'
          ? req.query.q
          : '';
    const search = rawSearch.trim().toLowerCase();
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
    const inStockOnly = req.query.inStock === 'true';

    let rows = db.prepare('SELECT * FROM products').all() as unknown as ProductRow[];
    let products = hydrateProducts(db, rows);

    if (category && category !== 'all') {
      products = products.filter((p) => p.category === category);
    }

    if (search) {
      products = products.filter((p) => {
        const haystack = [
          p.name,
          p.subtitle,
          p.description,
          p.material,
          p.categoryLabel,
          ...p.variants.map((v) => `${v.label} ${v.sku}`),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(search);
      });
    }

    if (inStockOnly) {
      products = products.filter((p) => p.variants.some((v) => v.stock > 0));
    }

    const minPrice = (p: Product) =>
      Math.min(...p.variants.map((v) => v.priceCents));

    switch (sort) {
      case 'price-asc':
        products.sort((a, b) => minPrice(a) - minPrice(b));
        break;
      case 'price-desc':
        products.sort((a, b) => minPrice(b) - minPrice(a));
        break;
      case 'rating':
        products.sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount);
        break;
      case 'featured':
      default:
        products.sort((a, b) => Number(b.featured) - Number(a.featured));
        break;
    }

    res.json({ products });
  });

  router.get('/products/:slug', (req, res) => {
    const row = db
      .prepare('SELECT * FROM products WHERE slug = ?')
      .get(req.params.slug) as unknown as ProductRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const [product] = hydrateProducts(db, [row]);
    const reviewRows = db
      .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
      .all(product.id) as unknown as ReviewRow[];

    const reviews: ProductReview[] = reviewRows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      authorName: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      verifiedPurchase: Boolean(r.verified_purchase),
      createdAt: r.created_at,
    }));

    const relatedRows = db
      .prepare('SELECT * FROM products WHERE id != ? AND category = ? LIMIT 3')
      .all(product.id, product.category) as unknown as ProductRow[];
    const relatedFallback =
      relatedRows.length < 3
        ? (db
            .prepare('SELECT * FROM products WHERE id != ? LIMIT ?')
            .all(product.id, 3) as unknown as ProductRow[])
        : relatedRows;

    const related = hydrateProducts(
      db,
      relatedRows.length >= 2 ? relatedRows : relatedFallback.slice(0, 3),
    );

    res.json({ product, reviews, related });
  });

  router.post('/products/:slug/reviews', (req, res) => {
    const productRow = db
      .prepare('SELECT id FROM products WHERE slug = ?')
      .get(req.params.slug) as { id: string } | undefined;

    if (!productRow) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const authorName = String(req.body?.authorName ?? '').trim();
    const title = String(req.body?.title ?? '').trim();
    const body = String(req.body?.body ?? '').trim();
    const rating = Number(req.body?.rating);

    if (!authorName || authorName.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (!title || !body || body.length < 10) {
      res.status(400).json({ error: 'Please include a title and at least 10 characters in your review.' });
      return;
    }

    const review: ProductReview = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: productRow.id,
      authorName,
      rating,
      title,
      body,
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    };

    db.prepare(
      `INSERT INTO reviews (id, product_id, author_name, rating, title, body, verified_purchase, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      review.id,
      review.productId,
      review.authorName,
      review.rating,
      review.title,
      review.body,
      1,
      review.createdAt,
    );

    const stats = db
      .prepare(
        `SELECT COALESCE(AVG(rating), 0) as avg_rating, COUNT(*) as review_count
         FROM reviews WHERE product_id = ?`,
      )
      .get(productRow.id) as { avg_rating: number; review_count: number };

    res.status(201).json({
      review,
      ratingAvg: Math.round(stats.avg_rating * 10) / 10,
      reviewCount: stats.review_count,
    });
  });

  router.post('/promo/validate', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const subtotalCents = Number(req.body?.subtotalCents ?? 0);
    if (!Number.isFinite(subtotalCents) || subtotalCents < 0) {
      res.status(400).json({ error: 'Invalid subtotal.' });
      return;
    }
    const result = validatePromoCode(db, code, Math.round(subtotalCents));
    res.json(result);
  });

  router.post('/orders', (req, res) => {
    const payload = req.body as CreateOrderRequest | undefined;
    if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
      res.status(400).json({ error: 'Your bag is empty.' });
      return;
    }

    const addrError = validateShippingAddress(payload.shippingAddress);
    if (addrError) {
      res.status(400).json({ error: addrError });
      return;
    }

    const shippingMethod =
      payload.shippingMethod === 'express' ? 'express' : 'standard';

    const getVariantStmt = db.prepare(`
      SELECT v.id, v.product_id, v.sku, v.label, v.price_cents, v.stock,
             p.name as product_name, p.image_url
      FROM product_variants v
      JOIN products p ON p.id = v.product_id
      WHERE v.id = ? AND v.product_id = ?
    `);

    const decrementStockStmt = db.prepare(`
      UPDATE product_variants
      SET stock = stock - ?
      WHERE id = ? AND stock >= ?
    `);

    db.exec('BEGIN IMMEDIATE');
    try {
      let subtotalCents = 0;
      const lineItems: OrderItemRecord[] = [];

      // Merge duplicate variant entries if any
      const requestedMap = new Map<string, { productId: string; variantId: string; quantity: number }>();
      for (const item of payload.items) {
        const qty = Number(item.quantity);
        if (!item.productId || !item.variantId || !Number.isInteger(qty) || qty < 1) {
          db.exec('ROLLBACK');
          res.status(400).json({ error: 'Invalid item quantity.' });
          return;
        }
        const key = `${item.productId}:${item.variantId}`;
        const prev = requestedMap.get(key);
        if (prev) {
          prev.quantity += qty;
        } else {
          requestedMap.set(key, {
            productId: item.productId,
            variantId: item.variantId,
            quantity: qty,
          });
        }
      }

      for (const reqItem of requestedMap.values()) {
        const variant = getVariantStmt.get(reqItem.variantId, reqItem.productId) as
          | {
              id: string;
              product_id: string;
              sku: string;
              label: string;
              price_cents: number;
              stock: number;
              product_name: string;
              image_url: string;
            }
          | undefined;

        if (!variant) {
          db.exec('ROLLBACK');
          res.status(400).json({ error: 'One or more items in your bag are no longer available.' });
          return;
        }

        if (variant.stock < reqItem.quantity) {
          db.exec('ROLLBACK');
          res.status(409).json({
            error:
              variant.stock === 0
                ? `${variant.product_name} (${variant.label}) is out of stock.`
                : `Only ${variant.stock} left in stock for ${variant.product_name} (${variant.label}).`,
          });
          return;
        }

        const updateResult = decrementStockStmt.run(
          reqItem.quantity,
          variant.id,
          reqItem.quantity,
        );
        if (updateResult.changes === 0) {
          db.exec('ROLLBACK');
          res.status(409).json({
            error: `Insufficient stock for ${variant.product_name} (${variant.label}).`,
          });
          return;
        }

        const lineTotalCents = variant.price_cents * reqItem.quantity;
        subtotalCents += lineTotalCents;

        lineItems.push({
          id: `oi-${crypto.randomUUID().slice(0, 8)}`,
          productId: variant.product_id,
          variantId: variant.id,
          productName: variant.product_name,
          variantLabel: variant.label,
          sku: variant.sku,
          imageUrl: variant.image_url,
          unitPriceCents: variant.price_cents,
          quantity: reqItem.quantity,
          lineTotalCents,
        });
      }

      let appliedPromoCode: string | null = null;
      let discountCents = 0;
      if (payload.promoCode?.trim()) {
        const promoResult = validatePromoCode(db, payload.promoCode, subtotalCents);
        if (!promoResult.valid) {
          db.exec('ROLLBACK');
          res.status(400).json({ error: promoResult.message });
          return;
        }
        appliedPromoCode = promoResult.code;
        discountCents = promoResult.discountCents;
      }

      const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
      const shippingCents = calculateShippingCents(discountedSubtotal, shippingMethod);
      const taxCents = calculateTaxCents(discountedSubtotal);
      const totalCents = discountedSubtotal + shippingCents + taxCents;

      const orderId = `ord-${crypto.randomUUID().slice(0, 12)}`;
      const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      const orderNumber = `KF-2026-${suffix}`;
      const createdAt = new Date().toISOString();

      db.prepare(
        `INSERT INTO orders (
          id, order_number, status, customer_name, customer_email,
          shipping_address_json, shipping_method, promo_code,
          subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        orderId,
        orderNumber,
        'confirmed',
        payload.shippingAddress.fullName.trim(),
        payload.shippingAddress.email.trim().toLowerCase(),
        JSON.stringify(payload.shippingAddress),
        shippingMethod,
        appliedPromoCode,
        subtotalCents,
        discountCents,
        shippingCents,
        taxCents,
        totalCents,
        createdAt,
      );

      const insertItemStmt = db.prepare(`
        INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_name, variant_label,
          sku, image_url, unit_price_cents, quantity, line_total_cents
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const li of lineItems) {
        insertItemStmt.run(
          li.id,
          orderId,
          li.productId,
          li.variantId,
          li.productName,
          li.variantLabel,
          li.sku,
          li.imageUrl,
          li.unitPriceCents,
          li.quantity,
          li.lineTotalCents,
        );
      }

      db.exec('COMMIT');

      const order: OrderRecord = {
        id: orderId,
        orderNumber,
        status: 'confirmed',
        customerName: payload.shippingAddress.fullName.trim(),
        customerEmail: payload.shippingAddress.email.trim().toLowerCase(),
        shippingAddress: payload.shippingAddress,
        shippingMethod,
        promoCode: appliedPromoCode,
        subtotalCents,
        discountCents,
        shippingCents,
        taxCents,
        totalCents,
        createdAt,
        items: lineItems,
      };

      res.status(201).json({ order });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });

  router.get('/orders', (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    const orderNumber =
      typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';

    let orderRows: Array<{
      id: string;
      order_number: string;
      status: OrderRecord['status'];
      customer_name: string;
      customer_email: string;
      shipping_address_json: string;
      shipping_method: OrderRecord['shippingMethod'];
      promo_code: string | null;
      subtotal_cents: number;
      discount_cents: number;
      shipping_cents: number;
      tax_cents: number;
      total_cents: number;
      created_at: string;
    }>;

    if (orderNumber && email) {
      orderRows = db
        .prepare(
          'SELECT * FROM orders WHERE order_number = ? AND customer_email = ? ORDER BY created_at DESC',
        )
        .all(orderNumber, email) as typeof orderRows;
    } else if (email) {
      orderRows = db
        .prepare('SELECT * FROM orders WHERE customer_email = ? ORDER BY created_at DESC')
        .all(email) as typeof orderRows;
    } else if (orderNumber) {
      orderRows = db
        .prepare('SELECT * FROM orders WHERE order_number = ? ORDER BY created_at DESC')
        .all(orderNumber) as typeof orderRows;
    } else {
      orderRows = db
        .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 20')
        .all() as typeof orderRows;
    }

    const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
    const orders: OrderRecord[] = orderRows.map((o) => {
      const itemRows = itemStmt.all(o.id) as Array<{
        id: string;
        product_id: string;
        variant_id: string;
        product_name: string;
        variant_label: string;
        sku: string;
        image_url: string;
        unit_price_cents: number;
        quantity: number;
        line_total_cents: number;
      }>;
      return {
        id: o.id,
        orderNumber: o.order_number,
        status: o.status,
        customerName: o.customer_name,
        customerEmail: o.customer_email,
        shippingAddress: JSON.parse(o.shipping_address_json),
        shippingMethod: o.shipping_method,
        promoCode: o.promo_code,
        subtotalCents: o.subtotal_cents,
        discountCents: o.discount_cents,
        shippingCents: o.shipping_cents,
        taxCents: o.tax_cents,
        totalCents: o.total_cents,
        createdAt: o.created_at,
        items: itemRows.map((i) => ({
          id: i.id,
          productId: i.product_id,
          variantId: i.variant_id,
          productName: i.product_name,
          variantLabel: i.variant_label,
          sku: i.sku,
          imageUrl: i.image_url,
          unitPriceCents: i.unit_price_cents,
          quantity: i.quantity,
          lineTotalCents: i.line_total_cents,
        })),
      };
    });

    res.json({ orders });
  });

  router.get('/orders/:orderNumber', (req, res) => {
    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const o = db
      .prepare('SELECT * FROM orders WHERE order_number = ?')
      .get(orderNumber) as
      | {
          id: string;
          order_number: string;
          status: OrderRecord['status'];
          customer_name: string;
          customer_email: string;
          shipping_address_json: string;
          shipping_method: OrderRecord['shippingMethod'];
          promo_code: string | null;
          subtotal_cents: number;
          discount_cents: number;
          shipping_cents: number;
          tax_cents: number;
          total_cents: number;
          created_at: string;
        }
      | undefined;

    if (!o) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const itemRows = db
      .prepare('SELECT * FROM order_items WHERE order_id = ?')
      .all(o.id) as Array<{
      id: string;
      product_id: string;
      variant_id: string;
      product_name: string;
      variant_label: string;
      sku: string;
      image_url: string;
      unit_price_cents: number;
      quantity: number;
      line_total_cents: number;
    }>;

    const order: OrderRecord = {
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      customerName: o.customer_name,
      customerEmail: o.customer_email,
      shippingAddress: JSON.parse(o.shipping_address_json),
      shippingMethod: o.shipping_method,
      promoCode: o.promo_code,
      subtotalCents: o.subtotal_cents,
      discountCents: o.discount_cents,
      shippingCents: o.shipping_cents,
      taxCents: o.tax_cents,
      totalCents: o.total_cents,
      createdAt: o.created_at,
      items: itemRows.map((i) => ({
        id: i.id,
        productId: i.product_id,
        variantId: i.variant_id,
        productName: i.product_name,
        variantLabel: i.variant_label,
        sku: i.sku,
        imageUrl: i.image_url,
        unitPriceCents: i.unit_price_cents,
        quantity: i.quantity,
        lineTotalCents: i.line_total_cents,
      })),
    };

    res.json({ order });
  });

  router.post('/newsletter', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM newsletter_subscribers WHERE email = ?')
      .get(email) as { id: string } | undefined;

    if (existing) {
      res.json({ subscribed: true, alreadySubscribed: true, message: 'You are already subscribed to studio dispatches.' });
      return;
    }

    db.prepare(
      'INSERT INTO newsletter_subscribers (id, email, created_at) VALUES (?, ?, ?)',
    ).run(`sub-${crypto.randomUUID().slice(0, 8)}`, email, new Date().toISOString());

    res.status(201).json({
      subscribed: true,
      alreadySubscribed: false,
      message: 'Subscribed. Use code KILN10 for 10% off your first order.',
    });
  });

  router.post('/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'A valid email address is required.' });
      return;
    }
    res.json({
      authenticated: true,
      user: {
        email,
        role: 'customer',
      },
    });
  });

  router.post('/checkout', (req, res) => {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Checkout requires at least one item.' });
      return;
    }
    res.json({
      ok: true,
      status: 'checkout_received',
      itemCount: items.length,
    });
  });

  return router;
}
