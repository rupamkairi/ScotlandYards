import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useDatabase } from "../contexts/DatabaseContext";

const DatabaseTest: React.FC = () => {
  const { db, isReady, error } = useDatabase();
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addResult = (message: string) => {
    setTestResults((prev) => [
      ...prev,
      `${new Date().toLocaleTimeString()}: ${message}`,
    ]);
  };

  const runDatabaseTests = async () => {
    if (!db) {
      addResult("❌ Database not available");
      return;
    }

    setIsLoading(true);
    addResult("🚀 Starting database tests...");

    try {
      // Test 1: Create a game
      addResult("📝 Creating test game...");
      const gameId = await db.createGame("Test Game - Hello Database");
      addResult(`✅ Game created with ID: ${gameId}`);

      // Test 2: Get the game
      addResult("🔍 Retrieving game...");
      const game = await db.getGame(gameId);
      if (game) {
        addResult(`✅ Game found: ${game.name} (Status: ${game.status})`);
      } else {
        addResult("❌ Game not found");
      }

      // Test 3: Add a player (Mr X)
      addResult("👤 Adding Mr X player...");
      const mrxId = await db.addPlayer(gameId, "Test Mr X", "mrx", "#FF0000");
      addResult(`✅ Mr X added with ID: ${mrxId}`);

      // Test 4: Add a detective
      addResult("🕵️ Adding detective player...");
      const detectiveId = await db.addPlayer(
        gameId,
        "Test Detective",
        "detective",
        "#0000FF"
      );
      addResult(`✅ Detective added with ID: ${detectiveId}`);

      // Test 5: Get all players
      addResult("👥 Retrieving all players...");
      const players = await db.getPlayers(gameId);
      addResult(`✅ Found ${players.length} players:`);
      players.forEach((player) => {
        addResult(`   - ${player.name} (${player.role})`);
      });

      // Test 6: Record a move
      addResult("🎯 Recording test move...");
      const moveId = await db.recordMove({
        gameId,
        playerId: mrxId,
        round: 1,
        turn: 0,
        fromStation: 1,
        toStation: 5,
        ticketType: "taxi",
        isRevealed: false,
        isDoubleMove: false,
        isRevelation: false,
        notes: "Test move - Hello Database!",
      });
      addResult(`✅ Move recorded with ID: ${moveId}`);

      // Test 7: Get all moves
      addResult("📜 Retrieving all moves...");
      const moves = await db.getMoves(gameId);
      addResult(`✅ Found ${moves.length} moves:`);
      moves.forEach((move) => {
        addResult(
          `   - Round ${move.round}, Turn ${move.turn}: ${move.ticketType} from ${move.fromStation} to ${move.toStation}`
        );
      });

      // Test 8: Update game status
      addResult("🔄 Updating game status...");
      await db.updateGameStatus(gameId, "in_progress");
      addResult("✅ Game status updated to in_progress");

      // Test 9: Verify game update
      addResult("🔍 Verifying game update...");
      const updatedGame = await db.getGame(gameId);
      if (updatedGame) {
        addResult(`✅ Game status is now: ${updatedGame.status}`);
      }

      addResult("🎉 All database tests completed successfully!");
    } catch (err) {
      addResult(
        `❌ Test failed: ${
          err instanceof Error ? err.message : "Unknown error"
        }`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Database Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Initializing database...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🗄️ Database Test - Hello World</Text>

      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>
          Database Status: {db ? "✅ Connected" : "❌ Disconnected"}
        </Text>
        <Text style={styles.statusText}>
          Service Ready: {isReady ? "✅ Ready" : "❌ Not Ready"}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.testButton,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={runDatabaseTests}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? "🔄 Running Tests..." : "🚀 Run Database Tests"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={clearResults}
        >
          <Text style={styles.buttonText}>🗑️ Clear Results</Text>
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
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  testButton: {
    backgroundColor: "#007AFF",
  },
  clearButton: {
    backgroundColor: "#FF3B30",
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
  errorText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FF3B30",
    textAlign: "center",
    marginBottom: 10,
  },
  errorMessage: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  loadingText: {
    fontSize: 18,
    color: "#007AFF",
    textAlign: "center",
  },
});

export default DatabaseTest;
