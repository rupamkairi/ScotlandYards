import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Game, Move, Player } from "../types";
import BoardVisualization from "./BoardVisualization";

type GameReviewProps = {
  game: Game;
  players: Player[];
  moves: Move[];
  onClose: () => void;
};

const GameReview: React.FC<GameReviewProps> = ({
  game,
  players,
  moves,
  onClose,
}) => {
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1000); // ms per move
  const [showStatistics, setShowStatistics] = useState(false);
  const [selectedMove, setSelectedMove] = useState<Move | null>(null);

  useEffect(() => {
    if (isPlaying && currentMoveIndex < moves.length - 1) {
      const timer = setTimeout(() => {
        setCurrentMoveIndex(currentMoveIndex + 1);
      }, playbackSpeed);
      return () => clearTimeout(timer);
    } else if (isPlaying && currentMoveIndex >= moves.length - 1) {
      setIsPlaying(false);
    }
  }, [isPlaying, currentMoveIndex, moves.length, playbackSpeed]);

  const handlePlayPause = () => {
    if (currentMoveIndex >= moves.length - 1) {
      setCurrentMoveIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleNextMove = () => {
    if (currentMoveIndex < moves.length - 1) {
      setCurrentMoveIndex(currentMoveIndex + 1);
    }
  };

  const handlePreviousMove = () => {
    if (currentMoveIndex > 0) {
      setCurrentMoveIndex(currentMoveIndex - 1);
    }
  };

  const handleScrubberChange = (index: number) => {
    setCurrentMoveIndex(index);
    setIsPlaying(false);
  };

  const getCurrentPlayerPositions = () => {
    const positions: { [playerId: number]: number } = {};

    // Initialize with starting positions (would need to be stored/maintained)
    players.forEach((player) => {
      positions[player.id] = player.currentStation || 0;
    });

    // Apply moves up to current index
    for (let i = 0; i <= currentMoveIndex && i < moves.length; i++) {
      const move = moves[i];
      positions[move.playerId] = move.toStation;
    }

    return positions;
  };

  const getGameStatistics = () => {
    const stats = {
      totalMoves: moves.length,
      mrxMoves: moves.filter(
        (m) => players.find((p) => p.id === m.playerId)?.role === "mrx"
      ).length,
      detectiveMoves: moves.filter(
        (m) => players.find((p) => p.id === m.playerId)?.role === "detective"
      ).length,
      taxiMoves: moves.filter((m) => m.ticketType === "taxi").length,
      busMoves: moves.filter((m) => m.ticketType === "bus").length,
      undergroundMoves: moves.filter((m) => m.ticketType === "underground")
        .length,
      blackMoves: moves.filter((m) => m.ticketType === "black").length,
      doubleMoves: moves.filter((m) => m.isDoubleMove).length,
      revelations: moves.filter((m) => m.isRevealed).length,
      rounds: game.currentRound,
      gameDuration:
        game.status === "finished"
          ? new Date(game.updatedAt).getTime() -
            new Date(game.createdAt).getTime()
          : Date.now() - new Date(game.createdAt).getTime(),
    };

    return stats;
  };

  const renderPlaybackControls = () => (
    <View style={styles.playbackControls}>
      <View style={styles.mainControls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={handlePreviousMove}
          disabled={currentMoveIndex === 0}
        >
          <Ionicons
            name="play-skip-back"
            size={24}
            color={currentMoveIndex === 0 ? "#ccc" : "#007AFF"}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.playPauseButton, isPlaying && styles.pauseButton]}
          onPress={handlePlayPause}
        >
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={24}
            color="white"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={handleNextMove}
          disabled={currentMoveIndex >= moves.length - 1}
        >
          <Ionicons
            name="play-skip-forward"
            size={24}
            color={currentMoveIndex >= moves.length - 1 ? "#ccc" : "#007AFF"}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.scrubberContainer}>
        <Text style={styles.moveCounter}>
          Move {currentMoveIndex + 1} / {moves.length}
        </Text>

        <View style={styles.scrubber}>
          <TouchableOpacity
            style={styles.scrubberTrack}
            onPress={(event) => {
              const { locationX } = event.nativeEvent;
              const trackWidth = styles.scrubberTrack.width || 300;
              const index = Math.floor((locationX / trackWidth) * moves.length);
              handleScrubberChange(
                Math.max(0, Math.min(index, moves.length - 1))
              );
            }}
          >
            <View style={styles.scrubberProgress}>
              <View
                style={[
                  styles.scrubberThumb,
                  {
                    left: `${
                      (currentMoveIndex / Math.max(1, moves.length - 1)) * 100
                    }%`,
                  },
                ]}
              />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.speedControls}>
        <Text style={styles.speedLabel}>Speed:</Text>
        {[500, 1000, 2000].map((speed) => (
          <TouchableOpacity
            key={speed}
            style={[
              styles.speedButton,
              playbackSpeed === speed && styles.selectedSpeed,
            ]}
            onPress={() => setPlaybackSpeed(speed)}
          >
            <Text style={styles.speedText}>{speed}ms</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderMoveTimeline = () => {
    const currentMove = moves[currentMoveIndex];
    const player = players.find((p) => p.id === currentMove?.playerId);

    return (
      <View style={styles.moveTimeline}>
        <View style={styles.moveHeader}>
          <Text style={styles.moveTitle}>Move {currentMoveIndex + 1}</Text>
          <Text style={styles.moveTime}>
            {currentMove
              ? `Round ${currentMove.round}, Turn ${currentMove.turn}`
              : ""}
          </Text>
        </View>

        {currentMove && player && (
          <View style={styles.moveDetails}>
            <View style={styles.playerInfo}>
              <View
                style={[
                  styles.playerAvatar,
                  { backgroundColor: player.color || "#ccc" },
                ]}
              >
                <Text style={styles.avatarText}>
                  {player.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.playerDetails}>
                <Text style={styles.playerName}>{player.name}</Text>
                <Text style={styles.playerRole}>
                  {player.role === "mrx" ? "Mr X" : "Detective"}
                </Text>
              </View>
            </View>

            <View style={styles.moveInfo}>
              <Text style={styles.moveText}>
                {currentMove.fromStation} → {currentMove.toStation}
              </Text>
              <View style={styles.transportBadge}>
                <Text style={styles.transportText}>
                  {currentMove.ticketType.toUpperCase()}
                </Text>
              </View>
              {currentMove.isDoubleMove && (
                <View style={styles.doubleBadge}>
                  <Text style={styles.doubleText}>DOUBLE</Text>
                </View>
              )}
              {currentMove.isRevealed && (
                <View style={styles.revelationBadge}>
                  <Text style={styles.revelationText}>REVEALED</Text>
                </View>
              )}
            </View>

            {currentMove.notes && (
              <Text style={styles.moveNotes}>{currentMove.notes}</Text>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderStatistics = () => {
    const stats = getGameStatistics();

    return (
      <ScrollView style={styles.statisticsContainer}>
        <Text style={styles.statisticsTitle}>Game Statistics</Text>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalMoves}</Text>
            <Text style={styles.statLabel}>Total Moves</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.rounds}</Text>
            <Text style={styles.statLabel}>Rounds</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.mrxMoves}</Text>
            <Text style={styles.statLabel}>Mr X Moves</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.detectiveMoves}</Text>
            <Text style={styles.statLabel}>Detective Moves</Text>
          </View>
        </View>

        <View style={styles.transportStats}>
          <Text style={styles.sectionTitle}>Transport Usage</Text>

          <View style={styles.transportRow}>
            <Text style={styles.transportLabel}>🚕 Taxi:</Text>
            <Text style={styles.transportCount}>{stats.taxiMoves}</Text>
          </View>

          <View style={styles.transportRow}>
            <Text style={styles.transportLabel}>🚌 Bus:</Text>
            <Text style={styles.transportCount}>{stats.busMoves}</Text>
          </View>

          <View style={styles.transportRow}>
            <Text style={styles.transportLabel}>🚇 Underground:</Text>
            <Text style={styles.transportCount}>{stats.undergroundMoves}</Text>
          </View>

          <View style={styles.transportRow}>
            <Text style={styles.transportLabel}>🎫 Black:</Text>
            <Text style={styles.transportCount}>{stats.blackMoves}</Text>
          </View>

          <View style={styles.transportRow}>
            <Text style={styles.transportLabel}>✌ Double:</Text>
            <Text style={styles.transportCount}>{stats.doubleMoves}</Text>
          </View>
        </View>

        <View style={styles.gameInfo}>
          <Text style={styles.sectionTitle}>Game Info</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Duration:</Text>
            <Text style={styles.infoValue}>
              {Math.floor(stats.gameDuration / 60000)}m{" "}
              {Math.floor((stats.gameDuration % 60000) / 1000)}s
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Revelations:</Text>
            <Text style={styles.infoValue}>{stats.revelations}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status:</Text>
            <Text style={styles.infoValue}>{game.status}</Text>
          </View>
        </View>
      </ScrollView>
    );
  };

  const currentPositions = getCurrentPlayerPositions();
  const highlightedStations = Object.values(currentPositions);
  const highlightedRoutes =
    currentMoveIndex < moves.length
      ? [
          {
            from: moves[currentMoveIndex].fromStation,
            to: moves[currentMoveIndex].toStation,
            transport: moves[currentMoveIndex].ticketType,
          },
        ]
      : [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>

        <Text style={styles.title}>Game Review</Text>

        <TouchableOpacity
          style={styles.statsButton}
          onPress={() => setShowStatistics(!showStatistics)}
        >
          <Ionicons name="bar-chart" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {showStatistics ? (
        renderStatistics()
      ) : (
        <View style={styles.reviewContainer}>
          <BoardVisualization
            players={players.map((p) => ({
              ...p,
              currentStation: currentPositions[p.id] || p.currentStation,
            }))}
            moves={moves.slice(0, currentMoveIndex + 1)}
            highlightedStations={highlightedStations}
            highlightedRoutes={highlightedRoutes}
            showMrXLocation={true}
            currentRound={game.currentRound}
          />

          {renderMoveTimeline()}
          {renderPlaybackControls()}
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  statsButton: {
    padding: 8,
  },
  reviewContainer: {
    flex: 1,
  },
  playbackControls: {
    backgroundColor: "white",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  mainControls: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  controlButton: {
    padding: 10,
    marginHorizontal: 20,
  },
  playPauseButton: {
    backgroundColor: "#007AFF",
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  pauseButton: {
    backgroundColor: "#FF3B30",
  },
  scrubberContainer: {
    marginBottom: 15,
  },
  moveCounter: {
    textAlign: "center",
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  scrubber: {
    height: 40,
    justifyContent: "center",
  },
  scrubberTrack: {
    height: 4,
    backgroundColor: "#e0e0e0",
    borderRadius: 2,
    position: "relative",
  },
  scrubberProgress: {
    height: "100%",
    backgroundColor: "#007AFF",
    borderRadius: 2,
    position: "relative",
  },
  scrubberThumb: {
    position: "absolute",
    top: -6,
    width: 16,
    height: 16,
    backgroundColor: "#007AFF",
    borderRadius: 8,
    transform: [{ translateX: -8 }],
  },
  speedControls: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  speedLabel: {
    fontSize: 14,
    color: "#666",
    marginRight: 10,
  },
  speedButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    marginHorizontal: 5,
  },
  selectedSpeed: {
    backgroundColor: "#007AFF",
  },
  speedText: {
    fontSize: 12,
    color: "#666",
  },
  moveTimeline: {
    backgroundColor: "white",
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  moveHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  moveTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  moveTime: {
    fontSize: 14,
    color: "#666",
  },
  moveDetails: {
    flexDirection: "row",
    alignItems: "center",
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 15,
  },
  playerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  playerRole: {
    fontSize: 12,
    color: "#666",
  },
  moveInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  moveText: {
    fontSize: 14,
    color: "#333",
    marginRight: 10,
  },
  transportBadge: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 5,
  },
  transportText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  doubleBadge: {
    backgroundColor: "#9C27B0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 5,
  },
  doubleText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  revelationBadge: {
    backgroundColor: "#FF3B30",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 5,
  },
  revelationText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  moveNotes: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
    marginTop: 5,
    width: "100%",
  },
  statisticsContainer: {
    flex: 1,
    padding: 20,
  },
  statisticsTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  statCard: {
    width: "48%",
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#007AFF",
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  transportStats: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  transportRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  transportLabel: {
    fontSize: 14,
    color: "#333",
  },
  transportCount: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#007AFF",
  },
  gameInfo: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 14,
    color: "#333",
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#007AFF",
  },
});

export default GameReview;
