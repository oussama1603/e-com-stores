/**
 * Development seed: one demo user with five stores, categories, products,
 * about three months of orders and one shopper account. Safe to re-run: the demo user (and, through
 * cascades, everything it owns) is deleted and recreated each time.
 */
import { createStoreBlueprint } from '@multistore/shared';
import type { OrderStatus, ProductStatus, StoreStatus } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/lib/password.js';
import { prisma } from '../src/lib/prisma.js';
import { slugify } from '../src/utils/slug.js';

export const DEMO_USER = {
  name: 'Demo Owner',
  email: 'demo@multistore.test',
  password: 'Demo12345',
} as const;

/** A shopper account in Northwind Outfitters, owning that store's orders placed under her email. */
export const DEMO_CUSTOMER = {
  store: 'northwind-outfitters',
  name: 'Sarah Johnson',
  email: 'sarah.johnson@example.com',
  password: 'Demo12345',
} as const;

interface SeedProduct {
  name: string;
  category: string;
  price: number;
  stock: number;
  sku: string;
  description: string;
  status?: ProductStatus;
}

interface SeedStore {
  name: string;
  slug: string;
  language: string;
  currency: string;
  status: StoreStatus;
  orderCount: number;
  products: SeedProduct[];
}

const STORES: SeedStore[] = [
  {
    name: 'Northwind Outfitters',
    slug: 'northwind-outfitters',
    language: 'en',
    currency: 'USD',
    status: 'ACTIVE',
    orderCount: 64,
    products: [
      {
        name: 'Trail Running Shoes',
        category: 'Footwear',
        price: 129.0,
        stock: 42,
        sku: 'NW-SHOE-001',
        description: 'Lightweight shoes with a grippy outsole for mixed terrain.',
      },
      {
        name: 'Waterproof Hiking Boots',
        category: 'Footwear',
        price: 189.5,
        stock: 3,
        sku: 'NW-SHOE-002',
        description: 'Leather boots with a breathable waterproof membrane.',
      },
      {
        name: 'Merino Base Layer',
        category: 'Apparel',
        price: 74.99,
        stock: 58,
        sku: 'NW-APP-001',
        description: 'Soft merino wool top that regulates temperature on long days.',
      },
      {
        name: 'Insulated Down Jacket',
        category: 'Apparel',
        price: 249.0,
        stock: 17,
        sku: 'NW-APP-002',
        description: 'Packable 800-fill down jacket for cold mornings.',
      },
      {
        name: 'Softshell Pants',
        category: 'Apparel',
        price: 98.0,
        stock: 0,
        sku: 'NW-APP-003',
        description: 'Stretch pants that shed light rain and wind.',
      },
      {
        name: 'Daypack 24L',
        category: 'Packs',
        price: 89.0,
        stock: 31,
        sku: 'NW-PACK-001',
        description: 'Ventilated back panel, hydration sleeve and hip belt pockets.',
      },
      {
        name: 'Expedition Pack 65L',
        category: 'Packs',
        price: 279.0,
        stock: 5,
        sku: 'NW-PACK-002',
        description: 'Adjustable torso length and a removable lid for multi-day trips.',
      },
      {
        name: 'Trekking Poles',
        category: 'Gear',
        price: 59.95,
        stock: 76,
        sku: 'NW-GEAR-001',
        description: 'Aluminum poles with quick-lock adjusters and cork grips.',
      },
      {
        name: 'Headlamp 400',
        category: 'Gear',
        price: 39.0,
        stock: 120,
        sku: 'NW-GEAR-002',
        description: 'Rechargeable 400-lumen headlamp with red night mode.',
      },
      {
        name: 'Insulated Water Bottle',
        category: 'Gear',
        price: 29.0,
        stock: 2,
        sku: 'NW-GEAR-003',
        description: 'Keeps drinks cold for 24 hours and hot for 12.',
      },
      {
        name: 'Camp Stove Kit',
        category: 'Gear',
        price: 119.0,
        stock: 14,
        sku: 'NW-GEAR-004',
        description: 'Compact canister stove with a nesting pot set.',
        status: 'DRAFT',
      },
      {
        name: 'Wool Hiking Socks',
        category: 'Apparel',
        price: 22.0,
        stock: 210,
        sku: 'NW-APP-004',
        description: 'Cushioned socks that stay dry and odor-free.',
      },
    ],
  },
  {
    // Algerian store: "Order now" with delivery per wilaya, prices in DZD.
    name: 'بازار الجزائر',
    slug: 'bazar-djazair',
    language: 'ar',
    currency: 'DZD',
    status: 'ACTIVE',
    orderCount: 0,
    products: [
      {
        name: 'قندورة قسنطينية',
        category: 'الملابس',
        price: 12500,
        stock: 8,
        sku: 'BZ-CLO-001',
        description: 'قندورة تقليدية مطرزة يدويا بخيوط ذهبية.',
      },
      {
        name: 'برنوس صوف',
        category: 'الملابس',
        price: 18000,
        stock: 3,
        sku: 'BZ-CLO-002',
        description: 'برنوس من الصوف الطبيعي، دافئ وخفيف.',
      },
      {
        name: 'زيت زيتون القبائل، لتر واحد',
        category: 'المواد الغذائية',
        price: 1400,
        stock: 40,
        sku: 'BZ-FOO-001',
        description: 'زيت زيتون بكر ممتاز من منطقة القبائل.',
      },
      {
        name: 'تمر دقلة نور، كيلوغرام',
        category: 'المواد الغذائية',
        price: 900,
        stock: 60,
        sku: 'BZ-FOO-002',
        description: 'تمر دقلة نور من بسكرة، حبات كبيرة وطرية.',
      },
      {
        name: 'طاجين فخاري',
        category: 'المنزل',
        price: 3200,
        stock: 12,
        sku: 'BZ-HOM-001',
        description: 'طاجين من الفخار مصنوع يدويا، مناسب للطهي البطيء.',
      },
      {
        name: 'زربية غرداية',
        category: 'المنزل',
        price: 24000,
        stock: 0,
        sku: 'BZ-HOM-002',
        description: 'زربية صوف تقليدية بألوان طبيعية.',
      },
    ],
  },
  {
    name: 'متجر الواحة',
    slug: 'oasis-store',
    language: 'ar',
    currency: 'SAR',
    status: 'ACTIVE',
    orderCount: 48,
    products: [
      {
        name: 'عطر العود الفاخر',
        category: 'العطور',
        price: 349.0,
        stock: 25,
        sku: 'OA-PER-001',
        description: 'عطر شرقي غني بخلاصة العود والعنبر.',
      },
      {
        name: 'بخور المسك',
        category: 'العطور',
        price: 89.0,
        stock: 4,
        sku: 'OA-PER-002',
        description: 'بخور طبيعي برائحة المسك يدوم طويلا.',
      },
      {
        name: 'دلة قهوة نحاسية',
        category: 'المنزل',
        price: 215.0,
        stock: 12,
        sku: 'OA-HOME-001',
        description: 'دلة تقليدية مصنوعة يدويا من النحاس.',
      },
      {
        name: 'فناجين قهوة مزخرفة',
        category: 'المنزل',
        price: 120.0,
        stock: 40,
        sku: 'OA-HOME-002',
        description: 'طقم من ستة فناجين بنقوش ذهبية.',
      },
      {
        name: 'تمر سكري فاخر',
        category: 'الأغذية',
        price: 75.0,
        stock: 150,
        sku: 'OA-FOOD-001',
        description: 'تمر سكري منتقى بعناية في علبة هدايا.',
      },
      {
        name: 'عسل السدر',
        category: 'الأغذية',
        price: 260.0,
        stock: 1,
        sku: 'OA-FOOD-002',
        description: 'عسل سدر طبيعي من المناحل الجبلية.',
      },
      {
        name: 'سجادة صلاة',
        category: 'المنزل',
        price: 95.0,
        stock: 60,
        sku: 'OA-HOME-003',
        description: 'سجادة ناعمة ومريحة بتصميم أنيق.',
      },
      {
        name: 'وشاح حريري',
        category: 'الأزياء',
        price: 180.0,
        stock: 22,
        sku: 'OA-FASH-001',
        description: 'وشاح من الحرير الخالص بألوان هادئة.',
        status: 'DRAFT',
      },
    ],
  },
  {
    name: 'Maison Lumière',
    slug: 'maison-lumiere',
    language: 'fr',
    currency: 'EUR',
    status: 'ACTIVE',
    orderCount: 36,
    products: [
      {
        name: 'Lampe de table en laiton',
        category: 'Luminaires',
        price: 145.0,
        stock: 9,
        sku: 'ML-LUM-001',
        description: 'Lampe en laiton brossé avec abat-jour en lin.',
      },
      {
        name: 'Suspension en rotin',
        category: 'Luminaires',
        price: 112.0,
        stock: 15,
        sku: 'ML-LUM-002',
        description: 'Suspension tressée à la main pour une lumière douce.',
      },
      {
        name: 'Coussin en lin lavé',
        category: 'Textiles',
        price: 39.0,
        stock: 80,
        sku: 'ML-TEX-001',
        description: 'Housse en lin lavé, garnissage en plumes.',
      },
      {
        name: 'Plaid en laine',
        category: 'Textiles',
        price: 89.0,
        stock: 3,
        sku: 'ML-TEX-002',
        description: 'Plaid chaud et léger en laine mérinos.',
      },
      {
        name: 'Vase en céramique',
        category: 'Décoration',
        price: 54.0,
        stock: 27,
        sku: 'ML-DEC-001',
        description: 'Vase émaillé fait main, finition mate.',
      },
      {
        name: 'Bougie parfumée Figue',
        category: 'Décoration',
        price: 32.0,
        stock: 0,
        sku: 'ML-DEC-002',
        description: 'Bougie à la cire végétale, 50 heures de combustion.',
      },
      {
        name: 'Miroir rond doré',
        category: 'Décoration',
        price: 168.0,
        stock: 6,
        sku: 'ML-DEC-003',
        description: 'Miroir mural avec cadre en métal doré.',
      },
    ],
  },
  {
    name: 'Atelier Berlin',
    slug: 'atelier-berlin',
    language: 'de',
    currency: 'EUR',
    status: 'INACTIVE',
    orderCount: 0,
    products: [
      {
        name: 'Notizbuch aus Leder',
        category: 'Schreibwaren',
        price: 34.0,
        stock: 30,
        sku: 'AB-SCH-001',
        description: 'Handgebundenes Notizbuch mit Ledereinband.',
        status: 'DRAFT',
      },
      {
        name: 'Füllfederhalter',
        category: 'Schreibwaren',
        price: 79.0,
        stock: 12,
        sku: 'AB-SCH-002',
        description: 'Füllfederhalter mit Stahlfeder und Konverter.',
        status: 'DRAFT',
      },
    ],
  },
];

