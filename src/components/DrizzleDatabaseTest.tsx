import { desc, eq } from "drizzle-orm";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  db,
  games,
  initializeDatabase,
  moves,
  players,
  resetDatabase,
  type Game,
} from "../db";

const DrizzleDatabaseTest: React.FC = () => {
  const [isReady, setIsReady] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentGame, setCurrentGame] = useState<Game | null>(null);

  useEffect(() => {
    setupDatabase();
  }, []);

  const setupDatabase = async () => {
    try {
      addResult("🔌 Initializing Drizzle database...");
      await initializeDatabase();
      setIsReady(true);
      addResult("✅ Drizzle database initialized successfully!");
    } catch (error) {
      addResult(
        `❌ Database initialization failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const addResult = (message: string) => {
    setTestResults((prev) => [
      ...prev,
      `${new Date().toLocaleTimeString()}: ${message}`,
    ]);
  };

  const runDrizzleTests = async () => {
    if (!isReady) {
      addResult("❌ Database not ready");
      return;
    }

    setIsLoading(true);
    addResult("🚀 Starting Drizzle ORM tests...");

    try {
      // Test 1: Create a game using Drizzle
      addResult("📝 Creating game with Drizzle...");
      const [newGame] = await db
        .insert(games)
        .values({
          name: "Drizzle Test Game",
          status: "setup",
          mrxPin: "1234",
          notes: "Testing Drizzle ORM integration",
        })
        .returning();

      setCurrentGame(newGame);
      addResult(`✅ Game created: ${newGame.name} (ID: ${newGame.id})`);

      // Test 2: Add players using Drizzle
      addResult("👤 Adding players with Drizzle...");

      // Add Mr X
      const [mrx] = await db
        .insert(players)
        .values({
          gameId: newGame.id,
          name: "Drizzle Mr X",
          role: "mrx",
          color: "#FF0000",
          currentStation: 13, // Scotland Yard
          taxiTickets: 4,
          busTickets: 3,
          undergroundTickets: 3,
          blackTickets: 5,
          doubleTickets: 2,
        })
        .returning();

      addResult(`✅ Mr X added: ${mrx.name} (ID: ${mrx.id})`);

      // Add Detectives
      const detectives = [
        { name: "Red Detective", color: "#FF0000", station: 45 },
        { name: "Blue Detective", color: "#0000FF", station: 89 },
        { name: "Green Detective", color: "#00FF00", station: 126 },
      ];

      for (const detective of detectives) {
        const [newDetective] = await db
          .insert(players)
          .values({
            gameId: newGame.id,
            name: detective.name,
            role: "detective",
            color: detective.color,
            currentStation: detective.station,
            taxiTickets: 11,
            busTickets: 8,
            undergroundTickets: 4,
            blackTickets: 0,
            doubleTickets: 0,
          })
          .returning();

        addResult(
          `✅ Detective added: ${newDetective.name} at station ${detective.station}`
        );
      }

      // Test 3: Query players using Drizzle relations
      addResult("🔍 Querying players with Drizzle...");
      const allPlayers = await db
        .select()
        .from(players)
        .where(eq(players.gameId, newGame.id));
      addResult(`✅ Found ${allPlayers.length} players:`);
      allPlayers.forEach((player) => {
        addResult(
          `   - ${player.name} (${player.role}) at station ${player.currentStation}`
        );
      });

      // Test 4: Record moves using Drizzle
      addResult("🎯 Recording moves with Drizzle...");

      // Mr X first move
      const [mrxMove] = await db
        .insert(moves)
        .values({
          gameId: newGame.id,
          playerId: mrx.id,
          round: 1,
          turn: 0,
          fromStation: 13,
          toStation: 26,
          ticketType: "taxi",
          isRevealed: false,
          isDoubleMove: false,
          isRevelation: false,
          notes: "Mr X first move - hidden",
        })
        .returning();

      addResult(`✅ Mr X move recorded: taxi from 13 to 26`);

      // Detective moves
      const [detectiveMove] = await db
        .insert(moves)
        .values({
          gameId: newGame.id,
          playerId: allPlayers[1].id, // First detective
          round: 1,
          turn: 1,
          fromStation: 45,
          toStation: 46,
          ticketType: "bus",
          isRevealed: true,
          isDoubleMove: false,
          isRevelation: false,
          notes: "Detective move - visible",
        })
        .returning();

      addResult(`✅ Detective move recorded: bus from 45 to 46`);

      // Test 5: Query moves with joins
      addResult("📜 Querying moves with player info...");
      const gameMoves = await db
        .select({
          move: moves,
          player: players,
        })
        .from(moves)
        .leftJoin(players, eq(moves.playerId, players.id))
        .where(eq(moves.gameId, newGame.id))
        .orderBy(desc(moves.round), desc(moves.turn));

      addResult(`✅ Found ${gameMoves.length} moves:`);
      gameMoves.forEach(({ move, player }) => {
        addResult(
          `   - ${player?.name}: ${move.ticketType} from ${move.fromStation} to ${move.toStation}`
        );
      });

      // Test 6: Update game status
      addResult("🔄 Updating game status...");
      await db
        .update(games)
        .set({
          status: "in_progress",
          currentRound: 1,
          currentTurn: 2,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(games.id, newGame.id));

      addResult("✅ Game status updated to in_progress");

      // Test 7: Verify update
      addResult("🔍 Verifying game update...");
      const [updatedGame] = await db
        .select()
        .from(games)
        .where(eq(games.id, newGame.id));
      if (updatedGame) {
        setCurrentGame(updatedGame);
        addResult(
          `✅ Game status: ${updatedGame.status}, Round: ${updatedGame.currentRound}, Turn: ${updatedGame.currentTurn}`
        );
      }

      addResult("🎉 All Drizzle ORM tests completed successfully!");
    } catch (error) {
      addResult(
        `❌ Test failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearDatabase = async () => {
    try {
      addResult("🗑️ Resetting database...");
      await resetDatabase();
      setCurrentGame(null);
      addResult("✅ Database reset successfully");
    } catch (error) {
      addResult(
        `❌ Reset failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🗄️ Drizzle ORM Test</Text>

      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>
          Database Status: {isReady ? "✅ Ready" : "❌ Not Ready"}
        </Text>
        {currentGame && (
          <Text style={styles.statusText}>
            Current Game: {currentGame.name} (ID: {currentGame.id})
          </Text>
        )}
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.testButton,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={runDrizzleTests}
          disabled={isLoading || !isReady}
        >
          <Text style={styles.buttonText}>
            {isLoading ? "🔄 Running Tests..." : "🚀 Run Drizzle Tests"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.resetButton]}
          onPress={clearDatabase}
          disabled={!isReady}
        >
          <Text style={styles.buttonText}>🗑️ Reset Database</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={clearResults}
        >
          <Text style={styles.buttonText}>📋 Clear Log</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {testResults.map((result, index) => (
          <Text key={index} style={styles.resultText}>
            {result}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#333",
  },
  statusContainer: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  statusText: {
    fontSize: 16,
    color: "#333",
    marginBottom: 5,
  },
  buttonContainer: {
    flexDirection: "column",
    gap: 10,
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  testButton: {
    backgroundColor: "#007AFF",
  },
  resetButton: {
    backgroundColor: "#FF9500",
  },
  clearButton: {
    backgroundColor: "#34C759",
  },
  buttonDisabled: {
    backgroundColor: "#ccc",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  resultText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 5,
    fontFamily: "monospace",
  },
});

export default DrizzleDatabaseTest;
