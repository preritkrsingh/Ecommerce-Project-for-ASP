import { DatabaseSync } from 'node:sqlite';

interface SeedProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category: 'tableware' | 'tea-coffee' | 'wood-brass' | 'lighting-textiles';
  categoryLabel: string;
  material: string;
  origin: string;
  careNote: string;
  imageUrl: string;
  secondaryImageUrl: string;
  badge: string | null;
  featured: boolean;
  specs: Array<{ label: string; value: string }>;
  variants: Array<{
    id: string;
    sku: string;
    label: string;
    colorHex: string | null;
    priceCents: number;
    stock: number;
  }>;
  reviews: Array<{
    id: string;
    authorName: string;
    rating: number;
    title: string;
    body: string;
    createdAt: string;
  }>;
}

const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: 'prod-carafe',
    slug: 'solis-pour-over-carafe',
    name: 'Solis Pour-Over Carafe',
    subtitle: 'Stoneware server with removable brushed brass dripper collar',
    description:
      'Wheel-thrown in small kiln runs from iron-flecked stoneware and fitted with a spun unlacquered brass dripper ring. The double-walled collar retains heat without a lid while pouring cleanly from a hand-pulled spout.',
    category: 'tea-coffee',
    categoryLabel: 'Tea & Coffee',
    material: 'High-fire stoneware & unlacquered brass',
    origin: 'Portland, Oregon',
    careNote: 'Stoneware carafe is dishwasher safe. Wipe brass collar dry after rinsing.',
    imageUrl: '/images/prod-carafe.jpg',
    secondaryImageUrl: '/images/prod-carafe.jpg',
    badge: 'Bestseller',
    featured: true,
    specs: [
      { label: 'Capacity', value: '600 ml (2–3 cups)' },
      { label: 'Dimensions', value: '112 × 188 mm' },
      { label: 'Filter size', value: 'Cone 02 paper filters' },
      { label: 'Weight', value: '540 g' },
    ],
    variants: [
      {
        id: 'var-carafe-bone',
        sku: 'KF-01-BN',
        label: 'Raw Bone',
        colorHex: '#EAE3D5',
        priceCents: 9400,
        stock: 14,
      },
      {
        id: 'var-carafe-basalt',
        sku: 'KF-01-BS',
        label: 'Basalt Matte',
        colorHex: '#33302C',
        priceCents: 9800,
        stock: 6,
      },
    ],
    reviews: [
      {
        id: 'rev-1',
        authorName: 'Hannah M.',
        rating: 5,
        title: 'Cleanest pour I own',
        body: 'Holds temperature noticeably longer than glass servers and never dribbles down the spout. The brass collar patinates quietly after a few weeks.',
        createdAt: '2026-10-14T10:22:00Z',
      },
      {
        id: 'rev-2',
        authorName: 'David K.',
        rating: 5,
        title: 'Substantial in the hand',
        body: 'The matte bone glaze has a subtle warmth in morning light. Fits standard 02 filters snugly without sliding.',
        createdAt: '2026-11-02T08:15:00Z',
      },
    ],
  },
  {
    id: 'prod-mugs',
    slug: 'kuro-stoneware-mug-pair',
    name: 'Kuro Stoneware Mug Pair',
    subtitle: 'Set of two tactile ribbed mugs with wide squared handles',
    description:
      'Thrown with fine horizontal throwing ribs on the lower wall for grip and finished in satin mineral glaze. Designed with a thick, heat-retaining base and balanced handle geometry for two or three fingers.',
    category: 'tea-coffee',
    categoryLabel: 'Tea & Coffee',
    material: 'Wheel-thrown stoneware',
    origin: 'Portland, Oregon',
    careNote: 'Dishwasher and microwave safe. Avoid sudden thermal shock.',
    imageUrl: '/images/prod-mugs.jpg',
    secondaryImageUrl: '/images/prod-mugs.jpg',
    badge: null,
    featured: true,
    specs: [
      { label: 'Volume', value: '320 ml each (pair)' },
      { label: 'Dimensions', value: '86 × 94 mm' },
      { label: 'Finish', value: 'Satin mineral glaze' },
      { label: 'Weight', value: '310 g per mug' },
    ],
    variants: [
      {
        id: 'var-mugs-bone',
        sku: 'KF-02-BN',
        label: 'Raw Bone Pair',
        colorHex: '#EAE3D5',
        priceCents: 5800,
        stock: 22,
      },
      {
        id: 'var-mugs-terracotta',
        sku: 'KF-02-TC',
        label: 'Terracotta Pair',
        colorHex: '#B4532A',
        priceCents: 5800,
        stock: 4,
      },
      {
        id: 'var-mugs-mixed',
        sku: 'KF-02-MX',
        label: 'Bone & Terracotta',
        colorHex: '#C98A63',
        priceCents: 6000,
        stock: 11,
      },
    ],
    reviews: [
      {
        id: 'rev-3',
        authorName: 'Claire R.',
        rating: 5,
        title: 'Ideal morning mug weight',
        body: 'Ordered the Bone and Terracotta mix. The unglazed foot ring feels grounded on a wood table.',
        createdAt: '2026-10-28T16:40:00Z',
      },
      {
        id: 'rev-4',
        authorName: 'Tomasz W.',
        rating: 4,
        title: 'Great texture, slightly smaller than 12 oz',
        body: 'Fits about 10.5 oz comfortably with room for milk. The ribbed base gives great grip.',
        createdAt: '2026-11-11T09:05:00Z',
      },
    ],
  },
  {
    id: 'prod-board',
    slug: 'vesper-walnut-serving-board',
    name: 'Vesper Walnut Serving Board',
    subtitle: 'Chamfered solid American black walnut slab',
    description:
      'Milled from kiln-dried heartwood American walnut and hand-rubbed with food-safe cold-pressed tung oil and beeswax. Undercut bevels along the long edges lift the board slightly off the table for effortless pickup.',
    category: 'wood-brass',
    categoryLabel: 'Wood & Brass',
    material: 'FSC-certified American black walnut',
    origin: 'Vermont, USA',
    careNote: 'Hand wash with warm water only. Re-oil quarterly with mineral or tung oil.',
    imageUrl: '/images/prod-board.jpg',
    secondaryImageUrl: '/images/prod-board.jpg',
    badge: null,
    featured: true,
    specs: [
      { label: 'Thickness', value: '24 mm solid heartwood' },
      { label: 'Edge profile', value: '15° undercut chamfer' },
      { label: 'Finish', value: 'Food-safe beeswax & tung oil' },
      { label: 'Weight', value: '1.4 kg (Standard)' },
    ],
    variants: [
      {
        id: 'var-board-std',
        sku: 'KF-03-38',
        label: '38 cm Standard',
        colorHex: '#6B4B34',
        priceCents: 11800,
        stock: 9,
      },
      {
        id: 'var-board-lg',
        sku: 'KF-03-52',
        label: '52 cm Gathering',
        colorHex: '#4F3624',
        priceCents: 15600,
        stock: 3,
      },
    ],
    reviews: [
      {
        id: 'rev-5',
        authorName: 'Sora T.',
        rating: 5,
        title: 'Beautiful grain selection',
        body: 'No knots or sapwood fillers, and the chamfer underneath makes it easy to lift off the counter.',
        createdAt: '2026-09-29T19:10:00Z',
      },
    ],
  },
  {
    id: 'prod-candlestick',
    slug: 'meridian-brass-candlestick',
    name: 'Meridian Brass Candlestick',
    subtitle: 'Lathe-turned unlacquered solid brass taper holder',
    description:
      'Machined from solid C360 architectural brass bar stock with a weighted plinth base that keeps tall tapers steady. Left unlacquered so the surface develops a warm, quiet patina over years of evening use.',
    category: 'lighting-textiles',
    categoryLabel: 'Lighting & Textiles',
    material: 'Turned solid unlacquered brass',
    origin: 'Providence, Rhode Island',
    careNote: 'Warm water rinse removes wax drips cleanly. Polish with brass cloth if brightness is desired.',
    imageUrl: '/images/prod-candlestick.jpg',
    secondaryImageUrl: '/images/prod-candlestick.jpg',
    badge: null,
    featured: true,
    specs: [
      { label: 'Heights', value: '140 mm & 185 mm' },
      { label: 'Socket diameter', value: '22 mm standard taper' },
      { label: 'Base diameter', value: '58 mm weighted' },
      { label: 'Weight', value: '420 g per holder' },
    ],
    variants: [
      {
        id: 'var-candle-single',
        sku: 'KF-04-01',
        label: 'Single (185 mm)',
        colorHex: '#B89554',
        priceCents: 7600,
        stock: 15,
      },
      {
        id: 'var-candle-pair',
        sku: 'KF-04-02',
        label: 'Staggered Pair',
        colorHex: '#9E7D41',
        priceCents: 13800,
        stock: 8,
      },
    ],
    reviews: [
      {
        id: 'rev-6',
        authorName: 'Elena P.',
        rating: 5,
        title: 'Heavy and rock steady',
        body: 'You feel the solid brass weight immediately. Pairs effortlessly with beeswax tapers.',
        createdAt: '2026-10-19T14:30:00Z',
      },
    ],
  },
  {
    id: 'prod-vase',
    slug: 'alder-fluted-vessel',
    name: 'Alder Fluted Vessel',
    subtitle: 'Architectural fluted stoneware vase with glazed interior',
    description:
      'Slip-cast and hand-trimmed in a custom plaster mold to preserve crisp vertical fluting. The exterior stays raw, vitrified buff clay while the interior is sealed with clear waterproof glaze for fresh branches or stems.',
    category: 'tableware',
    categoryLabel: 'Tableware',
    material: 'Raw vitrified stoneware',
    origin: 'Portland, Oregon',
    careNote: 'Watertight interior. Wipe exterior dust with a dry cloth or soft brush.',
    imageUrl: '/images/prod-vase.jpg',
    secondaryImageUrl: '/images/prod-vase.jpg',
    badge: 'Small batch',
    featured: true,
    specs: [
      { label: 'Opening', value: '74 mm rim diameter' },
      { label: 'Wall finish', value: 'Raw sand-blasted clay' },
      { label: 'Interior', value: 'Clear waterproof glaze' },
      { label: 'Weight', value: '980 g (22 cm)' },
    ],
    variants: [
      {
        id: 'var-vase-med',
        sku: 'KF-05-22',
        label: '22 cm Medium',
        colorHex: '#D8CEBE',
        priceCents: 13200,
        stock: 7,
      },
      {
        id: 'var-vase-tall',
        sku: 'KF-05-30',
        label: '30 cm Tall',
        colorHex: '#C5B9A5',
        priceCents: 16800,
        stock: 2,
      },
    ],
    reviews: [
      {
        id: 'rev-7',
        authorName: 'Marcus L.',
        rating: 5,
        title: 'Catches afternoon shadow beautifully',
        body: 'Even completely empty on a shelf, the flutes catch side light like an architectural column.',
        createdAt: '2026-11-05T11:50:00Z',
      },
    ],
  },
  {
    id: 'prod-linen',
    slug: 'clayton-linen-table-runner',
    name: 'Clayton Linen Table Runner',
    subtitle: 'Heavyweight 320 gsm Belgian flax table textile',
    description:
      'Woven in Flanders from long-staple unbleached flax yarns and enzyme-washed for drape right out of the parcel. Finished with wide 3 cm mitred hems that lay flat across dining tables.',
    category: 'lighting-textiles',
    categoryLabel: 'Lighting & Textiles',
    material: '100% Belgian flax linen (320 gsm)',
    origin: 'Kortrijk, Belgium',
    careNote: 'Machine wash cold on gentle cycle. Line dry or tumble low while slightly damp.',
    imageUrl: '/images/prod-linen.jpg',
    secondaryImageUrl: '/images/prod-linen.jpg',
    badge: null,
    featured: false,
    specs: [
      { label: 'Dimensions', value: '45 × 240 cm' },
      { label: 'Fabric weight', value: '320 gsm heavy weave' },
      { label: 'Hemming', value: '30 mm mitred corners' },
      { label: 'Wash care', value: 'Pre-washed, minimal shrink' },
    ],
    variants: [
      {
        id: 'var-linen-oat',
        sku: 'KF-06-OT',
        label: 'Oatmeal Flax',
        colorHex: '#D9D0C1',
        priceCents: 6800,
        stock: 18,
      },
      {
        id: 'var-linen-charcoal',
        sku: 'KF-06-CH',
        label: 'Warm Charcoal',
        colorHex: '#43403B',
        priceCents: 6800,
        stock: 12,
      },
      {
        id: 'var-linen-terracotta',
        sku: 'KF-06-TC',
        label: 'Baked Clay',
        colorHex: '#A65434',
        priceCents: 7200,
        stock: 5,
      },
    ],
    reviews: [
      {
        id: 'rev-8',
        authorName: 'Nadia B.',
        rating: 5,
        title: 'Substantial drape, no stiffness',
        body: 'Much heavier than typical linen runners. Stays flat on our oak dining table without sliding.',
        createdAt: '2026-10-08T17:12:00Z',
      },
    ],
  },
  {
    id: 'prod-dinnerware',
    slug: 'forma-place-setting',
    name: 'Forma 4-Piece Place Setting',
    subtitle: 'Stackable dinner plate, side plate, pasta bowl, and grain bowl',
    description:
      'Pressed and jiggered stoneware engineered with quiet vertical rims so every plate stacks cleanly inside shallow kitchen cabinets. Fired at cone 10 for chip resistance in everyday kitchens.',
    category: 'tableware',
    categoryLabel: 'Tableware',
    material: 'Cone 10 vitrified stoneware',
    origin: 'Portland, Oregon',
    careNote: 'Dishwasher, microwave, and oven safe up to 220°C.',
    imageUrl: '/images/prod-dinnerware.jpg',
    secondaryImageUrl: '/images/prod-dinnerware.jpg',
    badge: 'Studio favorite',
    featured: true,
    specs: [
      { label: 'Dinner plate', value: '270 mm diameter' },
      { label: 'Side plate', value: '205 mm diameter' },
      { label: 'Pasta bowl', value: '215 × 46 mm' },
      { label: 'Grain bowl', value: '155 × 64 mm' },
    ],
    variants: [
      {
        id: 'var-dinner-bone',
        sku: 'KF-07-BN',
        label: 'Raw Bone Set',
        colorHex: '#EAE3D5',
        priceCents: 14500,
        stock: 16,
      },
      {
        id: 'var-dinner-basalt',
        sku: 'KF-07-BS',
        label: 'Basalt Matte Set',
        colorHex: '#33302C',
        priceCents: 14500,
        stock: 9,
      },
    ],
    reviews: [
      {
        id: 'rev-9',
        authorName: 'Owen H.',
        rating: 5,
        title: 'Stacks in half the shelf space',
        body: 'Bought four sets in Raw Bone. Cutlery marks wipe off easily with a little Bar Keepers Friend once a month.',
        createdAt: '2026-11-14T12:45:00Z',
      },
    ],
  },
  {
    id: 'prod-kettle',
    slug: 'nori-cast-iron-kettle',
    name: 'Nori Cast-Iron Kettle',
    subtitle: 'Sand-cast iron kettle with wrapped walnut arch handle',
    description:
      'Traditional sand-cast ironwork updated with a clean cylindrical profile and hand-fitted American walnut handle wrap. Enamel-free interior seasons lightly over time while holding boiling water steady.',
    category: 'tea-coffee',
    categoryLabel: 'Tea & Coffee',
    material: 'Sand-cast iron & walnut',
    origin: 'Iwate, Japan',
    careNote: 'Empty and dry thoroughly with residual heat after boiling. Do not scrub with soap.',
    imageUrl: '/images/prod-kettle.jpg',
    secondaryImageUrl: '/images/prod-kettle.jpg',
    badge: 'Limited run',
    featured: false,
    specs: [
      { label: 'Stovetop', value: 'Gas, electric & induction' },
      { label: 'Interior', value: 'Raw seasoned iron' },
      { label: 'Spout', value: 'Drip-cut poured lip' },
      { label: 'Weight', value: '1.65 kg (700 ml)' },
    ],
    variants: [
      {
        id: 'var-kettle-700',
        sku: 'KF-08-70',
        label: '700 ml Solo',
        colorHex: '#252321',
        priceCents: 16400,
        stock: 5,
      },
      {
        id: 'var-kettle-1100',
        sku: 'KF-08-11',
        label: '1.1 L Pot',
        colorHex: '#252321',
        priceCents: 19200,
        stock: 0,
      },
    ],
    reviews: [
      {
        id: 'rev-10',
        authorName: 'Kenji S.',
        rating: 5,
        title: 'Quiet boil, balanced pour',
        body: 'Works cleanly on our induction cooktop and the walnut handle stays cool enough to lift bare-handed.',
        createdAt: '2026-10-30T07:55:00Z',
      },
    ],
  },
  {
    id: 'prod-tray',
    slug: 'loomis-oak-desk-tray',
    name: 'Loomis Oak Desk Tray',
    subtitle: 'Precision-milled solid white oak valet & stationery tray',
    description:
      'CNC-milled from quartersawn white oak and hand-sanded to 320 grit for a velvety matte feel. Three recessed bays organize fountain pens, keys, eyeglasses, or watches on desks and entry consoles.',
    category: 'wood-brass',
    categoryLabel: 'Wood & Brass',
    material: 'Quartersawn white oak',
    origin: 'Vermont, USA',
    careNote: 'Dust with a dry microfiber cloth. Keep out of standing water.',
    imageUrl: '/images/prod-tray.jpg',
    secondaryImageUrl: '/images/prod-tray.jpg',
    badge: null,
    featured: false,
    specs: [
      { label: 'Dimensions', value: '260 × 140 × 20 mm' },
      { label: 'Compartments', value: '3 recessed bays (1 large, 2 small)' },
      { label: 'Finish', value: 'Matte waterborne hardwax' },
      { label: 'Weight', value: '410 g' },
    ],
    variants: [
      {
        id: 'var-tray-natural',
        sku: 'KF-09-NT',
        label: 'Natural White Oak',
        colorHex: '#C7A97F',
        priceCents: 5400,
        stock: 19,
      },
      {
        id: 'var-tray-smoked',
        sku: 'KF-09-SM',
        label: 'Smoked Oak',
        colorHex: '#5D4A38',
        priceCents: 5800,
        stock: 10,
      },
    ],
    reviews: [
      {
        id: 'rev-11',
        authorName: 'Maya G.',
        rating: 5,
        title: 'Quiet desk anchor',
        body: 'The quartersawn medullary rays look crisp and understated. Cork pads underneath keep it from sliding.',
        createdAt: '2026-11-18T15:02:00Z',
      },
    ],
  },
  {
    id: 'prod-candles',
    slug: 'atelier-beeswax-taper-set',
    name: 'Atelier Beeswax Taper Set',
    subtitle: 'Six hand-dipped 100% pure apiary beeswax tapers',
    description:
      'Dipped thirty times in filtered wildflower beeswax with braided unbleached cotton wicks for a clean, smokeless burn. Naturally honey-scented without added synthetic fragrance.',
    category: 'lighting-textiles',
    categoryLabel: 'Lighting & Textiles',
    material: '100% filtered apiary beeswax',
    origin: 'Willamette Valley, Oregon',
    careNote: 'Trim cotton wick to 6 mm before each lighting. Fits 22 mm standard holders.',
    imageUrl: '/images/prod-candles.jpg',
    secondaryImageUrl: '/images/prod-candles.jpg',
    badge: null,
    featured: false,
    specs: [
      { label: 'Quantity', value: 'Bundle of 6 tapers' },
      { label: 'Dimensions', value: '22 × 250 mm' },
      { label: 'Burn time', value: 'Approx. 9 hours per taper' },
      { label: 'Wick', value: 'Unbleached braided cotton' },
    ],
    variants: [
      {
        id: 'var-taper-honey',
        sku: 'KF-10-HN',
        label: 'Raw Honey (Set of 6)',
        colorHex: '#D8A24A',
        priceCents: 4200,
        stock: 30,
      },
      {
        id: 'var-taper-ochre',
        sku: 'KF-10-OC',
        label: 'Deep Ochre (Set of 6)',
        colorHex: '#9D6227',
        priceCents: 4400,
        stock: 14,
      },
    ],
    reviews: [
      {
        id: 'rev-12',
        authorName: 'Iris V.',
        rating: 5,
        title: 'Zero drip when kept away from drafts',
        body: 'Warm natural honey aroma even unlit. Fits the Meridian brass candlesticks tightly.',
        createdAt: '2026-11-20T20:10:00Z',
      },
    ],
  },
];

