import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const listingsConfig = sqliteTable("listings_config", {
  listingId: text("listing_id").primaryKey(),
  listingTitle: text("listing_title").notNull().default(""),
  listingPrice: text("listing_price").notNull().default(""),
  listingCategory: text("listing_category").notNull().default(""),
  scenarioPrompt: text("scenario_prompt").notNull().default(""),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const dialogs = sqliteTable("dialogs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  listingId: text("listing_id").notNull(),
  chatId: text("chat_id").notNull().unique(),
  counterpartId: text("counterpart_id").notNull(),
  counterpartName: text("counterpart_name").notNull().default("Покупатель"),
  lastMessageAt: integer("last_message_at", { mode: "timestamp" }),
  lastMessageText: text("last_message_text").notNull().default(""),
  unreadCount: integer("unread_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  dialogId: integer("dialog_id").notNull(),
  avitoMessageId: text("avito_message_id").notNull().unique(),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const pollState = sqliteTable("poll_state", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lastPolledAt: integer("last_polled_at", { mode: "timestamp" }),
  status: text("status").notNull().default("idle"),
  lastError: text("last_error"),
});

// ── Subscriptions ──────────────────────────────────────────────────────────

export const subscriptions = sqliteTable("subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  // trial | active | expired | cancelled
  status: text("status", { enum: ["trial", "active", "expired", "cancelled"] }).notNull().default("trial"),
  trialEndsAt: integer("trial_ends_at", { mode: "timestamp" }),
  currentPeriodStart: integer("current_period_start", { mode: "timestamp" }),
  currentPeriodEnd: integer("current_period_end", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  cryptocloudInvoiceId: text("cryptocloud_invoice_id").notNull().unique(),
  cryptocloudUuid: text("cryptocloud_uuid").notNull(),
  // created | paid | partial | overpaid | cancelled
  status: text("status").notNull().default("created"),
  amountUsd: text("amount_usd").notNull().default("10"),
  paymentLink: text("payment_link").notNull(),
  currency: text("currency"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  paidAt: integer("paid_at", { mode: "timestamp" }),
});
