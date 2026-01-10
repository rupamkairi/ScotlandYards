import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SaveStatus } from "../services/save/AutoSaveService";

type SaveStatusIndicatorProps = {
  gameId: number;
  saveStatus: SaveStatus;
  lastSaveTime?: Date | null;
  onSave?: () => void;
  onShowHistory?: () => void;
  compact?: boolean; // Compact mode for inline display
};

const SaveStatusIndicator: React.FC<SaveStatusIndicatorProps> = ({
  gameId,
  saveStatus,
  lastSaveTime,
  onSave,
  onShowHistory,
  compact = false,
}) => {
  const [statusAnimation] = useState(new Animated.Value(0));
  const [pulseAnimation] = useState(new Animated.Value(1));

  useEffect(() => {
    // Animate status changes
    Animated.timing(statusAnimation, {
      toValue: saveStatus === "saving" ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Pulse when saving
    if (saveStatus === "saving") {
      const pulse = Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]);
      Animated.loop(pulse).start();
    } else {
      pulseAnimation.setValue(1);
    }
  }, [saveStatus]);

  const getStatusConfig = () => {
    switch (saveStatus) {
      case "idle":
        return {
          icon: "save-outline",
          color: "#666",
          backgroundColor: "#f0f0f0",
          text: "Saved",
        };
      case "saving":
        return {
          icon: "sync",
          color: "#007AFF",
          backgroundColor: "#e3f2fd",
          text: "Saving...",
        };
      case "success":
        return {
          icon: "checkmark-circle",
          color: "#34C759",
          backgroundColor: "#f0fff4",
          text: "Saved",
        };
      case "error":
        return {
          icon: "close-circle",
          color: "#FF3B30",
          backgroundColor: "#fff5f5",
          text: "Save Failed",
        };
      default:
        return {
          icon: "help-circle",
          color: "#999",
          backgroundColor: "#f8f9fa",
          text: "Unknown",
        };
    }
  };

  const formatLastSaveTime = () => {
    if (!lastSaveTime) return "Never saved";

    const now = new Date();
    const diff = now.getTime() - lastSaveTime.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} day${days > 1 ? "s" : ""} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    } else if (minutes > 0) {
      return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
    } else {
      return "Just now";
    }
  };

  const renderCompact = () => {
    const config = getStatusConfig();

    return (
      <View style={styles.compactContainer}>
        <Animated.View
          style={[
            styles.compactStatus,
            {
              backgroundColor: config.backgroundColor,
              transform: [{ scale: pulseAnimation }],
            },
          ]}
        >
          <Ionicons name={config.icon as any} size={16} color={config.color} />
        </Animated.View>

        <TouchableOpacity
          style={styles.compactSaveButton}
          onPress={onSave}
          disabled={saveStatus === "saving"}
        >
          <Ionicons
            name="save"
            size={16}
            color={saveStatus === "saving" ? "#ccc" : "#007AFF"}
          />
        </TouchableOpacity>
      </View>
    );
  };

  const renderFull = () => {
    const config = getStatusConfig();

    return (
      <View style={styles.fullContainer}>
        <View style={styles.statusSection}>
          <Animated.View
            style={[
              styles.statusIndicator,
              {
                backgroundColor: config.backgroundColor,
                transform: [{ scale: pulseAnimation }],
              },
            ]}
          >
            <Ionicons
              name={config.icon as any}
              size={24}
              color={config.color}
            />
          </Animated.View>

          <View style={styles.statusText}>
            <Text style={[styles.statusTextMain, { color: config.color }]}>
              {config.text}
            </Text>

            {lastSaveTime && (
              <Text style={styles.lastSaveText}>{formatLastSaveTime()}</Text>
            )}
          </View>
        </View>

        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.saveButton,
              saveStatus === "saving" && styles.disabledButton,
            ]}
            onPress={onSave}
            disabled={saveStatus === "saving"}
          >
            <Ionicons
              name="save"
              size={20}
              color={saveStatus === "saving" ? "#ccc" : "white"}
            />
            <Text style={styles.actionButtonText}>Save Now</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.historyButton]}
            onPress={onShowHistory}
          >
            <Ionicons name="time" size={20} color="white" />
            <Text style={styles.actionButtonText}>History</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.progressBar,
            {
              transform: [{ scaleX: statusAnimation }],
            },
          ]}
        >
          <View style={styles.progressBarFill} />
        </Animated.View>
      </View>
    );
  };

  return compact ? renderCompact() : renderFull();
};

const styles = StyleSheet.create({
  compactContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    backgroundColor: "white",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  compactStatus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  compactSaveButton: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: "#007AFF",
  },
  fullContainer: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 15,
    margin: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  statusIndicator: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  statusText: {
    flex: 1,
  },
  statusTextMain: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 2,
  },
  lastSaveText: {
    fontSize: 12,
    color: "#666",
  },
  actionsSection: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 100,
  },
  saveButton: {
    backgroundColor: "#007AFF",
  },
  historyButton: {
    backgroundColor: "#666",
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  actionButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
    marginLeft: 8,
  },
  progressBar: {
    height: 3,
    backgroundColor: "#e0e0e0",
    borderRadius: 1.5,
    overflow: "hidden",
    marginTop: 10,
  },
  progressBarFill: {
    height: "100%",
    width: "100%",
    backgroundColor: "#007AFF",
  },
});

export default SaveStatusIndicator;
