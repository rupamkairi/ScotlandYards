import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { createMovementValidation } from "../services/game";
import { Move, Player, TransportType } from "../types";

type MoveEntryProps = {
  visible: boolean;
  currentPlayer: Player | null;
  onMoveSubmit: (move: Omit<Move, "id" | "createdAt">) => void;
  onClose: () => void;
  fromStation?: number;
  toStation?: number;
};

const MoveEntry: React.FC<MoveEntryProps> = ({
  visible,
  currentPlayer,
  onMoveSubmit,
  onClose,
  fromStation,
  toStation,
}) => {
  const [selectedTransport, setSelectedTransport] =
    useState<TransportType>("taxi");
  const [fromStationId, setFromStationId] = useState<number | null>(
    fromStation || null
  );
  const [toStationId, setToStationId] = useState<number | null>(
    toStation || null
  );
  const [isDoubleMove, setIsDoubleMove] = useState(false);
  const [notes, setNotes] = useState("");
  const [showStationPicker, setShowStationPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<"from" | "to">("from");

  const movementValidation = createMovementValidation();

  const transportTypes: {
    type: TransportType;
    icon: string;
    color: string;
    label: string;
  }[] = [
    { type: "taxi", icon: "car", color: "#FFD700", label: "Taxi" },
    { type: "bus", icon: "bus", color: "#4CAF50", label: "Bus" },
    {
      type: "underground",
      icon: "subway",
      color: "#2196F3",
      label: "Underground",
    },
    { type: "black", icon: "eye-off", color: "#000000", label: "Black" },
    { type: "double", icon: "repeat", color: "#9C27B0", label: "Double Move" },
  ];

  useEffect(() => {
    if (fromStation !== undefined) {
      setFromStationId(fromStation || null);
    }
    if (toStation !== undefined) {
      setToStationId(toStation || null);
    }
  }, [fromStation, toStation]);

  const validateMove = () => {
    if (!currentPlayer) {
      Alert.alert("Error", "No current player selected");
      return false;
    }

    if (!fromStationId || !toStationId) {
      Alert.alert("Error", "Please select both from and to stations");
      return false;
    }

    if (fromStationId === toStationId) {
      Alert.alert("Error", "From and to stations must be different");
      return false;
    }

    // Check if player has required tickets
    if (!currentPlayer.isBobby) {
      const hasTicket =
        currentPlayer[
          `${selectedTransport}Tickets` as keyof Omit<
            Player,
            | "id"
            | "gameId"
            | "name"
            | "role"
            | "color"
            | "currentStation"
            | "isBobby"
            | "createdAt"
          >
        ] > 0;

      if (!hasTicket) {
        Alert.alert("Error", `You don't have any ${selectedTransport} tickets`);
        return false;
      }

      // For double moves, check if player has double tickets
      if (isDoubleMove && currentPlayer.doubleTickets <= 0) {
        Alert.alert("Error", "You don't have any double move tickets");
        return false;
      }
    }

    return true;
  };

  const handleSubmit = () => {
    if (!validateMove()) return;

    const move: Omit<Move, "id" | "createdAt"> = {
      gameId: currentPlayer.gameId,
      playerId: currentPlayer.id,
      round: 0, // Will be set by game logic
      turn: 0, // Will be set by game logic
      fromStation: fromStationId,
      toStation: toStationId,
      ticketType: selectedTransport,
      isRevealed: false,
      isDoubleMove,
      isRevelation: false,
      notes: notes || null,
    };

    onMoveSubmit(move);
    handleClose();
  };

  const handleStationSelect = (stationId: number, mode: "from" | "to") => {
    if (mode === "from") {
      setFromStationId(stationId);
    } else {
      setToStationId(stationId);
    }
    setShowStationPicker(false);
  };

  const openStationPicker = (mode: "from" | "to") => {
    setPickerMode(mode);
    setShowStationPicker(true);
  };

  const renderTransportOption = (transport: {
    type: TransportType;
    icon: string;
    color: string;
    label: string;
  }) => {
    const isSelected = selectedTransport === transport.type;
    const isDisabled =
      !currentPlayer.isBobby &&
      currentPlayer[
        `${transport.type}Tickets` as keyof Omit<
          Player,
          | "id"
          | "gameId"
          | "name"
          | "role"
          | "color"
          | "currentStation"
          | "isBobby"
          | "createdAt"
        >
      ] <= 0;

    return (
      <TouchableOpacity
        key={transport.type}
        style={[
          styles.transportOption,
          { borderColor: transport.color },
          isSelected && styles.selectedTransport,
          isDisabled && styles.disabledTransport,
        ]}
        onPress={() => setSelectedTransport(transport.type)}
        disabled={isDisabled}
      >
        <Ionicons
          name={transport.icon as any}
          size={20}
          color={isSelected ? transport.color : isDisabled ? "#ccc" : "#666"}
        />
        <Text
          style={[
            styles.transportText,
            isSelected && styles.selectedTransportText,
            isDisabled && styles.disabledTransportText,
          ]}
        >
          {transport.label}
        </Text>

        {!currentPlayer.isBobby && (
          <Text style={styles.ticketCount}>
            (
            {
              currentPlayer[
                `${transport.type}Tickets` as keyof Omit<
                  Player,
                  | "id"
                  | "gameId"
                  | "name"
                  | "role"
                  | "color"
                  | "currentStation"
                  | "isBobby"
                  | "createdAt"
                >
              ]
            }
            )
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderStationSelector = (mode: "from" | "to") => (
    <View style={styles.stationSelectorContainer}>
      <Text style={styles.selectorLabel}>
        {mode === "from" ? "From Station" : "To Station"}
      </Text>

      <TouchableOpacity
        style={styles.stationSelector}
        onPress={() => openStationPicker(mode)}
      >
        <Text style={styles.selectorText}>
          {(mode === "from" ? fromStationId : toStationId) || "Select Station"}
        </Text>
        <Ionicons name="chevron-down" size={16} color="#666" />
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Record Move</Text>

          {currentPlayer && (
            <View style={styles.playerInfo}>
              <Text style={styles.currentPlayer}>{currentPlayer.name}</Text>
              <Text style={styles.playerRole}>
                {currentPlayer.role === "mrx" ? "Mr X" : "Detective"}
              </Text>
            </View>
          )}

          <View style={styles.transportSection}>
            <Text style={styles.sectionTitle}>Transport Type</Text>
            <View style={styles.transportGrid}>
              {transportTypes.map(renderTransportOption)}
            </View>
          </View>

          {renderStationSelector("from")}
          {renderStationSelector("to")}

          <View style={styles.doubleMoveSection}>
            <TouchableOpacity
              style={[
                styles.checkboxContainer,
                isDoubleMove && styles.checkboxSelected,
              ]}
              onPress={() => setIsDoubleMove(!isDoubleMove)}
            >
              <Ionicons
                name={isDoubleMove ? "checkmark-circle" : "ellipse-outline"}
                size={20}
                color={isDoubleMove ? "#007AFF" : "#666"}
              />
              <Text style={styles.checkboxLabel}>Double Move</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>Notes (Optional)</Text>
            <TextInput
              style={styles.notesInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="Add any notes about this move..."
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalButton, styles.submitButton]}
              onPress={handleSubmit}
            >
              <Text style={styles.submitButtonText}>Record Move</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Station Picker Modal */}
      {showStationPicker && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowStationPicker(false)}
        >
          <StartingPositionPicker
            visible={true}
            selectedStation={
              pickerMode === "from" ? fromStationId : toStationId
            }
            onStationSelect={(stationId) =>
              handleStationSelect(stationId, pickerMode)
            }
            onClose={() => setShowStationPicker(false)}
            title={`Select ${pickerMode === "from" ? "From" : "To"} Station`}
            excludeStations={
              pickerMode === "from" && fromStationId ? [fromStationId] : []
            }
          />
        </Modal>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 20,
    width: "95%",
    maxWidth: 500,
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  playerInfo: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
  },
  currentPlayer: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  playerRole: {
    fontSize: 14,
    color: "#666",
    marginLeft: 10,
  },
  transportSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  transportGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  transportOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#f0f0f0",
    margin: 5,
    minWidth: 120,
  },
  selectedTransport: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  disabledTransport: {
    opacity: 0.5,
  },
  transportText: {
    fontSize: 14,
    color: "#333",
    marginLeft: 8,
  },
  selectedTransportText: {
    color: "white",
    fontWeight: "bold",
  },
  disabledTransportText: {
    color: "#999",
  },
  ticketCount: {
    fontSize: 12,
    color: "#007AFF",
    fontWeight: "bold",
    marginLeft: 5,
  },
  stationSelectorContainer: {
    marginBottom: 20,
  },
  selectorLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#333",
  },
  stationSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  selectorText: {
    flex: 1,
    fontSize: 14,
    color: "#333",
  },
  doubleMoveSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#fff3cd",
    borderRadius: 8,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#f0f0f0",
  },
  checkboxSelected: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  checkboxLabel: {
    fontSize: 14,
    color: "#333",
    marginLeft: 8,
  },
  notesSection: {
    marginBottom: 20,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: "#f9f9f9",
    textAlignVertical: "top",
    minHeight: 80,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 10,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#ccc",
  },
  submitButton: {
    backgroundColor: "#007AFF",
  },
  cancelButtonText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "bold",
  },
  submitButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default MoveEntry;