const CUSTOMERS = [
  {
    name: 'Sarah Johnson',
    email: 'sarah.johnson@example.com',
    city: 'Denver',
    country: 'United States',
  },
  {
    name: 'Omar Haddad',
    email: 'omar.haddad@example.com',
    city: 'Riyadh',
    country: 'Saudi Arabia',
  },
  { name: 'Camille Martin', email: 'camille.martin@example.com', city: 'Lyon', country: 'France' },
  { name: 'Lukas Weber', email: 'lukas.weber@example.com', city: 'Hamburg', country: 'Germany' },
  { name: 'Maria Garcia', email: 'maria.garcia@example.com', city: 'Madrid', country: 'Spain' },
  { name: 'Noa Levi', email: 'noa.levi@example.com', city: 'Haifa', country: 'Israel' },
  {
    name: 'James Smith',
    email: 'james.smith@example.com',
    city: 'Seattle',
    country: 'United States',
  },
  {
    name: 'Layla Nasser',
    email: 'layla.nasser@example.com',
    city: 'Dubai',
    country: 'United Arab Emirates',
  },
];

/** Small deterministic PRNG so every seed run produces the same data. */
function createRandom(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T,
  };
}

function pickOrderStatus(daysAgo: number, roll: number): OrderStatus {
  if (roll < 0.06) return 'CANCELLED';
  if (daysAgo <= 2) return roll < 0.6 ? 'PENDING' : 'PAID';
  if (daysAgo <= 7) return roll < 0.5 ? 'PAID' : 'SHIPPED';
  return 'DELIVERED';
}

