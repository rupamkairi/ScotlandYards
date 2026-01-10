import { relations } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Game status enum
export const gameStatusEnum = ["setup", "in_progress", "finished"] as const;
export const gameResultEnum = ["mrx_won", "detectives_won", "draw"] as const;
export const playerRoleEnum = ["detective", "mrx"] as const;
export const transportTypeEnum = [
  "taxi",
  "bus",
  "underground",
  "black",
  "double",
] as const;

// Games table
export const games = sqliteTable("games", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  status: text("status", { enum: gameStatusEnum }).notNull().default("setup"),
  currentRound: integer("current_round").notNull().default(1),
  currentTurn: integer("current_turn").notNull().default(0),
  result: text("result", { enum: gameResultEnum }),
  mrxPin: text("mrx_pin"), // 4-digit PIN for Mr X moves
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
  updatedAt: text("updated_at").notNull().default(new Date().toISOString()),
});

// Players table
export const players = sqliteTable("players", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role", { enum: playerRoleEnum }).notNull(),
  color: text("color").default(""),
  currentStation: integer("current_station"),
  isBobby: integer("is_bobby", { mode: "boolean" }).notNull().default(false),
  // Ticket counts
  taxiTickets: integer("taxi_tickets").notNull().default(0),
  busTickets: integer("bus_tickets").notNull().default(0),
  undergroundTickets: integer("underground_tickets").notNull().default(0),
  blackTickets: integer("black_tickets").notNull().default(0),
  doubleTickets: integer("double_tickets").notNull().default(0),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

// Moves table
export const moves = sqliteTable("moves", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  playerId: integer("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  round: integer("round").notNull(),
  turn: integer("turn").notNull(),
  fromStation: integer("from_station"),
  toStation: integer("to_station").notNull(),
  ticketType: text("ticket_type", { enum: transportTypeEnum }).notNull(),
  isRevealed: integer("is_revealed", { mode: "boolean" })
    .notNull()
    .default(false),
  isDoubleMove: integer("is_double_move", { mode: "boolean" })
    .notNull()
    .default(false),
  isRevelation: integer("is_revelation", { mode: "boolean" })
    .notNull()
    .default(false),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

// Revelations table (for tracking Mr X location reveals)
export const revelations = sqliteTable("revelations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  round: integer("round").notNull(),
  station: integer("station").notNull(),
  revelationType: text("revelation_type", {
    enum: ["forced", "voluntary"],
  }).notNull(),
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

// Game events audit table
export const gameEvents = sqliteTable("game_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  eventType: text("event_type", {
    enum: ["move", "revelation", "caught", "game_end", "error", "pin_attempt"],
  }).notNull(),
  details: text("details"), // JSON string for event details
  createdAt: text("created_at").notNull().default(new Date().toISOString()),
});

// Relations
export const gamesRelations = relations(games, ({ many }) => ({
  players: many(players),
  moves: many(moves),
  revelations: many(revelations),
  gameEvents: many(gameEvents),
}));

export const playersRelations = relations(players, ({ one, many }) => ({
  game: one(games, {
    fields: [players.gameId],
    references: [games.id],
  }),
  moves: many(moves),
}));

export const movesRelations = relations(moves, ({ one }) => ({
  game: one(games, {
    fields: [moves.gameId],
    references: [games.id],
  }),
  player: one(players, {
    fields: [moves.playerId],
    references: [players.id],
  }),
}));

export const revelationsRelations = relations(revelations, ({ one }) => ({
  game: one(games, {
    fields: [revelations.gameId],
    references: [games.id],
  }),
}));

export const gameEventsRelations = relations(gameEvents, ({ one }) => ({
  game: one(games, {
    fields: [gameEvents.gameId],
    references: [games.id],
  }),
}));

// Types for TypeScript
export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Player = typeof players.$inferSelect;
export type NewPlayer = typeof players.$inferInsert;
export type Move = typeof moves.$inferSelect;
export type NewMove = typeof moves.$inferInsert;
export type Revelation = typeof revelations.$inferSelect;
export type NewRevelation = typeof revelations.$inferInsert;
export type GameEvent = typeof gameEvents.$inferSelect;
export type NewGameEvent = typeof gameEvents.$inferInsert;
