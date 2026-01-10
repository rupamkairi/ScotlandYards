import { useDatabase } from "@/src/providers/DatabaseProvider";
import { Game, Move, Player } from "@/src/services/database";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DatabaseViewerScreen() {
  const { database, isInitialized, error } = useDatabase();
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [moves, setMoves] = useState<Move[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isInitialized && !error) {
      loadGames();
    }
  }, [isInitialized, error]);

  const loadGames = async () => {
    try {
      setLoading(true);
      const allGames = await database.getAllGames();
      setGames(allGames);
    } catch (err) {
      console.error("Error loading games:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadGameDetails = async (game: Game) => {
    try {
      setLoading(true);
      setSelectedGame(game);
      const [gamePlayers, gameMoves] = await Promise.all([
        database.getPlayers(game.id),
        database.getMoves(game.id),
      ]);
      setPlayers(gamePlayers);
      setMoves(gameMoves);
    } catch (err) {
      console.error("Error loading game details:", err);
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Database Error: {error}</Text>
      </SafeAreaView>
    );
  }

  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Initializing database...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>Database Viewer</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Games ({games.length})</Text>
          {games.map((game) => (
            <TouchableOpacity
              key={game.id}
              style={[
                styles.gameItem,
                selectedGame?.id === game.id && styles.selectedGameItem,
              ]}
              onPress={() => loadGameDetails(game)}
            >
              <Text style={styles.gameName}>{game.name}</Text>
              <Text style={styles.gameStatus}>
                {game.status} • Round {game.currentRound}
              </Text>
              <Text style={styles.gameDate}>
                Created: {new Date(game.createdAt).toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {selectedGame && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Players for {selectedGame.name} ({players.length})
            </Text>
            {players.map((player) => (
              <View key={player.id} style={styles.playerItem}>
                <Text style={styles.playerName}>
                  {player.name} ({player.role})
                </Text>
                <Text style={styles.playerDetails}>
                  Station: {player.currentStation || "Not set"} • Tickets: 🚕
                  {player.tickets.taxi} 🚌{player.tickets.bus}
                  🚇{player.tickets.underground}
                  {player.role === "mrx" &&
                    ` ⚫${player.tickets.black} 🎯${player.tickets.double}`}
                </Text>
              </View>
            ))}
          </View>
        )}

        {selectedGame && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Moves for {selectedGame.name} ({moves.length})
            </Text>
            {moves.map((move) => (
              <View key={move.id} style={styles.moveItem}>
                <Text style={styles.moveDetails}>
                  Round {move.round}, Turn {move.turn}:
                  {move.fromStation ? ` Station ${move.fromStation} →` : ""}
                  Station {move.toStation} via {move.ticketType}
                </Text>
                <Text style={styles.moveDate}>
                  {new Date(move.createdAt).toLocaleString()}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  loadingText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 50,
  },
  errorText: {
    fontSize: 16,
    color: "#FF3B30",
    textAlign: "center",
    marginTop: 50,
  },
  section: {
    marginBottom: 24,
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  gameItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  selectedGameItem: {
    backgroundColor: "#e3f2fd",
  },
  gameName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  gameStatus: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  gameDate: {
    fontSize: 12,
    color: "#999",
  },
  playerItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  playerName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  playerDetails: {
    fontSize: 14,
    color: "#666",
  },
  moveItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  moveDetails: {
    fontSize: 14,
    marginBottom: 2,
  },
  moveDate: {
    fontSize: 12,
    color: "#999",
  },
});
