import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const phoneWallets = pgTable("phone_wallets", {
  phone: varchar("phone", { length: 15 }).primaryKey(),
  balanceInr: integer("balance_inr").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  cardId: varchar("card_id", { length: 16 }).notNull().unique(),
  phone: varchar("phone", { length: 15 }).notNull(),
  pinHash: text("pin_hash").notNull(),
  name: text("name").notNull(),
  fatherName: text("father_name").notNull(),
  villageName: text("village_name").notNull(),
  preferredLanguage: varchar("preferred_language", { length: 20 })
    .notNull()
    .default("hindi"),
  role: varchar("role", { length: 16 }).notNull().default("reader"),
  registrationUtr: varchar("registration_utr", { length: 64 }),
  registrationStatus: varchar("registration_status", { length: 20 })
    .notNull()
    .default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  author: text("author").notNull(),
  description: text("description").notNull().default(""),
  language: varchar("language", { length: 20 }).notNull(),
  audience: varchar("audience", { length: 24 }).notNull(),
  genre: varchar("genre", { length: 32 }).notNull().default("religion"),
  isFree: boolean("is_free").notNull().default(true),
  borrowPriceInr: integer("borrow_price_inr").notNull().default(0),
  borrowDays: integer("borrow_days").notNull().default(7),
  sourceType: varchar("source_type", { length: 20 }).notNull().default("text"),
  contentText: text("content_text"),
  externalUrl: text("external_url"),
  coverEmoji: varchar("cover_emoji", { length: 16 }).notNull().default("📖"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const borrows = pgTable("borrows", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  paidInr: integer("paid_inr").notNull(),
  borrowedAt: timestamp("borrowed_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const upiRequests = pgTable("upi_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  phone: varchar("phone", { length: 15 }).notNull(),
  amountInr: integer("amount_inr").notNull(),
  utrReference: varchar("utr_reference", { length: 64 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
});

export const readingLogs = pgTable("reading_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  action: varchar("action", { length: 24 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const readerGroups = pgTable("reader_groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  language: varchar("language", { length: 20 }).notNull().default("hindi"),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const groupMessages = pgTable("group_messages", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id")
    .notNull()
    .references(() => readerGroups.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  messageText: text("message_text").notNull(),
  reactions: jsonb("reactions")
    .$type<Record<string, number>>()
    .notNull()
    .default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Book = typeof books.$inferSelect;
export type ReaderGroup = typeof readerGroups.$inferSelect;
