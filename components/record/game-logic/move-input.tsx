// components/record/move-input.tsx
import { useGameStore } from "@/store/record/game.store";
import { useMovesStore } from "@/store/record/moves.store";
import { useMrXAuthStore } from "@/store/record/mrx-auth.store";
import React, { useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { PinPad } from "@/components/ui/pin-pad";

type TicketType = "taxi" | "bus" | "underground" | "black" | "double";

const TICKET_OPTIONS: { type: TicketType; icon: string; label: string }[] = [
  { type: "taxi", icon: "🚕", label: "Taxi" },
  { type: "bus", icon: "🚌", label: "Bus" },
  { type: "underground", icon: "🚇", label: "Underground" },
  { type: "black", icon: "⚫", label: "Black" },
  { type: "double", icon: "⏭", label: "Double" },
];

export function MoveInput() {
  const { getCurrentPlayer, useTicket, nextTurn, getPlayerById } =
    useGameStore();
  const { logMove, revealRounds } = useMovesStore();
  const {
    isAuthenticated,
    authenticate,
    checkSession,
    isLocked,
    getRemainingLockoutTime,
    failedAttempts,
  } = useMrXAuthStore();

  const currentPlayer = getCurrentPlayer();
  const [toStation, setToStation] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lockoutTime, setLockoutTime] = useState(0);
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    if (currentPlayer?.role === "mrX") {
      const hasSession = checkSession();
      setNeedsAuth(!hasSession);
    } else {
      setNeedsAuth(false);
    }
  }, [currentPlayer]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (isLocked()) {
        setLockoutTime(getRemainingLockoutTime());
      } else {
        setLockoutTime(0);
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  if (!currentPlayer) {
    return (
      <View style={styles.container}>
        <Text style={styles.messageText}>No active player</Text>
      </View>
    );
  }

  const handlePinSubmit = (pin: string) => {
    const success = authenticate(pin);
    if (success) {
      setNeedsAuth(false);
      Alert.alert("Success", "Authentication successful!");
    } else {
      Alert.alert("Error", "Invalid PIN");
    }
  };

  const isTicketAvailable = (ticket: TicketType): boolean => {
    const player = getPlayerById(currentPlayer.id);
    if (!player) return false;

    // Detectives can't use black or double
    if (
      currentPlayer.role === "detective" &&
      (ticket === "black" || ticket === "double")
    ) {
      return false;
    }

    return player.tickets[ticket] > 0;
  };

  const handleSubmit = () => {
    setError(null);

    // Validation
    const stationNum = parseInt(toStation);
    if (isNaN(stationNum) || stationNum < 1 || stationNum > 199) {
      setError("Station must be between 1-199");
      return;
    }

    if (!selectedTicket) {
      setError("Please select a ticket type");
      return;
    }

    if (!isTicketAvailable(selectedTicket)) {
      setError("Ticket not available");
      return;
    }

    // Get current round for logging
    const { currentRound } = useGameStore.getState();

    // Get from station (last move by this player)
    const { getLastMoveByPlayer } = useMovesStore.getState();
    const lastMove = getLastMoveByPlayer(currentPlayer.id);
    const fromStation = lastMove?.toStation || currentPlayer.startStation;

    // Log move
    const moveId = logMove(
      currentPlayer.id,
      currentPlayer.name,
      currentPlayer.role,
      stationNum,
      selectedTicket,
      currentRound,
      fromStation
    );

    if (!moveId) {
      setError("Failed to log move");
      return;
    }

    // Use ticket
    const ticketUsed = useGameStore
      .getState()
      .useTicket(currentPlayer.id, selectedTicket);
    if (!ticketUsed) {
      setError("Failed to use ticket");
      return;
    }

    // Next turn
    nextTurn();

    // Reset form
    setToStation("");
    setSelectedTicket(null);

    Alert.alert(
      "Move Recorded",
      `${currentPlayer.name} moved to station ${stationNum}`
    );
  };

  // Show PIN pad if Mr. X needs auth
  if (currentPlayer.role === "mrX" && needsAuth) {
    return (
      <View style={styles.container}>
        <View style={styles.authContainer}>
          <Text style={styles.authTitle}>Mr. X Authentication Required</Text>
          <PinPad
            mode="auth"
            onSubmit={handlePinSubmit}
            failedAttempts={failedAttempts}
            lockoutTimeRemaining={lockoutTime}
            isLocked={isLocked()}
          />
        </View>
      </View>
    );
  }

  const player = getPlayerById(currentPlayer.id);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Record Move</Text>
        <Text style={styles.playerInfo}>
          {currentPlayer.name} (
          {currentPlayer.role === "mrX" ? "Mr. X" : "Detective"})
        </Text>
      </View>

      {/* Station Input */}
      <View style={styles.inputSection}>
        <Text style={styles.label}>Move to Station:</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter station (1-199)"
          keyboardType="number-pad"
          value={toStation}
          onChangeText={(text) => {
            setToStation(text);
            setError(null);
          }}
        />
      </View>

      {/* Ticket Selector */}
      <View style={styles.ticketSection}>
        <Text style={styles.label}>Select Ticket:</Text>
        <View style={styles.ticketGrid}>
          {TICKET_OPTIONS.map((ticket) => {
            const available = isTicketAvailable(ticket.type);
            const count = player?.tickets[ticket.type] || 0;

            return (
              <TouchableOpacity
                key={ticket.type}
                style={[
                  styles.ticketButton,
                  selectedTicket === ticket.type && styles.ticketButtonSelected,
                  !available && styles.ticketButtonDisabled,
                ]}
                onPress={() => {
                  if (available) {
                    setSelectedTicket(ticket.type);
                    setError(null);
                  }
                }}
                disabled={!available}
              >
                <Text style={styles.ticketIcon}>{ticket.icon}</Text>
                <Text style={styles.ticketLabel}>{ticket.label}</Text>
                <Text style={styles.ticketCount}>({count})</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Submit Button */}
      <TouchableOpacity
        style={[
          styles.submitButton,
          (!toStation || !selectedTicket) && styles.submitButtonDisabled,
        ]}
        onPress={handleSubmit}
        disabled={!toStation || !selectedTicket}
      >
        <Text style={styles.submitButtonText}>Submit Move</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1a1a1a",
  },
  playerInfo: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  authContainer: {
    alignItems: "center",
  },
  authTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    color: "#333",
  },
  inputSection: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  ticketSection: {
    marginBottom: 16,
  },
  ticketGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  ticketButton: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#f5f5f5",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  ticketButtonSelected: {
    backgroundColor: "#e8f5e9",
    borderColor: "#4CAF50",
  },
  ticketButtonDisabled: {
    opacity: 0.3,
  },
  ticketIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  ticketLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  ticketCount: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  errorContainer: {
    backgroundColor: "#ffebee",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: "#c62828",
    fontSize: 14,
    textAlign: "center",
  },
  submitButton: {
    backgroundColor: "#4CAF50",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#ccc",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  messageText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    padding: 20,
  },
});
