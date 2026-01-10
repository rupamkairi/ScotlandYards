import GameManagement from "@/src/components/GameManagement";
import { useDatabase } from "@/src/providers/DatabaseProvider";
import { Game } from "@/src/services/database";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function GamesScreen() {
  const { isInitialized, error } = useDatabase();

  const handleGameSelect = (game: Game) => {
    if (game.status === "in_progress") {
      router.push("/(tabs)/play");
    } else if (game.status === "setup") {
      router.push("/game-setup");
    } else {
      // For finished games, could navigate to review screen
      router.push("/(tabs)/games");
    }
  };

  const handleGameResume = (game: Game) => {
    router.push("/(tabs)/play");
  };

  const handleGameReview = (game: Game) => {
    // Could navigate to a review screen in the future
    console.log("Review game:", game.name);
  };

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Database Error</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading games...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <GameManagement
          onGameSelect={handleGameSelect}
          onGameResume={handleGameResume}
          onGameReview={handleGameReview}
        />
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
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FF3B30",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
});
