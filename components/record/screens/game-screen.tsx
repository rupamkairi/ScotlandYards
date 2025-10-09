// components/record/game-screen.tsx
import { TextButton } from "@/components/ui/text-button";
import { useGameStore } from "@/store/record/game.store";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { GameHeader } from "../game-logic/game-header";
import { GameOverModal } from "../game-logic/game-over-modal";
import { MoveHistory } from "../game-logic/move-history";
import { MoveInput } from "../game-logic/move-input";
import { PlayerDashboard } from "../game-logic/player-dashboard";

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

      {
        <View style={styles.devToolbar}>
          {/* Save current state button */}
          <TextButton
            title="💾 Log State"
            onPress={() => {
              // serializeGameState();
              alert("State logged to console. Check your dev tools!");
            }}
            style={styles.devButton}
          />

          {/* 
            Load state button - You'll need to paste your JSON here
            For testing, you can import a JSON file or paste directly
          */}
          <TextButton
            title="📂 Load Test State"
            onPress={() => {
              // hydrateGameState(testState as any);
              alert("Test state loaded!");
            }}
            style={styles.devButton}
          />
        </View>
      }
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
  devToolbar: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "rgba(255, 0, 0, 0.1)",
    padding: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "red",
  },

  devButton: {
    flex: 1,
    marginHorizontal: 5,
    backgroundColor: "#ff6b6b",
  },
});
