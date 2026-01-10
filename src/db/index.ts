import { drizzle } from "drizzle-orm/expo-sqlite";
import * as SQLite from "expo-sqlite";
import { initializeWithMigrations } from "./migrations";
import * as schema from "./schema";

// Open database
const expoDb = SQLite.openDatabaseSync("scotland_yard.db");

// Create Drizzle instance
export const db = drizzle(expoDb, { schema });

// Initialize database with migrations
export const initializeDatabase = async () => {
  try {
    await initializeWithMigrations();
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
