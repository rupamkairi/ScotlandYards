import Database from "better-sqlite3";
import { drizzle as drizzleLocal } from "drizzle-orm/better-sqlite3";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema";

// Environment detection
const isDevelopment = __DEV__;

// Development database (external file)
export function getDevelopmentDatabase() {
  const db = new Database("./scotland_yard_dev.db");
  return drizzleLocal(db, { schema });
}

// Production database (internal phone storage)
export function getProductionDatabase() {
  const expoDb = openDatabaseSync("scotland_yard.db");
  return drizzle(expoDb, { schema });
}

// Main database export - switches based on environment
export const db = isDevelopment
  ? getDevelopmentDatabase()
  : getProductionDatabase();

// Utility functions
export const isDevDatabase = () => isDevelopment;

export async function resetDevelopmentDatabase() {
  if (!isDevelopment) {
    throw new Error("Reset database is only available in development mode");
  }

  const db = new Database("./scotland_yard_dev.db");
  db.exec("DELETE FROM games");
  db.exec("DELETE FROM players");
  db.exec("DELETE FROM moves");
  db.exec("DELETE FROM revelations");
  db.exec("DELETE FROM game_events");
  db.close();
}
