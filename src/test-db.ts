import { db } from "./db/config";
import { games } from "./db/schema";

async function testDatabase() {
  console.log("Testing database connection...");
  console.log("Is development:", __DEV__);

  try {
    // Test inserting a game
    const result = await db
      .insert(games)
      .values({
        name: "Test Game",
        status: "setup",
      })
      .returning();

    console.log("Inserted game:", result);

    // Test querying
    const allGames = await db.select().from(games);
    console.log("All games:", allGames);

    console.log("Database test successful!");
  } catch (error) {
    console.error("Database test failed:", error);
  }
}

// Run the test
testDatabase();