const toCents = (amount: number) => Math.round(amount * 100);
const fromCents = (cents: number) => (cents / 100).toFixed(2);

async function seedStore(ownerId: string, def: SeedStore, random: ReturnType<typeof createRandom>) {
  // Same starting configuration as a store made with the store builder.
  const blueprint = createStoreBlueprint(def.name, def.language);
  const store = await prisma.store.create({
    data: {
      ownerId,
      name: def.name,
      slug: def.slug,
      subdomain: def.slug,
      language: def.language,
      currency: def.currency,
      status: def.status,
      theme: blueprint.theme,
      settings: blueprint.settings,
      shippingMethods: { create: blueprint.shippingMethods },
      // Spread creation dates so the store list has a visible order.
      createdAt: new Date(Date.now() - random.int(95, 180) * 86_400_000),
    },
  });

  const categoryNames = [...new Set(def.products.map((p) => p.category))];
  const categoryIds = new Map<string, string>();
  for (const [index, name] of categoryNames.entries()) {
    const category = await prisma.category.create({
      data: { storeId: store.id, name, slug: slugify(name, `category-${index + 1}`) },
    });
    categoryIds.set(name, category.id);
  }

  const products = [];
  for (const p of def.products) {
    products.push(
      await prisma.product.create({
        data: {
          storeId: store.id,
          categoryId: categoryIds.get(p.category) ?? null,
          name: p.name,
          slug: slugify(p.name, p.sku.toLowerCase()),
          description: p.description,
          price: p.price,
          stock: p.stock,
          sku: p.sku,
          status: p.status ?? 'ACTIVE',
        },
      }),
    );
  }

  const sellable = products.filter((p) => p.status === 'ACTIVE');
  if (def.orderCount === 0 || sellable.length === 0) return store;

  // Orders oldest first so order numbers increase with time.
  const orderDays = Array.from({ length: def.orderCount }, () => random.int(0, 89)).sort(
    (a, b) => b - a,
  );

  for (const [index, daysAgo] of orderDays.entries()) {
    const customer = random.pick(CUSTOMERS);
    const lineCount = random.int(1, Math.min(3, sellable.length));
    const chosen = new Set<(typeof sellable)[number]>();
    while (chosen.size < lineCount) chosen.add(random.pick(sellable));

    const items = [...chosen].map((product) => {
      const quantity = random.int(1, 3);
      const unitCents = toCents(Number(product.price));
      return {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        unitPrice: fromCents(unitCents),
        quantity,
        lineTotal: fromCents(unitCents * quantity),
        cents: unitCents * quantity,
      };
    });
    const subtotalCents = items.reduce((sum, item) => sum + item.cents, 0);
    const createdAt = new Date(
      Date.now() -
        daysAgo * 86_400_000 -
        random.int(0, 23) * 3_600_000 -
        random.int(0, 59) * 60_000,
    );

    await prisma.order.create({
      data: {
        storeId: store.id,
        orderNumber: index + 1,
        currency: def.currency,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: null,
        shippingAddress: {
          line1: `${random.int(1, 250)} Market Street`,
          city: customer.city,
          postalCode: String(random.int(10000, 99999)),
          country: customer.country,
        },
        status: pickOrderStatus(daysAgo, random.next()),
        subtotal: fromCents(subtotalCents),
        total: fromCents(subtotalCents),
        createdAt,
        items: { create: items.map(({ cents: _cents, ...item }) => item) },
      },
    });
  }

  await prisma.store.update({
    where: { id: store.id },
    data: { orderCounter: def.orderCount },
  });

  return store;
}

