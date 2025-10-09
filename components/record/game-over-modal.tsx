// components/record/game-over-modal.tsx
import { useGameStore } from "@/store/record/game.store";
import { useMovesStore } from "@/store/record/moves.store";
import { useMrXAuthStore } from "@/store/record/mrx-auth.store";
import React from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { TextButton } from "@/components/ui/text-button";

interface GameOverModalProps {
  onNewGame?: () => void;
}

export function GameOverModal({ onNewGame }: GameOverModalProps) {
  const { gameStatus, winner, currentRound, resetAll } = useGameStore();
  const { moves, clearLog } = useMovesStore();
  const { clearPin } = useMrXAuthStore();

  const handleNewGame = () => {
    resetAll();
    clearLog();
    clearPin();
    onNewGame?.();
  };

  if (gameStatus !== "finished") {
    return null;
  }

  const winnerText =
    winner === "detectives" ? "Detectives Win!" : "Mr. X Wins!";
  const emoji = winner === "detectives" ? "🕵️" : "🎭";

  return (
    <Modal
      visible={true}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {}}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.emoji}>{emoji}</Text>
          <Text style={styles.title}>{winnerText}</Text>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Rounds Played</Text>
              <Text style={styles.statValue}>{currentRound} / 24</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Total Moves</Text>
              <Text style={styles.statValue}>{moves.length}</Text>
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <TextButton
              title="New Game"
              variant="primary"
              onPress={handleNewGame}
              buttonStyle={[styles.button, styles.newGameButton]}
              textStyle={styles.newGameButtonText}
            />

            <TextButton
              title="Close"
              variant="secondary"
              onPress={() => {
                // Just dismiss - in real app might navigate away
              }}
              buttonStyle={[styles.button, styles.closeButton]}
              textStyle={styles.closeButtonText}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modal: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 32,
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 24,
    textAlign: "center",
  },
  statsContainer: {
    width: "100%",
    gap: 16,
    marginBottom: 32,
  },
  statItem: {
    backgroundColor: "#f5f5f5",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  statLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1a1a1a",
  },
  buttonContainer: {
    width: "100%",
    gap: 12,
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  newGameButton: {
    backgroundColor: "#4CAF50",
  },
  newGameButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  closeButton: {
    backgroundColor: "#f5f5f5",
  },
  closeButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "600",
  },
});
