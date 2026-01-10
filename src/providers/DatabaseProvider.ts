import * as SQLite from "expo-sqlite";
import {
  GameResult,
  GameStatus,
  PlayerRole,
  TransportType,
} from "../services/database";

let db: SQLite.SQLiteDatabase | null = null;

export const initializeDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;

  // Open or create the database
  db = await SQLite.openDatabaseAsync("scotland_yard.db");

  // Enable foreign key support
  await db.execAsync("PRAGMA foreign_keys = ON;");

  // Create tables if they don't exist
  await createTables(db);

  return db;
};

const createTables = async (db: SQLite.SQLiteDatabase): Promise<void> => {
  // Create games table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('setup', 'in_progress', 'finished')),
      currentRound INTEGER NOT NULL DEFAULT 1,
      currentTurn INTEGER NOT NULL DEFAULT 0,
      result TEXT CHECK(result IN ('mrx_won', 'detectives_won', 'draw')),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  // Create players table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gameId INTEGER NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('mrx', 'detective')),
      color TEXT DEFAULT '',
      currentStation INTEGER,
      isBobby BOOLEAN NOT NULL DEFAULT 0,
      taxiTickets INTEGER NOT NULL DEFAULT 0,
      busTickets INTEGER NOT NULL DEFAULT 0,
      undergroundTickets INTEGER NOT NULL DEFAULT 0,
      blackTickets INTEGER NOT NULL DEFAULT 0,
      doubleTickets INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (gameId) REFERENCES games(id) ON DELETE CASCADE
    )
  `);

  // Create moves table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS moves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gameId INTEGER NOT NULL,
      playerId INTEGER NOT NULL,
      round INTEGER NOT NULL,
      turn INTEGER NOT NULL,
      fromStation INTEGER,
      toStation INTEGER NOT NULL,
      ticketType TEXT NOT NULL CHECK(ticketType IN ('taxi', 'bus', 'underground', 'black', 'double')),
      isRevealed BOOLEAN NOT NULL DEFAULT 0,
      isDoubleMove BOOLEAN NOT NULL DEFAULT 0,
      isRevelation BOOLEAN NOT NULL DEFAULT 0,
      notes TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (gameId) REFERENCES games(id) ON DELETE CASCADE,
      FOREIGN KEY (playerId) REFERENCES players(id) ON DELETE CASCADE
    )
  `);

  // Create indexes for better query performance
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_moves_game_round ON moves(gameId, round)"
  );
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_players_game ON players(gameId)"
  );
};

export const getDatabase = (): SQLite.SQLiteDatabase => {
  if (!db) {
    throw new Error(
      "Database not initialized. Call initializeDatabase() first."
    );
  }
  return db;
};

export const closeDatabase = async (): Promise<void> => {
  if (db) {
    await db.closeAsync();
    db = null;
  }
};

export const resetDatabase = async (): Promise<void> => {
  const db = getDatabase();

  // Drop tables in reverse order of dependency
  await db.execAsync("DROP TABLE IF EXISTS moves");
  await db.execAsync("DROP TABLE IF EXISTS players");
  await db.execAsync("DROP TABLE IF EXISTS games");

  // Recreate tables
  await createTables(db);
};

export type { Game, Move, Player, TicketCount } from "../services/database";

export type { GameResult, GameStatus, TransportType as MoveType, PlayerRole };

export default {
  initializeDatabase,
  getDatabase,
  closeDatabase,
  resetDatabase,
};
