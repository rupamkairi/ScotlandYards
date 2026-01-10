import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Player } from "../types";

type TicketDisplayProps = {
  players: Player[];
  currentPlayerId?: number;
  showHiddenTickets?: boolean; // For Mr X visibility
  onPlayerSelect?: (player: Player) => void;
};

const TicketDisplay: React.FC<TicketDisplayProps> = ({
  players,
  currentPlayerId,
  showHiddenTickets = false,
  onPlayerSelect,
}) => {
  const renderTicketBadge = (
    count: number,
    icon: string,
    color: string,
    label: string
  ) => (
    <View style={[styles.ticketBadge, { backgroundColor: color }]}>
      <Text style={styles.ticketIcon}>{icon}</Text>
      <Text style={styles.ticketCount}>{count}</Text>
    </View>
  );

  const renderPlayerTickets = (player: Player) => {
    const isCurrentPlayer = player.id === currentPlayerId;
    const isMrX = player.role === "mrx";
    const shouldShowTickets = showHiddenTickets || !isMrX || isCurrentPlayer;

    return (
      <View style={styles.playerTickets}>
        <View style={styles.ticketRow}>
          {renderTicketBadge(
            shouldShowTickets ? player.taxiTickets : 0,
            "🚕",
            "#FFD700",
            "Taxi"
          )}
          {renderTicketBadge(
            shouldShowTickets ? player.busTickets : 0,
            "🚌",
            "#4CAF50",
            "Bus"
          )}
          {renderTicketBadge(
            shouldShowTickets ? player.undergroundTickets : 0,
            "🚇",
            "#2196F3",
            "Underground"
          )}
        </View>

        <View style={styles.ticketRow}>
          {renderTicketBadge(
            shouldShowTickets ? player.blackTickets : 0,
            "🎫",
            "#000000",
            "Black"
          )}
          {renderTicketBadge(
            shouldShowTickets ? player.doubleTickets : 0,
            "✌",
            "#9C27B0",
            "Double"
          )}
        </View>
      </View>
    );
  };

  const renderPlayerCard = (player: Player) => {
    const isCurrentPlayer = player.id === currentPlayerId;
    const isMrX = player.role === "mrx";

    return (
      <TouchableOpacity
        key={player.id}
        style={[
          styles.playerCard,
          isCurrentPlayer && styles.currentPlayerCard,
          isMrX && styles.mrxCard,
        ]}
        onPress={() => onPlayerSelect?.(player)}
        disabled={!onPlayerSelect}
      >
        <View style={styles.playerHeader}>
          <View style={styles.playerInfo}>
            <View
              style={[
                styles.avatar,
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
                {isMrX ? "Mr X" : `Detective`}
                {player.isBobby && " (Bobby)"}
              </Text>

              {player.currentStation && (
                <Text style={styles.stationInfo}>
                  {isMrX && !showHiddenTickets
                    ? "???"
                    : `Station: ${player.currentStation}`}
                </Text>
              )}
            </View>
          </View>

          {isCurrentPlayer && (
            <View style={styles.currentIndicator}>
              <Ionicons name="play-circle" size={20} color="#4CAF50" />
              <Text style={styles.currentText}>Current</Text>
            </View>
          )}
        </View>

        {renderPlayerTickets(player)}

        {!shouldShowTickets && (
          <View style={styles.hiddenOverlay}>
            <Text style={styles.hiddenText}>Tickets Hidden</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const shouldShowTickets = (player: Player) => {
    return (
      showHiddenTickets ||
      player.role !== "mrx" ||
      player.id === currentPlayerId
    );
  };

  const renderTicketSummary = () => {
    const totalTickets = players.reduce(
      (acc, player) => {
        if (shouldShowTickets(player)) {
          acc.taxi += player.taxiTickets;
          acc.bus += player.busTickets;
          acc.underground += player.undergroundTickets;
          acc.black += player.blackTickets;
          acc.double += player.doubleTickets;
        }
        return acc;
      },
      { taxi: 0, bus: 0, underground: 0, black: 0, double: 0 }
    );

    return (
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Ticket Summary</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryIcon}>🚕</Text>
            <Text style={styles.summaryCount}>{totalTickets.taxi}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryIcon}>🚌</Text>
            <Text style={styles.summaryCount}>{totalTickets.bus}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryIcon}>🚇</Text>
            <Text style={styles.summaryCount}>{totalTickets.underground}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryIcon}>🎫</Text>
            <Text style={styles.summaryCount}>{totalTickets.black}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryIcon}>✌</Text>
            <Text style={styles.summaryCount}>{totalTickets.double}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ticket Board</Text>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderTicketSummary()}

        <View style={styles.playersSection}>
          <Text style={styles.sectionTitle}>Player Tickets</Text>
          {players.map(renderPlayerCard)}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    padding: 15,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    color: "#333",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 15,
  },
  summaryCard: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
    color: "#333",
  },
  summaryGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryIcon: {
    fontSize: 20,
    marginBottom: 5,
  },
  summaryCount: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  playersSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  playerCard: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: "relative",
  },
  currentPlayerCard: {
    borderWidth: 2,
    borderColor: "#4CAF50",
    backgroundColor: "#f0fff4",
  },
  mrxCard: {
    borderWidth: 2,
    borderColor: "#FF3B30",
    backgroundColor: "#fff5f5",
  },
  playerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  playerRole: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  stationInfo: {
    fontSize: 12,
    color: "#999",
  },
  currentIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4CAF50",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  currentText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 5,
  },
  playerTickets: {
    marginTop: 10,
  },
  ticketRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
  },
  ticketBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 50,
    justifyContent: "center",
  },
  ticketIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  ticketCount: {
    fontSize: 14,
    fontWeight: "bold",
    color: "white",
  },
  hiddenOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  hiddenText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default TicketDisplay;
