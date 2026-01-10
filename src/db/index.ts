import { drizzle } from "drizzle-orm/expo-sqlite";
import * as SQLite from "expo-sqlite";
import { initializeWithMigrations } from "./migrations";
import * as schema from "./schema";
import { createWebDatabase } from "./web-db";

// Check if we're running on web platform
const isWeb =
  typeof window !== "undefined" && !("ReactNativeWebView" in window);

// Open database - use web database for web platform
let expoDb: any;
export let db: any;

if (isWeb) {
  // Use web database implementation
  console.log("Using Web Database implementation");
  const webDb = createWebDatabase("scotland_yard_web.db");
  // Create a mock drizzle instance for web
  db = {
    select: () => ({ from: () => ({ where: () => ({ limit: () => [] }) }) }),
    insert: () => ({ values: () => ({ returning: () => [] }) }),
    update: () => ({ set: () => ({ where: () => ({ returning: () => [] }) }) }),
    delete: () => ({ where: () => ({ returning: () => [] }) }),
    transaction: webDb.transaction.bind(webDb),
  };
} else {
  // Use native SQLite for mobile platforms
  console.log("Using Native SQLite implementation");
  expoDb = SQLite.openDatabaseSync("scotland_yard.db");
  db = drizzle(expoDb, { schema });
}

// Initialize database with migrations
export const initializeDatabase = async () => {
  try {
    if (!isWeb) {
      await initializeWithMigrations();
    }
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
    if (!isWeb && expoDb) {
      // Drop all tables
      await expoDb.execAsync(`DROP TABLE IF EXISTS game_events`);
      await expoDb.execAsync(`DROP TABLE IF EXISTS revelations`);
      await expoDb.execAsync(`DROP TABLE IF EXISTS moves`);
      await expoDb.execAsync(`DROP TABLE IF EXISTS players`);
      await expoDb.execAsync(`DROP TABLE IF EXISTS games`);

      // Re-initialize
      await initializeDatabase();
    }
    console.log("✅ Database reset successfully");
  } catch (error) {
    console.error("❌ Database reset failed:", error);
    throw error;
  }
};

// Export schema for convenience
export * from "./schema";
