import { useNavigation } from "@react-navigation/native";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import database from "../services/database";
import { createSecurityService } from "../services/security";

type GameSetupData = {
  gameName: string;
  playerCount: number;
  mrxName: string;
  detectiveNames: string[];
  detectiveColors: string[];
};

const GameSetupScreen: React.FC = () => {
  const navigation = useNavigation();
  const securityService = createSecurityService();

  const [gameName, setGameName] = useState("");
  const [playerCount, setPlayerCount] = useState(2);
  const [mrxName, setMrxName] = useState("Mr X");
  const [detectiveNames, setDetectiveNames] = useState<string[]>(["", ""]);
  const [detectiveColors, setDetectiveColors] = useState<string[]>([
    "red",
    "blue",
  ]);
  const [isCreating, setIsCreating] = useState(false);
  const [pin, setPin] = useState("");
  const [showPinSetup, setShowPinSetup] = useState(false);

  const availableColors = [
    { name: "Red", value: "red" },
    { name: "Blue", value: "blue" },
    { name: "Green", value: "green" },
    { name: "Yellow", value: "yellow" },
    { name: "Purple", value: "purple" },
  ];

  const handlePlayerCountChange = (count: number) => {
    if (count < 2 || count > 6) return;

    setPlayerCount(count);
    const newDetectiveNames = Array(count - 1)
      .fill("")
      .map((_, i) => detectiveNames[i] || "");
    const newDetectiveColors = Array(count - 1)
      .fill("")
      .map((_, i) => detectiveColors[i] || availableColors[i].value);
    setDetectiveNames(newDetectiveNames);
    setDetectiveColors(newDetectiveColors);
  };

  const handleDetectiveNameChange = (index: number, name: string) => {
    const newNames = [...detectiveNames];
    newNames[index] = name;
    setDetectiveNames(newNames);
  };

  const handleColorChange = (index: number, color: string) => {
    const newColors = [...detectiveColors];
    newColors[index] = color;
    setDetectiveColors(newColors);
  };

  const validateSetup = (): boolean => {
    if (!gameName.trim()) {
      Alert.alert("Error", "Please enter a game name");
      return false;
    }

    if (!mrxName.trim()) {
      Alert.alert("Error", "Please enter Mr X name");
      return false;
    }

    for (let i = 0; i < detectiveNames.length; i++) {
      if (!detectiveNames[i].trim()) {
        Alert.alert("Error", `Please enter name for Detective ${i + 1}`);
        return false;
      }
    }

    // Check for duplicate names
    const allNames = [mrxName, ...detectiveNames];
    const uniqueNames = new Set(allNames);
    if (uniqueNames.size !== allNames.length) {
      Alert.alert("Error", "All player names must be unique");
      return false;
    }

    return true;
  };

  const handleCreateGame = async () => {
    if (!validateSetup()) return;

    setIsCreating(true);

    try {
      // Create game
      const gameId = await database.createGame(gameName);

      // Create PIN for Mr X
      const gamePin = await securityService.createPIN(gameId);

      // Create Mr X player
      await database.addPlayer(gameId, mrxName, "mrx", "black");

      // Create detective players
      for (let i = 0; i < detectiveNames.length; i++) {
        await database.addPlayer(
          gameId,
          detectiveNames[i],
          "detective",
          detectiveColors[i]
        );
      }

      setShowPinSetup(true);
      setPin(gamePin);

      Alert.alert(
        "Game Created Successfully!",
        `Game PIN: ${gamePin}\nSave this PIN to access Mr X features.`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error("Error creating game:", error);
      Alert.alert("Error", "Failed to create game. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const renderColorPicker = (index: number) => (
    <View style={styles.colorPickerContainer}>
      <Text style={styles.label}>Color:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {availableColors.map((color) => (
          <TouchableOpacity
            key={color.value}
            style={[
              styles.colorOption,
              { backgroundColor: color.value },
              detectiveColors[index] === color.value && styles.selectedColor,
            ]}
            onPress={() => handleColorChange(index, color.value)}
          >
            <Text style={styles.colorText}>{color.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderDetectiveSetup = (index: number) => (
    <View key={index} style={styles.detectiveCard}>
      <Text style={styles.detectiveTitle}>Detective {index + 1}</Text>

      <TextInput
        style={styles.input}
        placeholder={`Detective ${index + 1} Name`}
        value={detectiveNames[index]}
        onChangeText={(text) => handleDetectiveNameChange(index, text)}
        maxLength={20}
      />

      {renderColorPicker(index)}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>Create New Game</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Game Details</Text>

          <TextInput
            style={styles.input}
            placeholder="Game Name"
            value={gameName}
            onChangeText={setGameName}
            maxLength={50}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mr X</Text>

          <TextInput
            style={styles.input}
            placeholder="Mr X Name"
            value={mrxName}
            onChangeText={setMrxName}
            maxLength={20}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detectives</Text>

          <View style={styles.playerCountContainer}>
            <Text style={styles.label}>Number of Detectives:</Text>
            <View style={styles.counterContainer}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => handlePlayerCountChange(playerCount - 1)}
                disabled={playerCount <= 2}
              >
                <Text style={styles.counterText}>-</Text>
              </TouchableOpacity>

              <Text style={styles.counterText}>{playerCount - 1}</Text>

              <TouchableOpacity
                style={styles.counterButton}
                onPress={() => handlePlayerCountChange(playerCount + 1)}
                disabled={playerCount >= 6}
              >
                <Text style={styles.counterText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {detectiveNames.map((_, index) => renderDetectiveSetup(index))}
        </View>

        <TouchableOpacity
          style={[styles.createButton, isCreating && styles.disabledButton]}
          onPress={handleCreateGame}
          disabled={isCreating}
        >
          <Text style={styles.createButtonText}>
            {isCreating ? "Creating..." : "Create Game"}
          </Text>
        </TouchableOpacity>

        {showPinSetup && (
          <View style={styles.pinDisplay}>
            <Text style={styles.pinTitle}>Game PIN</Text>
            <Text style={styles.pinValue}>{pin}</Text>
            <Text style={styles.pinNote}>
              Save this PIN securely. It&apos;s required for Mr X features.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  section: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: "#f9f9f9",
  },
  detectiveCard: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  detectiveTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  playerCountContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginRight: 10,
    color: "#333",
  },
  counterContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    borderRadius: 6,
    padding: 4,
  },
  counterButton: {
    backgroundColor: "#007AFF",
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 5,
  },
  counterText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    minWidth: 20,
    textAlign: "center",
  },
  colorPickerContainer: {
    marginTop: 10,
  },
  colorOption: {
    width: 60,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 2,
    borderColor: "transparent",
  },
  selectedColor: {
    borderColor: "#007AFF",
    borderWidth: 3,
  },
  colorText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  createButton: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  createButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  pinDisplay: {
    backgroundColor: "#fff3cd",
    padding: 20,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
    borderWidth: 2,
    borderColor: "#ffc107",
  },
  pinTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#856404",
  },
  pinValue: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#856404",
    letterSpacing: 4,
  },
  pinNote: {
    fontSize: 14,
    textAlign: "center",
    color: "#856404",
    lineHeight: 20,
  },
});

export default GameSetupScreen;
