import { drizzle } from "drizzle-orm/expo-sqlite";
import * as SQLite from "expo-sqlite";
import * as schema from "./schema";

// Open the database
const expoDb = SQLite.openDatabaseSync("scotland_yard.db");

// Create Drizzle instance
export const db = drizzle(expoDb, { schema });

// Initialize database schema
export const initializeDatabase = async () => {
  try {
    // Create tables manually for now (we'll add migrations later)
    await expoDb.execAsync(`
      CREATE TABLE IF NOT EXISTS games (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'setup',
        current_round INTEGER NOT NULL DEFAULT 1,
        current_turn INTEGER NOT NULL DEFAULT 0,
        result TEXT,
        mrx_pin TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);

    await expoDb.execAsync(`
      CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        color TEXT DEFAULT '',
        current_station INTEGER,
        is_bobby INTEGER NOT NULL DEFAULT 0,
        taxi_tickets INTEGER NOT NULL DEFAULT 0,
        bus_tickets INTEGER NOT NULL DEFAULT 0,
        underground_tickets INTEGER NOT NULL DEFAULT 0,
        black_tickets INTEGER NOT NULL DEFAULT 0,
        double_tickets INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
      )
    `);

    await expoDb.execAsync(`
      CREATE TABLE IF NOT EXISTS moves (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id INTEGER NOT NULL,
        player_id INTEGER NOT NULL,
        round INTEGER NOT NULL,
        turn INTEGER NOT NULL,
        from_station INTEGER,
        to_station INTEGER NOT NULL,
        ticket_type TEXT NOT NULL,
        is_revealed INTEGER NOT NULL DEFAULT 0,
        is_double_move INTEGER NOT NULL DEFAULT 0,
        is_revelation INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
      )
    `);

    await expoDb.execAsync(`
      CREATE TABLE IF NOT EXISTS revelations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id INTEGER NOT NULL,
        round INTEGER NOT NULL,
        station INTEGER NOT NULL,
        revelation_type TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
      )
    `);

    await expoDb.execAsync(`
      CREATE TABLE IF NOT EXISTS game_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id INTEGER NOT NULL,
        event_type TEXT NOT NULL,
        details TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
      )
    `);

    // Create indexes
    await expoDb.execAsync(
      "CREATE INDEX IF NOT EXISTS idx_players_game ON players (game_id)"
    );
    await expoDb.execAsync(
      "CREATE INDEX IF NOT EXISTS idx_moves_game ON moves (game_id)"
    );
    await expoDb.execAsync(
      "CREATE INDEX IF NOT EXISTS idx_moves_round ON moves (game_id, round)"
    );
    await expoDb.execAsync(
      "CREATE INDEX IF NOT EXISTS idx_revelations_game ON revelations (game_id)"
    );
    await expoDb.execAsync(
      "CREATE INDEX IF NOT EXISTS idx_game_events_game ON game_events (game_id)"
    );

    console.log("✅ Database initialized successfully");
    return true;
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    throw error;
  }
};

// Helper function to reset database (for testing)
export const resetDatabase = async () => {
  try {
    // Drop all tables
    await expoDb.execAsync(`DROP TABLE IF EXISTS game_events`);
    await expoDb.execAsync(`DROP TABLE IF EXISTS revelations`);
    await expoDb.execAsync(`DROP TABLE IF EXISTS moves`);
    await expoDb.execAsync(`DROP TABLE IF EXISTS players`);
    await expoDb.execAsync(`DROP TABLE IF EXISTS games`);

    // Re-initialize
    await initializeDatabase();
    console.log("✅ Database reset successfully");
  } catch (error) {
    console.error("❌ Database reset failed:", error);
    throw error;
  }
};

// Export schema for convenience
export * from "./schema";
