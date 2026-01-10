import GameSetupScreen from "@/src/components/GameSetupScreen";
import { Stack } from "expo-router";

export default function GameSetupRoute() {
  return (
    <>
      <Stack.Screen options={{ title: "Create Game", presentation: "modal" }} />
      <GameSetupScreen />
    </>
  );
}