const SEED_PROMOS = [
  {
    code: 'KILN10',
    description: '10% off your order',
    discountType: 'percent',
    discountValue: 10,
    minSubtotalCents: 0,
  },
  {
    code: 'WELCOME20',
    description: '$20 off orders of $100 or more',
    discountType: 'fixed',
    discountValue: 2000,
    minSubtotalCents: 10000,
  },
];

export function seedDatabase(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) as count FROM products').get() as {
    count: number;
  };
  if (existing.count > 0) {
    const syncProduct = db.prepare(`
      UPDATE products
      SET image_url = ?, secondary_image_url = ?, description = ?, specs_json = ?
      WHERE id = ?
    `);
    for (const p of SEED_PRODUCTS) {
      syncProduct.run(
        p.imageUrl,
        p.secondaryImageUrl,
        p.description,
        JSON.stringify(p.specs),
        p.id,
      );
    }
    return;
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, slug, name, subtitle, description, category, category_label,
      material, origin, care_note, image_url, secondary_image_url,
      badge, featured, specs_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO product_variants (
      id, product_id, sku, label, color_hex, price_cents, stock
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertReview = db.prepare(`
    INSERT INTO reviews (
      id, product_id, author_name, rating, title, body, verified_purchase, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPromo = db.prepare(`
    INSERT INTO promo_codes (
      code, description, discount_type, discount_value, min_subtotal_cents, active
    ) VALUES (?, ?, ?, ?, ?, 1)
  `);

  db.exec('BEGIN');
  try {
    const baseTime = new Date('2026-09-01T12:00:00Z').getTime();
    SEED_PRODUCTS.forEach((p, idx) => {
      const createdAt = new Date(baseTime + idx * 86400000).toISOString();
      insertProduct.run(
        p.id,
        p.slug,
        p.name,
        p.subtitle,
        p.description,
        p.category,
        p.categoryLabel,
        p.material,
        p.origin,
        p.careNote,
        p.imageUrl,
        p.secondaryImageUrl,
        p.badge,
        p.featured ? 1 : 0,
        JSON.stringify(p.specs),
        createdAt,
      );

      for (const v of p.variants) {
        insertVariant.run(
          v.id,
          p.id,
          v.sku,
          v.label,
          v.colorHex,
          v.priceCents,
          v.stock,
        );
      }

      for (const r of p.reviews) {
        insertReview.run(
          r.id,
          p.id,
          r.authorName,
          r.rating,
          r.title,
          r.body,
          1,
          r.createdAt,
        );
      }
    });

    for (const promo of SEED_PROMOS) {
      insertPromo.run(
        promo.code,
        promo.description,
        promo.discountType,
        promo.discountValue,
        promo.minSubtotalCents,
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
