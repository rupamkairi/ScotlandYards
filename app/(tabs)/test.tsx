import { useDatabase } from "@/src/providers/DatabaseProvider";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DatabaseTestScreen() {
  const { database, isInitialized, error } = useDatabase();
  const [testResult, setTestResult] = useState<string>("");

  useEffect(() => {
    if (isInitialized && !error) {
      testDatabase();
    }
  }, [isInitialized, error]);

  const testDatabase = async () => {
    try {
      setTestResult("Testing database...");

      // Test creating a game
      const gameId = await database.createGame("Test Game");
      setTestResult(`Created game with ID: ${gameId}`);

      // Test getting all games
      const games = await database.getAllGames();
      setTestResult((prev) => `${prev}\nFound ${games.length} games`);

      // Test getting the specific game
      const game = await database.getGame(gameId);
      setTestResult((prev) => `${prev}\nRetrieved game: ${game?.name}`);
    } catch (err) {
      setTestResult(
        `Error: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Database Test</Text>

        <Text style={styles.status}>
          Initialized: {isInitialized ? "✅" : "❌"}
        </Text>

        {error && <Text style={styles.error}>Error: {error}</Text>}

        <Text style={styles.result}>{testResult}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  status: {
    fontSize: 16,
    marginBottom: 10,
  },
  error: {
    fontSize: 14,
    color: "#FF3B30",
    marginBottom: 10,
  },
  result: {
    fontSize: 14,
    fontFamily: "monospace",
    backgroundColor: "#f0f0f0",
    padding: 10,
    borderRadius: 5,
  },
});
