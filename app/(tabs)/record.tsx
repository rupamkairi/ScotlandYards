// app/(tabs)/index.tsx or your HomeScreen file
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import ParallaxScrollView from "@/components/parallax-scroll-view";
import { GameScreen } from "@/components/record/screens/game-screen";
import { SetupScreen } from "@/components/record/screens/setup-screen";
import { useGameStore } from "@/store/record/game.store";

export default function HomeScreen() {
  const { gameStatus } = useGameStore();
  const [showSetup, setShowSetup] = useState(true);

  useEffect(() => {
    // Sync local state with store
    if (gameStatus === "active" || gameStatus === "finished") {
      setShowSetup(false);
    } else {
      setShowSetup(true);
    }
  }, [gameStatus]);

  const handleSetupComplete = () => {
    setShowSetup(false);
  };

  // const handleBackToSetup = () => {
  //   resetAll();
  //   setShowSetup(true);
  // };

  // If game is in setup or no game exists
  if (showSetup || gameStatus === "setup") {
    return (
      <ParallaxScrollView
        headerBackgroundColor={{ light: "#A1CEDC", dark: "#1D3D47" }}
        headerImage={
          <Image
            source={require("@/assets/images/partial-react-logo.png")}
            style={styles.reactLogo}
          />
        }
      >
        <SetupScreen onSetupComplete={handleSetupComplete} />
      </ParallaxScrollView>
    );
  }

  // If game is active or finished
  return (
    <View style={styles.gameContainer}>
      <GameScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: "absolute",
  },
  gameContainer: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
});
