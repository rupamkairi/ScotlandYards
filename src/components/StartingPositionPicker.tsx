import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { londonBoard } from "../data/board";

type Station = {
  id: number;
  name: string;
  x: number;
  y: number;
  transportTypes: string[];
};

type PositionPickerProps = {
  visible: boolean;
  selectedStation: number | null;
  onStationSelect: (stationId: number) => void;
  onClose: () => void;
  title?: string;
  excludeStations?: number[];
};

const StartingPositionPicker: React.FC<PositionPickerProps> = ({
  visible,
  selectedStation,
  onStationSelect,
  onClose,
  title = "Select Starting Position",
  excludeStations = [],
}) => {
  const [searchText, setSearchText] = useState("");
  const [filteredStations, setFilteredStations] = useState<Station[]>([]);

  useEffect(() => {
    // Convert board stations to array format
    const stations: Station[] = [];
    londonBoard.stations.forEach((station, id) => {
      stations.push({
        id,
        name: `Station ${id}`,
        x: station.x,
        y: station.y,
        transportTypes: station.transportTypes,
      });
    });

    const filtered = stations.filter(
      (station) =>
        !excludeStations.includes(station.id) &&
        station.name.toLowerCase().includes(searchText.toLowerCase())
    );

    setFilteredStations(filtered);
  }, [searchText, excludeStations]);

  const handleStationSelect = (stationId: number) => {
    onStationSelect(stationId);
    onClose();
  };

  const renderStation = ({ item }: { item: Station }) => (
    <TouchableOpacity
      style={[
        styles.stationOption,
        selectedStation === item.id && styles.selectedStation,
      ]}
      onPress={() => handleStationSelect(item.id)}
      disabled={excludeStations.includes(item.id)}
    >
      <View style={styles.stationInfo}>
        <View style={styles.stationHeader}>
          <Text style={styles.stationNumber}>{item.id}</Text>
          <Text style={styles.stationName}>{item.name}</Text>
        </View>

        <View style={styles.transportBadges}>
          {item.transportTypes.includes("taxi") && (
            <View style={[styles.badge, styles.taxiBadge]}>
              <Text style={styles.badgeText}>🚕</Text>
            </View>
          )}
          {item.transportTypes.includes("bus") && (
            <View style={[styles.badge, styles.busBadge]}>
              <Text style={styles.badgeText}>🚌</Text>
            </View>
          )}
          {item.transportTypes.includes("underground") && (
            <View style={[styles.badge, styles.undergroundBadge]}>
              <Text style={styles.badgeText}>🚇</Text>
            </View>
          )}
          {item.transportTypes.includes("water") && (
            <View style={[styles.badge, styles.ferryBadge]}>
              <Text style={styles.badgeText}>⛴</Text>
            </View>
          )}
        </View>
      </View>

      {selectedStation === item.id && (
        <View style={styles.selectedIndicator}>
          <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
        </View>
      )}

      {excludeStations.includes(item.id) && (
        <View style={styles.disabledOverlay}>
          <Text style={styles.disabledText}>Occupied</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderSectionHeader = ({ section }: { section: { title: string } }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
    </View>
  );

  const getStationSections = () => {
    const sections = [];
    const zoneSize = 50;

    for (let i = 0; i < filteredStations.length; i += zoneSize) {
      const zoneStations = filteredStations.slice(i, i + zoneSize);
      sections.push({
        title: `Zone ${Math.floor(i / zoneSize) + 1} (Stations ${
          i + 1
        }-${Math.min(i + zoneSize, filteredStations.length)})`,
        data: zoneStations,
      });
    }

    return sections;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>

          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#666" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search stations..."
              value={searchText}
              onChangeText={setSearchText}
              placeholderTextColor="#999"
            />
          </View>

          <FlatList
            sections={getStationSections()}
            renderItem={renderStation}
            renderSectionHeader={renderSectionHeader}
            keyExtractor={(item) => item.id.toString()}
            style={styles.stationList}
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={true}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 10,
    color: "#333",
  },
  stationList: {
    flex: 1,
    marginBottom: 15,
  },
  sectionHeader: {
    backgroundColor: "#f0f0f0",
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
  },
  stationOption: {
    flexDirection: "row",
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    position: "relative",
  },
  selectedStation: {
    borderColor: "#007AFF",
    borderWidth: 2,
    backgroundColor: "#f0f8ff",
  },
  stationInfo: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
  },
  stationHeader: {
    alignItems: "flex-start",
    flex: 1,
  },
  stationNumber: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#666",
    marginBottom: 2,
  },
  stationName: {
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  transportBadges: {
    flexDirection: "row",
    alignItems: "center",
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  taxiBadge: {
    backgroundColor: "#FFD700",
  },
  busBadge: {
    backgroundColor: "#4CAF50",
  },
  undergroundBadge: {
    backgroundColor: "#2196F3",
  },
  ferryBadge: {
    backgroundColor: "#FF9800",
  },
  badgeText: {
    fontSize: 12,
    color: "white",
  },
  selectedIndicator: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  disabledOverlay: {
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
  disabledText: {
    color: "#999",
    fontSize: 12,
    fontWeight: "bold",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    minWidth: 80,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#ccc",
  },
  cancelButtonText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default StartingPositionPicker;
