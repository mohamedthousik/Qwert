import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean } from 'drizzle-orm/pg-core';

// Users table with roles
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').notNull().default('customer'), // 'admin' | 'staff' | 'chef' | 'customer'
  createdAt: timestamp('created_at').defaultNow(),
});

// Tables / Seats in the Restaurant
export const tables = pgTable('tables', {
  id: serial('id').primaryKey(),
  number: integer('number').notNull().unique(),
  capacity: integer('capacity').notNull().default(4),
  status: text('status').notNull().default('available'), // 'available' | 'occupied' | 'billing' | 'needs_cleaning'
});

// Menu Items (Dishes, Drinks, etc.)
export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  price: integer('price').notNull(), // stored in cents (e.g., 1099 for $10.99)
  category: text('category').notNull(), // 'starters' | 'mains' | 'desserts' | 'drinks'
  image: text('image'), // image URL or placeholder
  inStock: boolean('in_stock').notNull().default(true),
});

// Orders
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  tableId: integer('table_id').references(() => tables.id),
  userId: integer('user_id').references(() => users.id),
  status: text('status').notNull().default('pending'), // 'pending' | 'preparing' | 'ready' | 'served' | 'paid'
  totalAmount: integer('total_amount').notNull(), // stored in cents
  createdAt: timestamp('created_at').defaultNow(),
});

// Order Items (Join table for orders and menu items)
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'cascade' }).notNull(),
  menuItemId: integer('menu_item_id').references(() => menuItems.id).notNull(),
  quantity: integer('quantity').notNull().default(1),
  notes: text('notes'),
});

// Relations definitions
export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
}));

export const tablesRelations = relations(tables, ({ many }) => ({
  orders: many(orders),
}));

export const menuItemsRelations = relations(menuItems, ({ many }) => ({
  orderItems: many(orderItems),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  table: one(tables, {
    fields: [orders.tableId],
    references: [tables.id],
  }),
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  menuItem: one(menuItems, {
    fields: [orderItems.menuItemId],
    references: [menuItems.id],
  }),
}));
