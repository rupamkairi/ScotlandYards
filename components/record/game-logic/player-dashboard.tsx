// components/record/player-dashboard.tsx
import { useGameStore } from "@/store/record/game.store";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const TICKET_ICONS = {
  taxi: "🚕",
  bus: "🚌",
  underground: "🚇",
  black: "⚫",
  double: "⏭",
};

const TICKET_COLORS = {
  taxi: "#FFD700",
  bus: "#4FC3F7",
  underground: "#E57373",
  black: "#424242",
  double: "#AB47BC",
};

export function PlayerDashboard() {
  const { detectives, mrX, currentPlayerId, getCurrentPlayer } = useGameStore();
  const currentPlayer = getCurrentPlayer();

  const renderTickets = (tickets: any) => {
    return (
      <View style={styles.ticketsContainer}>
        {Object.entries(TICKET_ICONS).map(([type, icon]) => {
          const count = tickets[type as keyof typeof tickets] || 0;
          return (
            <View
              key={type}
              style={[
                styles.ticketBadge,
                {
                  backgroundColor:
                    TICKET_COLORS[type as keyof typeof TICKET_COLORS],
                },
                count === 0 && styles.ticketBadgeEmpty,
              ]}
            >
              <Text style={styles.ticketIcon}>{icon}</Text>
              <Text style={styles.ticketCount}>{count}</Text>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
    >
      {/* Mr. X */}
      {mrX && (
        <View
          style={[
            styles.playerCard,
            currentPlayerId === mrX.id && styles.playerCardActive,
          ]}
        >
          <View style={styles.playerHeader}>
            <Text style={styles.playerName}>{mrX.name}</Text>
            <Text style={styles.playerRole}>Mr. X</Text>
          </View>
          {currentPlayerId === mrX.id && (
            <Text style={styles.turnIndicator}>► CURRENT TURN</Text>
          )}
          {renderTickets(mrX.tickets)}
        </View>
      )}

      {/* Detectives */}
      {detectives.map((detective) => (
        <View
          key={detective.id}
          style={[
            styles.playerCard,
            { borderLeftColor: detective.color, borderLeftWidth: 6 },
            currentPlayerId === detective.id && styles.playerCardActive,
          ]}
        >
          <View style={styles.playerHeader}>
            <Text style={styles.playerName}>{detective.name}</Text>
            <Text style={styles.playerRole}>Detective</Text>
          </View>
          {currentPlayerId === detective.id && (
            <Text style={styles.turnIndicator}>► CURRENT TURN</Text>
          )}
          {renderTickets(detective.tickets)}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    maxHeight: 180,
  },
  playerCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginRight: 12,
    minWidth: 200,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  playerCardActive: {
    backgroundColor: "#e8f5e9",
    borderColor: "#4CAF50",
    borderWidth: 2,
  },
  playerHeader: {
    marginBottom: 12,
  },
  playerName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1a1a1a",
  },
  playerRole: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  turnIndicator: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 8,
  },
  ticketsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  ticketBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  ticketBadgeEmpty: {
    opacity: 0.3,
  },
  ticketIcon: {
    fontSize: 16,
  },
  ticketCount: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },
});
