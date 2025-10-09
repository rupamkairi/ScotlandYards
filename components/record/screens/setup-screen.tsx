// components/record/setup-screen.tsx
import { useGameStore } from "@/store/record/game.store";
import { useMrXAuthStore } from "@/store/record/mrx-auth.store";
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
import { PinPad } from "@/components/ui/pin-pad";

interface DetectiveInput {
  name: string;
  color: string;
  startStation: string;
}

const COLORS = ["red", "blue", "green", "yellow", "purple"];

export function SetupScreen({
  onSetupComplete,
}: {
  onSetupComplete: () => void;
}) {
  const { setupGame, startGame } = useGameStore();
  const { createPin } = useMrXAuthStore();

  const [detectives, setDetectives] = useState<DetectiveInput[]>([
    { name: "", color: "red", startStation: "" },
  ]);
  const [mrXName, setMrXName] = useState("");
  const [mrXStation, setMrXStation] = useState("");
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const addDetective = () => {
    if (detectives.length >= 5) {
      Alert.alert("Maximum Detectives", "You can add up to 5 detectives only.");
      return;
    }

    const usedColors = detectives.map((d) => d.color);
    const availableColor = COLORS.find((c) => !usedColors.includes(c)) || "red";

    setDetectives([
      ...detectives,
      { name: "", color: availableColor, startStation: "" },
    ]);
  };

  const removeDetective = (index: number) => {
    if (detectives.length <= 1) {
      Alert.alert("Minimum Required", "At least 1 detective is required.");
      return;
    }
    setDetectives(detectives.filter((_, i) => i !== index));
  };

  const updateDetective = (
    index: number,
    field: keyof DetectiveInput,
    value: string
  ) => {
    const updated = [...detectives];
    updated[index][field] = value;
    setDetectives(updated);
    setErrors([]);
  };

  const validate = (): boolean => {
    const newErrors: string[] = [];

    // Validate detectives
    detectives.forEach((det, i) => {
      if (!det.name.trim()) {
        newErrors.push(`Detective ${i + 1}: Name is required`);
      }
      const station = parseInt(det.startStation);
      if (isNaN(station) || station < 1 || station > 199) {
        newErrors.push(`Detective ${i + 1}: Station must be between 1-199`);
      }
    });

    // Validate Mr. X
    if (!mrXName.trim()) {
      newErrors.push("Mr. X: Name is required");
    }
    const mrXStationNum = parseInt(mrXStation);
    if (isNaN(mrXStationNum) || mrXStationNum < 1 || mrXStationNum > 199) {
      newErrors.push("Mr. X: Station must be between 1-199");
    }

    // Check duplicate stations
    const allStations = [
      ...detectives.map((d) => parseInt(d.startStation)),
      mrXStationNum,
    ].filter((s) => !isNaN(s));

    const duplicates = allStations.filter(
      (s, i) => allStations.indexOf(s) !== i
    );
    if (duplicates.length > 0) {
      newErrors.push(
        `Duplicate starting stations detected: ${[...new Set(duplicates)].join(
          ", "
        )}`
      );
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleContinue = () => {
    if (!validate()) {
      return;
    }
    setShowPinSetup(true);
  };

  const handlePinSubmit = (pin: string) => {
    const success = createPin(pin);

    if (!success) {
      Alert.alert("Error", "Failed to create PIN. Please try again.");
      return;
    }

    // Setup game
    const detectivesSetup = detectives.map((d) => ({
      name: d.name.trim(),
      color: d.color,
      startStation: parseInt(d.startStation),
    }));

    const mrXSetup = {
      name: mrXName.trim(),
      startStation: parseInt(mrXStation),
    };

    setupGame(detectivesSetup, mrXSetup);
    startGame();

    Alert.alert("Success", "Game setup complete!", [
      { text: "Start Playing", onPress: onSetupComplete },
    ]);
  };

  if (showPinSetup) {
    return (
      <View style={styles.container}>
        <PinPad mode="setup" onSubmit={handlePinSubmit} />
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setShowPinSetup(false)}
        >
          <Text style={styles.backButtonText}>← Back to Setup</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <Text style={styles.mainTitle}>Scotland Yard Setup</Text>

      {/* Detectives Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Detectives</Text>
        {detectives.map((detective, index) => (
          <View key={index} style={styles.playerCard}>
            <Text style={styles.playerNumber}>Detective {index + 1}</Text>

            <TextInput
              style={styles.input}
              placeholder="Name"
              value={detective.name}
              onChangeText={(text) => updateDetective(index, "name", text)}
            />

            <View style={styles.colorPicker}>
              {COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    detective.color === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => updateDetective(index, "color", color)}
                />
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Starting Station (1-199)"
              keyboardType="number-pad"
              value={detective.startStation}
              onChangeText={(text) =>
                updateDetective(index, "startStation", text)
              }
            />

            {detectives.length > 1 && (
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeDetective(index)}
              >
                <Text style={styles.removeButtonText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}

        {detectives.length < 5 && (
          <TouchableOpacity style={styles.addButton} onPress={addDetective}>
            <Text style={styles.addButtonText}>+ Add Detective</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Mr. X Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mr. X</Text>
        <View style={styles.playerCard}>
          <TextInput
            style={styles.input}
            placeholder="Name"
            value={mrXName}
            onChangeText={setMrXName}
          />

          <TextInput
            style={styles.input}
            placeholder="Starting Station (1-199)"
            keyboardType="number-pad"
            value={mrXStation}
            onChangeText={setMrXStation}
          />
        </View>
      </View>

      {/* Errors */}
      {errors.length > 0 && (
        <View style={styles.errorsContainer}>
          {errors.map((error, i) => (
            <Text key={i} style={styles.errorText}>
              • {error}
            </Text>
          ))}
        </View>
      )}

      {/* Continue Button */}
      <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
        <Text style={styles.continueButtonText}>Continue to PIN Setup →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    padding: 20,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 24,
    color: "#1a1a1a",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 12,
    color: "#333",
  },
  playerCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  playerNumber: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    color: "#555",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  colorPicker: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorOptionSelected: {
    borderColor: "#000",
    borderWidth: 3,
  },
  removeButton: {
    backgroundColor: "#ffebee",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  removeButtonText: {
    color: "#c62828",
    fontWeight: "600",
  },
  addButton: {
    backgroundColor: "#e3f2fd",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  addButtonText: {
    color: "#1976d2",
    fontSize: 16,
    fontWeight: "600",
  },
  continueButton: {
    backgroundColor: "#4CAF50",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
    marginBottom: 32,
  },
  continueButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  errorsContainer: {
    backgroundColor: "#ffebee",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorText: {
    color: "#c62828",
    fontSize: 14,
    marginBottom: 4,
  },
  backButton: {
    padding: 16,
    alignItems: "center",
  },
  backButtonText: {
    color: "#1976d2",
    fontSize: 16,
  },
});
