// components/record/move-history.tsx
import { useMovesStore } from "@/store/record/moves.store";
import { useMrXAuthStore } from "@/store/record/mrx-auth.store";
import { PinPad } from "@/components/ui/pin-pad";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const TICKET_ICONS = {
  taxi: "🚕",
  bus: "🚌",
  underground: "🚇",
  black: "⚫",
  double: "⏭",
};

export function MoveHistory() {
  const {
    moves,
    getLastMrXRevealedPosition,
    revealRounds,
  } = useMovesStore();
  const { 
    isAuthenticated, 
    authenticate, 
    failedAttempts, 
    isLocked, 
    getRemainingLockoutTime 
  } = useMrXAuthStore();

  const [showFullMrXLog, setShowFullMrXLog] = useState(false);
  const [showPinPad, setShowPinPad] = useState(false);

  const lastRevealedPosition = getLastMrXRevealedPosition();

  const handleToggleView = () => {
    if (showFullMrXLog) {
      // If currently showing full log, switch back to detective view without PIN
      setShowFullMrXLog(false);
    } else {
      // If currently in detective view, show PIN pad for authentication
      setShowPinPad(true);
    }
  };

  const handlePinSubmit = (pin: string) => {
    const success = authenticate(pin);
    if (success) {
      // Correct PIN: hide PIN pad and show full Mr. X log
      setShowPinPad(false);
      setShowFullMrXLog(true);
    } else {
      // Incorrect PIN: PIN pad clears automatically (handled by PinPad component)
      // Failed attempts are tracked automatically in the store
      // PIN pad stays visible for retry
    }
  };

  // Group moves by round
  const movesByRound: Record<number, any[]> = {};

  const displayMoves =
    showFullMrXLog && isAuthenticated
      ? [...moves] // Show all moves
      : moves.filter((move) => {
          // Show detective moves and visible Mr. X moves
          if (move.role === "detective") return true;
          return move.isVisible;
        });

  displayMoves.forEach((move) => {
    if (!movesByRound[move.round]) {
      movesByRound[move.round] = [];
    }
    movesByRound[move.round].push(move);
  });

  const rounds = Object.keys(movesByRound)
    .map(Number)
    .sort((a, b) => b - a); // Reverse chronological

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Move History</Text>
        {isAuthenticated && (
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={handleToggleView}
          >
            <Text style={styles.toggleButtonText}>
              {showFullMrXLog ? "Detective View" : "Full Mr. X Log"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {showPinPad && (
        <View style={styles.pinPadContainer}>
          <PinPad
            mode="auth"
            onSubmit={handlePinSubmit}
            failedAttempts={failedAttempts}
            lockoutTimeRemaining={getRemainingLockoutTime()}
            isLocked={isLocked()}
          />
        </View>
      )}

      {lastRevealedPosition !== null && (
        <View style={styles.lastKnownContainer}>
          <Text style={styles.lastKnownLabel}>
            📍 Last known Mr. X position:
          </Text>
          <Text style={styles.lastKnownStation}>
            Station {lastRevealedPosition}
          </Text>
        </View>
      )}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={true}>
        {rounds.length === 0 && (
          <Text style={styles.emptyText}>No moves recorded yet</Text>
        )}

        {rounds.map((round) => {
          const roundMoves = movesByRound[round];
          const isRevealRound = revealRounds.includes(round);

          return (
            <View key={round} style={styles.roundContainer}>
              <View style={styles.roundHeader}>
                <Text style={styles.roundTitle}>Round {round}</Text>
                {isRevealRound && (
                  <View style={styles.revealBadge}>
                    <Text style={styles.revealBadgeText}>⭐ REVEAL</Text>
                  </View>
                )}
              </View>

              {roundMoves.map((move) => (
                <View
                  key={move.id}
                  style={[
                    styles.moveCard,
                    move.role === "mrX" && styles.moveCardMrX,
                  ]}
                >
                  <View style={styles.moveHeader}>
                    <Text style={styles.moveName}>{move.playerName}</Text>
                    <Text style={styles.moveTicket}>
                      {
                        TICKET_ICONS[
                          move.ticketUsed as keyof typeof TICKET_ICONS
                        ]
                      }
                    </Text>
                  </View>

                  <View style={styles.moveDetails}>
                    {move.fromStation && (
                      <Text style={styles.moveStation}>
                        From: Station {move.fromStation}
                      </Text>
                    )}
                    {move.isVisible || showFullMrXLog ? (
                      <Text style={styles.moveStation}>
                        To: Station {move.toStation}
                      </Text>
                    ) : (
                      <Text style={styles.moveStationHidden}>To: ???</Text>
                    )}
                  </View>

                  {!move.isVisible && !showFullMrXLog && (
                    <View style={styles.hiddenBadge}>
                      <Text style={styles.hiddenBadgeText}>Hidden</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    maxHeight: 400,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1a1a1a",
  },
  toggleButton: {
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  toggleButtonText: {
    fontSize: 12,
    color: "#1976d2",
    fontWeight: "600",
  },
  pinPadContainer: {
    marginBottom: 16,
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  lastKnownContainer: {
    backgroundColor: "#fff3e0",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  lastKnownLabel: {
    fontSize: 13,
    color: "#e65100",
    fontWeight: "600",
  },
  lastKnownStation: {
    fontSize: 16,
    color: "#e65100",
    fontWeight: "bold",
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  emptyText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    padding: 20,
  },
  roundContainer: {
    marginBottom: 20,
  },
  roundHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  roundTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  revealBadge: {
    backgroundColor: "#ffd54f",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  revealBadgeText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#f57f17",
  },
  moveCard: {
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#2196F3",
  },
  moveCardMrX: {
    borderLeftColor: "#424242",
  },
  moveHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  moveName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  moveTicket: {
    fontSize: 20,
  },
  moveDetails: {
    gap: 4,
  },
  moveStation: {
    fontSize: 13,
    color: "#666",
  },
  moveStationHidden: {
    fontSize: 13,
    color: "#999",
    fontStyle: "italic",
  },
  hiddenBadge: {
    marginTop: 8,
    alignSelf: "flex-start",
    backgroundColor: "#e0e0e0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  hiddenBadgeText: {
    fontSize: 10,
    color: "#666",
    fontWeight: "600",
  },
});