async function main() {
  const random = createRandom(20261208);

  await prisma.user.deleteMany({ where: { email: DEMO_USER.email } });
  // Remove seed stores left behind under another owner so the slugs are free.
  await prisma.store.deleteMany({ where: { slug: { in: STORES.map((s) => s.slug) } } });

  const user = await prisma.user.create({
    data: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash: await hashPassword(DEMO_USER.password),
    },
  });

  for (const def of STORES) {
    const store = await seedStore(user.id, def, random);
    console.log(
      `Seeded store "${store.slug}" (${def.products.length} products, ${def.orderCount} orders)`,
    );
  }

  await seedDemoCustomer();

  console.log(`\nDemo login: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  console.log(
    `Demo shopper (${DEMO_CUSTOMER.store}): ${DEMO_CUSTOMER.email} / ${DEMO_CUSTOMER.password}`,
  );
}

async function seedDemoCustomer() {
  const store = await prisma.store.findUniqueOrThrow({ where: { slug: DEMO_CUSTOMER.store } });
  const customer = await prisma.customer.create({
    data: {
      storeId: store.id,
      name: DEMO_CUSTOMER.name,
      email: DEMO_CUSTOMER.email,
      phone: '+1 303 555 0142',
      passwordHash: await hashPassword(DEMO_CUSTOMER.password),
      addresses: {
        create: [
          {
            fullName: DEMO_CUSTOMER.name,
            phone: '+1 303 555 0142',
            line1: '1450 Larimer Street',
            line2: 'Apt 4B',
            city: 'Denver',
            region: 'CO',
            postalCode: '80202',
            country: 'United States',
            isDefault: true,
          },
          {
            fullName: DEMO_CUSTOMER.name,
            line1: '210 Pearl Street',
            city: 'Boulder',
            region: 'CO',
            postalCode: '80302',
            country: 'United States',
          },
        ],
      },
    },
  });
  const { count } = await prisma.order.updateMany({
    where: { storeId: store.id, customerEmail: DEMO_CUSTOMER.email },
    data: { customerId: customer.id },
  });
  console.log(`Seeded shopper "${DEMO_CUSTOMER.email}" with ${count} orders and 2 addresses`);
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
