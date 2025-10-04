// components/record/game-screen.tsx
import { useGameStore } from "@/store/record/game.store";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { GameHeader } from "./game-header";
import { GameOverModal } from "./game-over-modal";
import { MoveHistory } from "./move-history";
import { MoveInput } from "./move-input";
import { PlayerDashboard } from "./player-dashboard";

export function GameScreen() {
  const { gameStatus } = useGameStore();

  if (gameStatus !== "active" && gameStatus !== "finished") {
    return null;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
      >
        <GameHeader />
        <PlayerDashboard />
        {gameStatus === "active" && <MoveInput />}
        <MoveHistory />
      </ScrollView>

      {gameStatus === "finished" && <GameOverModal />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
});
