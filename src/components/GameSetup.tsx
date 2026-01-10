import React, { useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useDatabase } from "../contexts/DatabaseContext";

interface GameSetupProps {
  onGameCreated: (gameId: number) => void;
}

const GameSetup: React.FC<GameSetupProps> = ({ onGameCreated }) => {
  const [gameName, setGameName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const { db } = useDatabase();

  const handleCreateGame = async () => {
    if (!gameName.trim() || !playerName.trim()) {
      Alert.alert("Error", "Please enter both game name and player name");
      return;
    }

    if (!db) {
      Alert.alert("Error", "Database not ready");
      return;
    }

    setIsCreating(true);
    try {
      // Create game
      const gameId = await db.createGame(gameName.trim());

      // Add Mr. X player
      await db.addPlayer(gameId, playerName.trim(), "mrx", "#FF0000");

      Alert.alert("Success", "Game created successfully!");
      onGameCreated(gameId);
    } catch (error) {
      console.error("Failed to create game:", error);
      Alert.alert("Error", "Failed to create game");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create New Game</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Game Name</Text>
        <TextInput
          style={styles.input}
          value={gameName}
          onChangeText={setGameName}
          placeholder="Enter game name"
          placeholderTextColor="#999"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Your Name (Mr. X)</Text>
        <TextInput
          style={styles.input}
          value={playerName}
          onChangeText={setPlayerName}
          placeholder="Enter your name"
          placeholderTextColor="#999"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, isCreating && styles.buttonDisabled]}
        onPress={handleCreateGame}
        disabled={isCreating}
      >
        <Text style={styles.buttonText}>
          {isCreating ? "Creating..." : "Create Game"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333",
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  buttonDisabled: {
    backgroundColor: "#ccc",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default GameSetup;
