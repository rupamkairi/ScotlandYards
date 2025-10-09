// components/record/pin-pad.tsx
import { TextButton } from "@/components/ui/text-button";
import React, { useState } from "react";
import { StyleSheet, Text, Vibration, View } from "react-native";

type PinPadMode = "setup" | "auth";

interface PinPadProps {
  mode: PinPadMode;
  onSubmit: (pin: string) => void;
  failedAttempts?: number;
  lockoutTimeRemaining?: number;
  isLocked?: boolean;
}

export function PinPad({
  mode,
  onSubmit,
  failedAttempts = 0,
  lockoutTimeRemaining = 0,
  isLocked = false,
}: PinPadProps) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [stage, setStage] = useState<"initial" | "confirm">("initial");
  const [error, setError] = useState<string | null>(null);

  const handleNumberPress = (num: number) => {
    if (isLocked) {
      Vibration.vibrate(100);
      return;
    }

    setError(null);

    if (mode === "auth") {
      if (pin.length < 4) {
        const newPin = pin + num;
        setPin(newPin);

        if (newPin.length === 4) {
          // Auto-submit on 4th digit
          setTimeout(() => {
            onSubmit(newPin);
            setPin("");
          }, 200);
        }
      }
    } else {
      // Setup mode
      if (stage === "initial") {
        if (pin.length < 4) {
          setPin(pin + num);
        }
      } else {
        if (confirmPin.length < 4) {
          setConfirmPin(confirmPin + num);
        }
      }
    }
  };

  const handleBackspace = () => {
    if (stage === "initial") {
      setPin(pin.slice(0, -1));
    } else {
      setConfirmPin(confirmPin.slice(0, -1));
    }
    setError(null);
  };

  const handleSubmit = () => {
    if (mode === "setup") {
      if (stage === "initial") {
        if (pin.length !== 4) {
          setError("PIN must be 4 digits");
          return;
        }
        setStage("confirm");
      } else {
        if (confirmPin.length !== 4) {
          setError("Please confirm your PIN");
          return;
        }
        if (pin !== confirmPin) {
          setError("PINs do not match");
          setPin("");
          setConfirmPin("");
          setStage("initial");
          Vibration.vibrate(200);
          return;
        }
        onSubmit(pin);
        // Reset after successful submit
        setPin("");
        setConfirmPin("");
        setStage("initial");
      }
    }
  };

  const renderPinDots = (value: string) => {
    return (
      <View style={styles.dotsContainer}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[styles.dot, value.length > i && styles.dotFilled]}
          />
        ))}
      </View>
    );
  };

  const renderKeypad = () => {
    const numbers = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      ["⌫", 0, "✓"],
    ];

    return (
      <View style={styles.keypad}>
        {numbers.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keypadRow}>
            {row.map((item) => {
              if (item === "⌫") {
                return (
                  <TextButton
                    key="backspace"
                    title={item.toString()}
                    variant="secondary"
                    onPress={handleBackspace}
                    disabled={isLocked}
                    buttonStyle={styles.key}
                    textStyle={styles.keyText}
                  />
                );
              }
              if (item === "✓") {
                // Only show in setup mode
                if (mode !== "setup") {
                  return <View key="empty" style={styles.key} />;
                }
                return (
                  <TextButton
                    key="submit"
                    title={item.toString()}
                    variant="primary"
                    onPress={handleSubmit}
                    disabled={isLocked}
                    buttonStyle={[styles.key, styles.keySubmit]}
                    textStyle={styles.keyText}
                  />
                );
              }
              return (
                <TextButton
                  key={item.toString()}
                  title={item.toString()}
                  variant="secondary"
                  onPress={() => handleNumberPress(item as number)}
                  disabled={isLocked}
                  buttonStyle={styles.key}
                  textStyle={styles.keyText}
                />
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  const formatLockoutTime = () => {
    const minutes = Math.floor(lockoutTimeRemaining / 60000);
    const seconds = Math.floor((lockoutTimeRemaining % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {mode === "auth"
            ? "Enter Mr. X PIN"
            : stage === "initial"
            ? "Create PIN for Mr. X"
            : "Confirm PIN"}
        </Text>

        {mode === "setup" && (
          <Text style={styles.subtitle}>
            {stage === "initial" ? "Enter a 4-digit PIN" : "Re-enter your PIN"}
          </Text>
        )}
      </View>

      {/* PIN Display */}
      {mode === "auth" ? (
        renderPinDots(pin)
      ) : (
        <>{renderPinDots(stage === "initial" ? pin : confirmPin)}</>
      )}

      {/* Error/Status Messages */}
      {isLocked && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>
            🔒 Locked: {formatLockoutTime()} remaining
          </Text>
        </View>
      )}

      {error && !isLocked && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {mode === "auth" && !isLocked && failedAttempts > 0 && (
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>
            Failed attempts: {failedAttempts}/5
          </Text>
        </View>
      )}

      {/* Keypad */}
      {renderKeypad()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
  },
  header: {
    marginBottom: 32,
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginBottom: 24,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#999",
    backgroundColor: "transparent",
  },
  dotFilled: {
    backgroundColor: "#000",
    borderColor: "#000",
  },
  keypad: {
    gap: 12,
  },
  keypadRow: {
    flexDirection: "row",
    gap: 12,
  },
  key: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  keySpecial: {
    backgroundColor: "#e0e0e0",
  },
  keySubmit: {
    backgroundColor: "#4CAF50",
  },
  keyText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  errorContainer: {
    marginTop: 12,
    marginBottom: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#ffebee",
    borderRadius: 8,
  },
  errorText: {
    color: "#c62828",
    fontSize: 14,
    textAlign: "center",
  },
  warningContainer: {
    marginTop: 12,
    marginBottom: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: "#fff3e0",
    borderRadius: 8,
  },
  warningText: {
    color: "#e65100",
    fontSize: 13,
    textAlign: "center",
  },
});
