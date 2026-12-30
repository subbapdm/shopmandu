import { sql } from "drizzle-orm";
import { boolean, char, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["admin", "customer"]);

export const users = pgTable("users", {
   id: uuid("id").primaryKey().defaultRandom(),
   email: text("email").notNull().unique(),
   password: text("password").notNull(),
   avatar: text("avatar"),
   role: userRole("role").notNull().default("customer"),
   createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect; // row to read from the table
export type NewUser = typeof users.$inferInsert; // data passed to insert


export const productStatus = pgEnum("product_status", ["draft", "active", "archived"]);

export const products = pgTable("products", {
   id: uuid("id").primaryKey().defaultRandom(),
   title: text("title").notNull(),
   slug: text("slug").notNull().unique(),
   description: text("description"),
   status: productStatus("status").notNull().default("draft"),
   createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
   updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
});

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

export const productVariants = pgTable("product_variants", {
   id: uuid("id").primaryKey().defaultRandom(),
   productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
   sku: text("sku").notNull().unique(),
   attributes: jsonb("attributes").$type<Record<string, string>>().notNull().default({}),
   priceAmount: integer("price_amount").notNull(),
   currency: char("currency", { length: 3 }).notNull(),
   stockQuantity: integer("stock_quantity").notNull().default(0),
   isActive: boolean("is_active").notNull().default(true),
   createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
   updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
   },
   (table) => [
      index("product_variants_product_id_idx").on(table.productId),
      check("product_variants_price_amount_check", sql`${table.priceAmount} >= 0`),
      check("product_variants_stock_quantity_check", sql`${table.stockQuantity} >= 0`),
      check("product_variants_currency_check", sql`${table.currency} ~ '^[A-Z]{3}$'`)
   ]
);

export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;

export const productImages = pgTable("product_images", {
      id: uuid("id").primaryKey().defaultRandom(),
      productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
      url: text("url").notNull(),
      altText: text("alt_text"),
      position: integer("position").notNull().default(0),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
   },
   (table) => [
      index("product_images_product_id_idx").on(table.productId)
   ]
);

export type ProductImage = typeof productImages.$inferSelect;
export type NewProductImage = typeof productImages.$inferInsert;

export const sessions = pgTable("sessions", {
      id: uuid("id").primaryKey().defaultRandom(),
      userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
      tokenHash: text("token_hash").notNull().unique(),
      expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
      createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
   },
   (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;