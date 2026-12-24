import { db, pool } from './client.ts';
import { products } from './schema.ts';

const catalogue: (typeof products.$inferInsert)[] = [
  {
    id: 1,
    name: 'Desk Lamp',
    description: 'Dimmable LED lamp with an adjustable arm.',
    imageUrl: '/products/desk-lamp.svg',
    priceCents: 3900,
    stock: 25,
  },
  {
    id: 2,
    name: 'Ceramic Mug',
    description: 'Stoneware mug that holds 350 ml. Dishwasher safe.',
    imageUrl: '/products/ceramic-mug.svg',
    priceCents: 1400,
    stock: 80,
  },
  {
    id: 3,
    name: 'Dotted Notebook',
    description: 'A5 hardcover notebook with 160 dotted pages.',
    imageUrl: '/products/dotted-notebook.svg',
    priceCents: 1600,
    stock: 60,
  },
  {
    id: 4,
    name: 'Mechanical Keyboard',
    description: 'Compact 75% keyboard with quiet tactile switches.',
    imageUrl: '/products/mechanical-keyboard.svg',
    priceCents: 8900,
    stock: 12,
  },
  {
    id: 5,
    name: 'Wireless Mouse',
    description: 'Ergonomic mouse with a USB-C rechargeable battery.',
    imageUrl: '/products/wireless-mouse.svg',
    priceCents: 4500,
    stock: 30,
  },
  {
    id: 6,
    name: 'Laptop Stand',
    description: 'Folding aluminium stand for laptops up to 16 inches.',
    imageUrl: '/products/laptop-stand.svg',
    priceCents: 5000,
    stock: 18,
  },
  {
    id: 7,
    name: 'Insulated Bottle',
    description: 'Steel 500 ml bottle that keeps drinks cold for 24 hours.',
    imageUrl: '/products/insulated-bottle.svg',
    priceCents: 2800,
    stock: 45,
  },
  {
    id: 8,
    name: 'Canvas Tote Bag',
    description: 'Heavy cotton tote with an inside pocket.',
    imageUrl: '/products/canvas-tote-bag.svg',
    priceCents: 2200,
    stock: 50,
  },
  {
    id: 9,
    name: 'Wool Desk Mat',
    description: 'Felted wool mat, 80 by 30 cm, with a non-slip base.',
    imageUrl: '/products/wool-desk-mat.svg',
    priceCents: 3400,
    stock: 20,
  },
  {
    id: 10,
    name: 'Gel Pen Set',
    description: 'Five quick-drying 0.5 mm gel pens in assorted colours.',
    imageUrl: '/products/gel-pen-set.svg',
    priceCents: 950,
    stock: 100,
  },
  {
    // One unit left.
    id: 11,
    name: 'Walnut Headphone Stand',
    description: 'Solid walnut stand with a weighted steel base.',
    imageUrl: '/products/walnut-headphone-stand.svg',
    priceCents: 6500,
    stock: 1,
  },
  {
    // Sold out.
    id: 12,
    name: 'Pour-Over Coffee Set',
    description: 'Glass carafe with a reusable stainless steel filter.',
    imageUrl: '/products/pour-over-coffee-set.svg',
    priceCents: 4200,
    stock: 0,
  },
];

export async function seedProducts() {
  // Skip existing products so seeding again never resets stock that orders reduced.
  const inserted = await db
    .insert(products)
    .values(catalogue)
    .onConflictDoNothing({ target: products.id })
    .returning({ id: products.id });

  console.log(
    `Added ${inserted.length} products, skipped ${catalogue.length - inserted.length}.`,
  );
}

if (import.meta.main) {
  try {
    await seedProducts();
  } finally {
    await pool.end();
  }
}
