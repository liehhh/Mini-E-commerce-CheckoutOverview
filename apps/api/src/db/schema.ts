import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const orderStatus = pgEnum('order_status', ['placed', 'cancelled']);

export const products = pgTable(
  'products',
  {
    // Set by the seed script: there is no screen for creating products.
    id: integer('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    imageUrl: text('image_url').notNull(),
    priceCents: integer('price_cents').notNull(),
    stock: integer('stock').notNull(),
  },
  (table) => [
    check('products_price_not_negative', sql`${table.priceCents} >= 0`),
    check('products_stock_not_negative', sql`${table.stock} >= 0`),
  ],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    status: orderStatus('status').notNull().default('placed'),
    subtotalCents: integer('subtotal_cents').notNull(),
    shippingCents: integer('shipping_cents').notNull(),
    totalCents: integer('total_cents').notNull(),
    // Retrying a checkout sends the same key, so it can never insert a second order.
    idempotencyKey: text('idempotency_key').notNull().unique(),
    // Detects the same key being reused for a different request.
    requestHash: text('request_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('orders_subtotal_not_negative', sql`${table.subtotalCents} >= 0`),
    check('orders_shipping_not_negative', sql`${table.shippingCents} >= 0`),
    check(
      'orders_total_matches',
      sql`${table.totalCents} = ${table.subtotalCents} + ${table.shippingCents}`,
    ),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id),
    // Name and price are copied, so later product changes never alter past orders.
    productName: text('product_name').notNull(),
    unitPriceCents: integer('unit_price_cents').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalCents: integer('line_total_cents').notNull(),
  },
  (table) => [
    unique('order_items_order_product_unique').on(
      table.orderId,
      table.productId,
    ),
    check(
      'order_items_unit_price_not_negative',
      sql`${table.unitPriceCents} >= 0`,
    ),
    check('order_items_quantity_positive', sql`${table.quantity} > 0`),
    check(
      'order_items_line_total_matches',
      sql`${table.lineTotalCents} = ${table.unitPriceCents} * ${table.quantity}`,
    ),
  ],
);
