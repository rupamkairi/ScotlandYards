import { useDatabase } from "@/src/providers/DatabaseProvider";
import { Game } from "@/src/services/database";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DashboardScreen() {
  const { database, isInitialized, error } = useDatabase();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeGame, setActiveGame] = useState<Game | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!isInitialized || error) return;

    try {
      setLoading(true);
      const allGames = await database.getAllGames();
      setGames(allGames);

      // Find the most recent active game
      const inProgressGame = allGames.find(
        (game) => game.status === "in_progress"
      );
      setActiveGame(inProgressGame || null);
    } catch (err) {
      console.error("Error loading dashboard data:", err);
      Alert.alert("Error", "Failed to load game data");
    } finally {
      setLoading(false);
    }
  }, [isInitialized, error, database]);

  useEffect(() => {
    if (isInitialized) {
      loadDashboardData();
    }
  }, [isInitialized, loadDashboardData]);

  const handleCreateGame = () => {
    // Navigate to game setup screen
    router.push("/game-setup");
  };

  const handleGamePress = (game: Game) => {
    if (game.status === "in_progress") {
      // Navigate to the play screen
      router.push("/(tabs)/play");
    } else if (game.status === "setup") {
      // Navigate to game setup to continue setup
      router.push("/game-setup");
    } else {
      // For finished games, navigate to games list for now
      router.push("/(tabs)/games");
    }
  };

  const handleResumeGame = (game: Game) => {
    // Navigate to the play screen
    router.push("/(tabs)/play");
  };

  const handleViewGames = () => {
    // Navigate to games list
    router.push("/(tabs)/games");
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

  if (!isInitialized || loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Scotland Yard</Text>
          <Text style={styles.subtitle}>Detective Game Tracker</Text>
        </View>

        {/* Active Game Card */}
        {activeGame ? (
          <TouchableOpacity
            style={styles.activeGameCard}
            onPress={() => handleResumeGame(activeGame)}
          >
            <Text style={styles.cardTitle}>Active Game</Text>
            <Text style={styles.gameName}>{activeGame.name}</Text>
            <Text style={styles.gameStatus}>
              Round {activeGame.currentRound} •{" "}
              {activeGame.status === "in_progress"
                ? "In Progress"
                : activeGame.status}
            </Text>
            <View style={styles.playButton}>
              <Text style={styles.playButtonText}>Resume Game</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.createGameCard}
            onPress={handleCreateGame}
          >
            <Text style={styles.cardTitle}>Start New Game</Text>
            <Text style={styles.createGameText}>
              Create a new Scotland Yard game
            </Text>
            <View style={styles.createButton}>
              <Text style={styles.createButtonText}>Create Game</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{games.length}</Text>
            <Text style={styles.statLabel}>Total Games</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {games.filter((g) => g.status === "in_progress").length}
            </Text>
            <Text style={styles.statLabel}>Active Games</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {games.filter((g) => g.status === "finished").length}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleViewGames}
          >
            <Text style={styles.actionButtonText}>View All Games</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Games */}
        {games.length > 0 && (
          <View style={styles.recentGamesContainer}>
            <Text style={styles.sectionTitle}>Recent Games</Text>
            {games.slice(0, 3).map((game) => (
              <TouchableOpacity
                key={game.id}
                style={styles.recentGameItem}
                onPress={() => handleGamePress(game)}
              >
                <View style={styles.recentGameInfo}>
                  <Text style={styles.recentGameName}>{game.name}</Text>
                  <Text style={styles.recentGameStatus}>
                    {game.status === "in_progress"
                      ? "Round " + game.currentRound
                      : game.status}
                  </Text>
                </View>
                <Text style={styles.recentGameDate}>
                  {new Date(game.createdAt).toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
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
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  activeGameCard: {
    backgroundColor: "#007AFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  createGameCard: {
    backgroundColor: "#4CAF50",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
    marginBottom: 8,
  },
  gameName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginBottom: 4,
  },
  createGameText: {
    fontSize: 16,
    color: "white",
    marginBottom: 12,
  },
  gameStatus: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: 16,
  },
  playButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: "flex-start",
  },
  playButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  createButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: "flex-start",
  },
  createButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginHorizontal: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  actionsContainer: {
    marginBottom: 20,
  },
  actionButton: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#007AFF",
  },
  recentGamesContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  recentGameItem: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  recentGameInfo: {
    flex: 1,
  },
  recentGameName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  recentGameStatus: {
    fontSize: 14,
    color: "#666",
  },
  recentGameDate: {
    fontSize: 12,
    color: "#999",
  },
});
