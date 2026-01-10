import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Player, TransportType } from "../types";

type TransportSelectorProps = {
  currentPlayer: Player;
  selectedTransport: TransportType;
  onTransportSelect: (transport: TransportType) => void;
  disabled?: boolean;
  showTicketCounts?: boolean;
  availableTransports?: TransportType[];
};

const TransportSelector: React.FC<TransportSelectorProps> = ({
  currentPlayer,
  selectedTransport,
  onTransportSelect,
  disabled = false,
  showTicketCounts = true,
  availableTransports = ["taxi", "bus", "underground", "black", "double"],
}) => {
  const scaleValue = React.useRef(new Animated.Value(1)).current;

  const transportConfig = {
    taxi: {
      icon: "car",
      color: "#FFD700",
      label: "Taxi",
      description: "Move to adjacent stations",
    },
    bus: {
      icon: "bus",
      color: "#4CAF50",
      label: "Bus",
      description: "Move 2 stations away",
    },
    underground: {
      icon: "subway",
      color: "#2196F3",
      label: "Underground",
      description: "Move via underground network",
    },
    black: {
      icon: "eye-off",
      color: "#000000",
      label: "Black",
      description: "Any transport, hidden move",
    },
    double: {
      icon: "repeat",
      color: "#9C27B0",
      label: "Double",
      description: "Make two moves in one turn",
    },
  };

  const handleTransportSelect = (transport: TransportType) => {
    if (disabled) return;

    // Animate selection
    Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onTransportSelect(transport);
  };

  const getTicketCount = (transport: TransportType): number => {
    if (currentPlayer.isBobby) return Infinity; // Bobby has unlimited tickets

    const ticketKey = `${transport}Tickets` as keyof Omit<
      Player,
      | "id"
      | "gameId"
      | "name"
      | "role"
      | "color"
      | "currentStation"
      | "isBobby"
      | "createdAt"
    >;
    return currentPlayer[ticketKey] || 0;
  };

  const isTransportAvailable = (transport: TransportType): boolean => {
    if (!availableTransports.includes(transport)) return false;
    if (currentPlayer.isBobby) return true;
    return getTicketCount(transport) > 0;
  };

  const renderTransportOption = (transport: TransportType) => {
    const config = transportConfig[transport];
    const isSelected = selectedTransport === transport;
    const isAvailable = isTransportAvailable(transport);
    const ticketCount = getTicketCount(transport);

    return (
      <TouchableOpacity
        key={transport}
        style={[
          styles.transportOption,
          { borderColor: config.color },
          isSelected && styles.selectedTransport,
          !isAvailable && styles.disabledTransport,
          disabled && styles.disabledTransport,
        ]}
        onPress={() => handleTransportSelect(transport)}
        disabled={disabled || !isAvailable}
        activeOpacity={isAvailable ? 0.7 : 1}
      >
        <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
          <View style={styles.transportHeader}>
            <View
              style={[styles.iconContainer, { backgroundColor: config.color }]}
            >
              <Ionicons name={config.icon as any} size={24} color="white" />
            </View>

            <View style={styles.transportInfo}>
              <Text
                style={[
                  styles.transportLabel,
                  isSelected && styles.selectedLabel,
                  !isAvailable && styles.disabledLabel,
                ]}
              >
                {config.label}
              </Text>

              {showTicketCounts && (
                <Text
                  style={[
                    styles.ticketCount,
                    !isAvailable && styles.disabledCount,
                  ]}
                >
                  {currentPlayer.isBobby ? "∞" : ticketCount}
                </Text>
              )}
            </View>
          </View>

          <Text
            style={[
              styles.transportDescription,
              !isAvailable && styles.disabledDescription,
            ]}
          >
            {config.description}
          </Text>

          {!isAvailable && (
            <View style={styles.unavailableOverlay}>
              <Text style={styles.unavailableText}>
                {currentPlayer.isBobby ? "Not Available" : "No Tickets"}
              </Text>
            </View>
          )}

          {isSelected && (
            <View style={styles.selectionIndicator}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={config.color}
              />
            </View>
          )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const renderTransportSummary = () => {
    const availableCount = availableTransports.filter((t) =>
      isTransportAvailable(t)
    ).length;
    const totalCount = availableTransports.length;

    return (
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryText}>
          {availableCount} of {totalCount} transport types available
        </Text>

        {!currentPlayer.isBobby && (
          <View style={styles.ticketSummary}>
            <Text style={styles.ticketSummaryText}>Total Tickets:</Text>
            <View style={styles.ticketRow}>
              <Text style={styles.ticketSummaryItem}>
                🚕 {currentPlayer.taxiTickets}
              </Text>
              <Text style={styles.ticketSummaryItem}>
                🚌 {currentPlayer.busTickets}
              </Text>
              <Text style={styles.ticketSummaryItem}>
                🚇 {currentPlayer.undergroundTickets}
              </Text>
              <Text style={styles.ticketSummaryItem}>
                🎫 {currentPlayer.blackTickets}
              </Text>
              <Text style={styles.ticketSummaryItem}>
                ✌ {currentPlayer.doubleTickets}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Transport</Text>

      {renderTransportSummary()}

      <View style={styles.transportGrid}>
        {availableTransports.map(renderTransportOption)}
      </View>

      {selectedTransport && (
        <View style={styles.selectedInfo}>
          <Text style={styles.selectedTitle}>
            Selected: {transportConfig[selectedTransport].label}
          </Text>
          <Text style={styles.selectedDescription}>
            {transportConfig[selectedTransport].description}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 20,
    margin: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
    color: "#333",
  },
  summaryContainer: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
  },
  summaryText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 10,
  },
  ticketSummary: {
    alignItems: "center",
  },
  ticketSummaryText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 5,
  },
  ticketRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  ticketSummaryItem: {
    fontSize: 12,
    marginHorizontal: 5,
    color: "#333",
  },
  transportGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  transportOption: {
    width: "48%",
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: "#e0e0e0",
    position: "relative",
    minHeight: 120,
  },
  selectedTransport: {
    backgroundColor: "#f0f8ff",
    borderWidth: 3,
    shadowColor: "#007AFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  disabledTransport: {
    opacity: 0.5,
    backgroundColor: "#f5f5f5",
  },
  transportHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  transportInfo: {
    flex: 1,
  },
  transportLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  selectedLabel: {
    color: "#007AFF",
  },
  disabledLabel: {
    color: "#999",
  },
  ticketCount: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "bold",
  },
  disabledCount: {
    color: "#999",
  },
  transportDescription: {
    fontSize: 12,
    color: "#666",
    lineHeight: 16,
  },
  disabledDescription: {
    color: "#999",
  },
  unavailableOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  unavailableText: {
    fontSize: 12,
    color: "#FF3B30",
    fontWeight: "bold",
    textAlign: "center",
  },
  selectionIndicator: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  selectedInfo: {
    backgroundColor: "#e3f2fd",
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#007AFF",
    marginBottom: 5,
  },
  selectedDescription: {
    fontSize: 14,
    color: "#666",
  },
});

export default TransportSelector;
