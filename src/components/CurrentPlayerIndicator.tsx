import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Player } from "../types";

type CurrentPlayerIndicatorProps = {
  currentPlayer: Player | null;
  currentRound: number;
  currentTurn: number;
  isMrXTurn: boolean;
  timeRemaining?: number; // Time until turn auto-advances
};

const CurrentPlayerIndicator: React.FC<CurrentPlayerIndicatorProps> = ({
  currentPlayer,
  currentRound,
  currentTurn,
  isMrXTurn,
  timeRemaining,
}) => {
  const pulseAnimation = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    const pulse = Animated.sequence([
      Animated.timing(pulseAnimation, {
        toValue: 1.2,
        duration: 1000,
        useNativeDriver: false,
      }),
      Animated.timing(pulseAnimation, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: false,
      }),
    ]);

    if (isMrXTurn) {
      Animated.loop(pulse).start();
    } else {
      pulseAnimation.setValue(1);
    }
  }, [isMrXTurn]);

  if (!currentPlayer) {
    return (
      <View style={styles.container}>
        <Text style={styles.waitingText}>Waiting for game to start...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.roundInfo}>
          <Text style={styles.roundText}>Round {currentRound}</Text>
          <Text style={styles.turnText}>
            Turn {currentTurn === 0 ? "Mr X" : `D${currentTurn}`}
          </Text>
        </View>

        {timeRemaining !== undefined && (
          <View style={styles.timerContainer}>
            <Ionicons name="time" size={16} color="#666" />
            <Text style={styles.timerText}>{Math.ceil(timeRemaining)}s</Text>
          </View>
        )}
      </View>

      <View style={styles.playerInfo}>
        <View style={styles.avatarContainer}>
          <Animated.View
            style={[
              styles.avatar,
              { backgroundColor: currentPlayer?.color || "#ccc" },
              { transform: [{ scale: pulseAnimation }] },
            ]}
          >
            <Text style={styles.avatarText}>
              {currentPlayer?.name.charAt(0).toUpperCase()}
            </Text>
          </Animated.View>

          {isMrXTurn && (
            <View style={styles.mrxIndicator}>
              <Text style={styles.mrxText}>X</Text>
            </View>
          )}
        </View>

        <View style={styles.playerDetails}>
          <Text style={styles.playerName}>{currentPlayer.name}</Text>
          <Text style={styles.playerRole}>
            {currentPlayer.role === "mrx" ? "Mr X" : `Detective`}
            {currentPlayer.isBobby && " (Bobby)"}
          </Text>

          {currentPlayer.currentStation && (
            <Text style={styles.stationInfo}>
              {currentPlayer.role === "mrx"
                ? "???"
                : `Station: ${currentPlayer.currentStation}`}
            </Text>
          )}

          <View style={styles.ticketInfo}>
            <Text style={styles.ticketText}>
              🚕 {currentPlayer.taxiTickets} | 🚌 {currentPlayer.busTickets} |
              🚇 {currentPlayer.undergroundTickets} | 🎫{" "}
              {currentPlayer.blackTickets}
              {currentPlayer.doubleTickets > 0 &&
                ` | ✌ ${currentPlayer.doubleTickets}`}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.statusBar}>
        <View style={[styles.statusDot, isMrXTurn && styles.activeTurn]} />
        <Text style={styles.statusText}>
          {isMrXTurn ? "Mr X Turn" : "Detective Turn"}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f8f9fa",
    padding: 15,
    borderRadius: 10,
    margin: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  roundInfo: {
    alignItems: "center",
  },
  roundText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginRight: 10,
  },
  turnText: {
    fontSize: 14,
    color: "#666",
  },
  timerContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff3cd",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timerText: {
    fontSize: 12,
    color: "#856404",
    fontWeight: "bold",
    marginLeft: 5,
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarContainer: {
    position: "relative",
    marginRight: 15,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  avatarText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  mrxIndicator: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#FF3B30",
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  mrxText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  playerRole: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  stationInfo: {
    fontSize: 12,
    color: "#999",
    marginBottom: 5,
  },
  ticketInfo: {
    marginTop: 5,
  },
  ticketText: {
    fontSize: 12,
    color: "#666",
    lineHeight: 16,
  },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#ccc",
  },
  activeTurn: {
    backgroundColor: "#4CAF50",
    shadowColor: "#4CAF50",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#333",
    marginLeft: 8,
  },
  waitingText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    fontStyle: "italic",
  },
});

export default CurrentPlayerIndicator;
