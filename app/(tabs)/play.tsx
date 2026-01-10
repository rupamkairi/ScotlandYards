import BoardVisualization from "@/src/components/BoardVisualization";
import { useDatabase } from "@/src/providers/DatabaseProvider";
import { Game, Move, Player } from "@/src/services/database";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ActiveGameScreen() {
  const { database, isInitialized, error } = useDatabase();
  const [currentGame, setCurrentGame] = useState<Game | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [moves, setMoves] = useState<Move[]>([]);
  const [selectedStation, setSelectedStation] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const loadActiveGame = useCallback(async () => {
    if (!isInitialized || error) return;

    try {
      setLoading(true);
      // Get the most recent in-progress game
      const games = await database.getAllGames();
      const activeGame = games.find(
        (game: Game) => game.status === "in_progress"
      );

      if (!activeGame) {
        Alert.alert("No Active Game", "Please start or resume a game first.");
        return;
      }

      setCurrentGame(activeGame);
      const gamePlayers = await database.getPlayers(activeGame.id);
      const gameMoves = await database.getMoves(activeGame.id);

      setPlayers(gamePlayers);
      setMoves(gameMoves);
    } catch (err) {
      console.error("Error loading active game:", err);
      Alert.alert("Error", "Failed to load game");
    } finally {
      setLoading(false);
    }
  }, [isInitialized, error, database]);

  useEffect(() => {
    if (isInitialized) {
      loadActiveGame();
    }
  }, [isInitialized, loadActiveGame]);

  const handleStationSelect = (stationId: number) => {
    setSelectedStation(stationId);
  };

  const handleMoveComplete = async (moveData: any) => {
    try {
      // Record the move
      await database.addMove(currentGame!.id, moveData);

      // Reload game state
      await loadActiveGame();

      // Clear selection
      setSelectedStation(null);
    } catch (error) {
      console.error("Error recording move:", error);
      Alert.alert("Error", "Failed to record move");
    }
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
          <Text style={styles.loadingText}>Loading game...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentGame) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No active game</Text>
          <Text style={styles.emptySubText}>
            Start or resume a game to play
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Calculate current player
  const currentPlayerIndex = currentGame.currentTurn;
  const currentPlayer =
    currentPlayerIndex === 0
      ? players.find((p) => p.role === "mrx")
      : players[currentPlayerIndex - 1];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.gameContainer}>
        {/* Game Header */}
        <View style={styles.header}>
          <Text style={styles.headerText}>
            Round {currentGame.currentRound} • {currentPlayer?.name}'s Turn
          </Text>
          <Text style={styles.statusText}>
            {currentGame.status === "in_progress"
              ? "Game in Progress"
              : "Game Status: " + currentGame.status}
          </Text>
        </View>

        {/* Game Board */}
        <View style={styles.boardContainer}>
          <BoardVisualization
            players={players}
            moves={moves}
            selectedStation={selectedStation}
            onStationSelect={handleStationSelect}
            showMrXLocation={false} // Hide Mr X location from detectives
            currentRound={currentGame.currentRound}
          />
        </View>

        {/* Game Controls */}
        <View style={styles.controlsContainer}>
          {/* Player Tickets Display */}
          <View style={styles.ticketsSection}>
            <Text style={styles.sectionTitle}>Player Tickets</Text>
            {players.map((player) => (
              <View key={player.id} style={styles.playerTicketRow}>
                <Text style={styles.playerName}>{player.name}</Text>
                <View style={styles.ticketRow}>
                  <Text style={styles.ticketText}>
                    🚕 {player.tickets.taxi}
                  </Text>
                  <Text style={styles.ticketText}>🚌 {player.tickets.bus}</Text>
                  <Text style={styles.ticketText}>
                    🚇 {player.tickets.underground}
                  </Text>
                  {player.role === "mrx" && (
                    <>
                      <Text style={styles.ticketText}>
                        ⚫ {player.tickets.black}
                      </Text>
                      <Text style={styles.ticketText}>
                        🎯 {player.tickets.double}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            ))}
          </View>

          {/* Selected Station Info */}
          {selectedStation && (
            <View style={styles.selectedStationSection}>
              <Text style={styles.sectionTitle}>Selected Station</Text>
              <Text style={styles.selectedStationText}>
                Station {selectedStation}
              </Text>
              <Text style={styles.moveHintText}>
                {currentPlayer
                  ? `${currentPlayer.name} can move here`
                  : "Select a player"}
              </Text>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#666",
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  gameContainer: {
    flex: 1,
  },
  header: {
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  headerText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  statusText: {
    fontSize: 14,
    color: "#666",
  },
  boardContainer: {
    flex: 1,
    backgroundColor: "#f0f8ff",
  },
  controlsContainer: {
    backgroundColor: "white",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  ticketsSection: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  playerTicketRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  playerName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  ticketRow: {
    flexDirection: "row",
    gap: 8,
  },
  ticketText: {
    fontSize: 12,
    color: "#666",
  },
  selectedStationSection: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  selectedStationText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#007AFF",
    marginBottom: 4,
  },
  moveHintText: {
    fontSize: 14,
    color: "#666",
  },
});
