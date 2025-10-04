// components/record/game-header.tsx
import { useGameStore } from "@/store/record/game.store";
import { useMovesStore } from "@/store/record/moves.store";
import { useMrXAuthStore } from "@/store/record/mrx-auth.store";
import React from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export function GameHeader() {
  const { currentRound, endGame, resetAll } = useGameStore();
  const { revealRounds, clearLog } = useMovesStore();
  const { clearPin } = useMrXAuthStore();

  const getNextRevealRound = () => {
    return revealRounds.find((r) => r > currentRound) || null;
  };

  const nextReveal = getNextRevealRound();
  const roundsUntilReveal = nextReveal ? nextReveal - currentRound : null;

  const handleEndGame = () => {
    Alert.alert("End Game", "Who won the game?", [
      {
        text: "Detectives",
        onPress: () => endGame("detectives"),
      },
      {
        text: "Mr. X",
        onPress: () => endGame("mrX"),
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  const handleReset = () => {
    Alert.alert(
      "Reset Game",
      "This will clear all game data and return to setup. Continue?",
      [
        {
          text: "Yes, Reset",
          style: "destructive",
          onPress: () => {
            resetAll();
            clearLog();
            clearPin();
            // Navigation to setup would happen here
          },
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ]
    );
  };

  const progressPercentage = (currentRound / 24) * 100;

  return (
    <View style={styles.container}>
      {/* Round Progress */}
      <View style={styles.roundSection}>
        <Text style={styles.roundText}>Round {currentRound} / 24</Text>
        <View style={styles.progressBarContainer}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${progressPercentage}%` },
            ]}
          />
        </View>
      </View>

      {/* Reveal Indicator */}
      {nextReveal && (
        <View style={styles.revealSection}>
          <Text style={styles.revealLabel}>Next Mr. X Reveal:</Text>
          <Text style={styles.revealText}>
            Round {nextReveal} ({roundsUntilReveal} round
            {roundsUntilReveal !== 1 ? "s" : ""} away)
          </Text>
        </View>
      )}

      {revealRounds.includes(currentRound) && (
        <View style={styles.revealNowBanner}>
          <Text style={styles.revealNowText}>⭐ REVEAL ROUND ⭐</Text>
        </View>
      )}

      {/* Controls */}
      <View style={styles.controlsSection}>
        <TouchableOpacity style={styles.controlButton} onPress={handleEndGame}>
          <Text style={styles.controlButtonText}>End Game</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlButton, styles.resetButton]}
          onPress={handleReset}
        >
          <Text style={[styles.controlButtonText, styles.resetButtonText]}>
            Reset
          </Text>
        </TouchableOpacity>
      </View>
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
  roundSection: {
    marginBottom: 12,
  },
  roundText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#e0e0e0",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#4CAF50",
  },
  revealSection: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: "#fff3e0",
    borderRadius: 8,
  },
  revealLabel: {
    fontSize: 12,
    color: "#e65100",
    fontWeight: "600",
  },
  revealText: {
    fontSize: 14,
    color: "#e65100",
    fontWeight: "bold",
    marginTop: 2,
  },
  revealNowBanner: {
    backgroundColor: "#ffd54f",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: "center",
  },
  revealNowText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#f57f17",
  },
  controlsSection: {
    flexDirection: "row",
    gap: 12,
  },
  controlButton: {
    flex: 1,
    backgroundColor: "#2196F3",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  resetButton: {
    backgroundColor: "#ffebee",
  },
  controlButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
  resetButtonText: {
    color: "#c62828",
  },
});
