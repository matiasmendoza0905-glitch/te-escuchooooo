import { pgTable, serial, text, timestamp, jsonb, integer } from "drizzle-orm/pg-core";

export const users = pgTable("te_users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const settingsRows = pgTable("te_settings", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull().unique(),
  data: jsonb("data").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const homeRooms = pgTable("te_home_rooms", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  name: text("name").notNull(),
  roomType: text("room_type").notNull().default("Habitación"),
  landmarks: text("landmarks").default(""),
  furniture: text("furniture").default(""),
  isEntry: integer("is_entry").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const homeConnections = pgTable("te_home_connections", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  fromRoom: text("from_room").notNull(),
  toRoom: text("to_room").notNull(),
  description: text("description").default(""),
});

export const historyItems = pgTable("te_history", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const destinations = pgTable("te_destinations", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  name: text("name").notNull(),
  detail: text("detail").default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const emergencyContacts = pgTable("te_emergency_contacts", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  relation: text("relation").default(""),
});

export const chatMessages = pgTable("te_chat_messages", {
  id: serial("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
