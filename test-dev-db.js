const Database = require("better-sqlite3");
const { drizzle } = require("drizzle-orm/better-sqlite3");
const { games } = require("./src/db/schema.ts");

// Test development database directly
function testDevDatabase() {
  console.log("Testing development database...");

  try {
    const db = new Database("./scotland_yard_dev.db");
    const drizzleDb = drizzle(db);

    // Test inserting a game
    const result = drizzleDb
      .insert(games)
      .values({
        name: "Test Game from Node",
        status: "setup",
      })
      .returning();

    console.log("Database test successful!");
    console.log("Development database file exists and is accessible");

    db.close();
  } catch (error) {
    console.error("Database test failed:", error);
  }
}

testDevDatabase();
