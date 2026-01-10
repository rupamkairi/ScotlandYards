import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { londonBoard } from "../data/board";
import { Move, Player } from "../types";

type BoardVisualizationProps = {
  players: Player[];
  moves?: Move[];
  selectedStation?: number | null;
  onStationSelect?: (stationId: number) => void;
  showMrXLocation?: boolean;
  currentRound?: number;
  highlightedStations?: number[];
  highlightedRoutes?: { from: number; to: number; transport: string }[];
};

const BoardVisualization: React.FC<BoardVisualizationProps> = ({
  players,
  moves = [],
  selectedStation,
  onStationSelect,
  showMrXLocation = false,
  currentRound = 0,
  highlightedStations = [],
  highlightedRoutes = [],
}) => {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [lastOffset, setLastOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredStation, setHoveredStation] = useState<number | null>(null);

  const pan = useRef(new Animated.ValueXY()).current;
  const scaleValue = useRef(new Animated.Value(1)).current;

  const { width, height } = Dimensions.get("window");
  const boardWidth = 800;
  const boardHeight = 600;

  useEffect(() => {
    // Auto-fit board to screen
    const scaleX = width / boardWidth;
    const scaleY = height / boardHeight;
    const autoScale = Math.min(scaleX, scaleY) * 0.9;
    setScale(autoScale);
  }, [width, height]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsDragging(true);
        setLastOffset(offset);
      },
      onPanResponderMove: (evt, gestureState) => {
        const newOffset = {
          x: lastOffset.x + gestureState.dx,
          y: lastOffset.y + gestureState.dy,
        };
        setOffset(newOffset);
        pan.setValue(newOffset);
      },
      onPanResponderRelease: () => {
        setIsDragging(false);
      },
    })
  ).current;

  const handleStationPress = (stationId: number) => {
    if (onStationSelect && !isDragging) {
      onStationSelect(stationId);
    }
  };

  const getPlayerPosition = (stationId: number) => {
    const station = londonBoard.stations[stationId];
    if (!station) return { x: 0, y: 0 };

    return {
      x: station.x * scale + offset.x,
      y: station.y * scale + offset.y,
    };
  };

  const renderStation = (stationId: number) => {
    const station = londonBoard.stations[stationId];
    if (!station) return null;

    const playersAtStation = players.filter(
      (p) => p.currentStation === stationId
    );
    const isHighlighted = highlightedStations.includes(stationId);
    const isSelected = selectedStation === stationId;
    const isHovered = hoveredStation === stationId;

    const x = station.x * scale + offset.x;
    const y = station.y * scale + offset.y;

    return (
      <TouchableOpacity
        key={stationId}
        style={[
          styles.station,
          {
            left: x - 15,
            top: y - 15,
            width: 30,
            height: 30,
          },
          isHighlighted && styles.highlightedStation,
          isSelected && styles.selectedStation,
          isHovered && styles.hoveredStation,
        ]}
        onPress={() => handleStationPress(stationId)}
        onPressIn={() => setHoveredStation(stationId)}
        onPressOut={() => setHoveredStation(null)}
      >
        <Text style={styles.stationNumber}>{stationId}</Text>

        {playersAtStation.length > 0 && (
          <View style={styles.playerMarkers}>
            {playersAtStation.slice(0, 3).map((player, index) => (
              <View
                key={player.id}
                style={[
                  styles.playerMarker,
                  {
                    backgroundColor: player.color || "#ccc",
                    left: index * 8,
                    top: -index * 8,
                  },
                ]}
              >
                <Text style={styles.playerMarkerText}>
                  {player.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            ))}
            {playersAtStation.length > 3 && (
              <View style={[styles.morePlayersMarker, { left: 24, top: -24 }]}>
                <Text style={styles.morePlayersText}>
                  +{playersAtStation.length - 3}
                </Text>
              </View>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderRoute = (from: number, to: number, transport: string) => {
    const fromStation = londonBoard.stations[from];
    const toStation = londonBoard.stations[to];

    if (!fromStation || !toStation) return null;

    const x1 = fromStation.x * scale + offset.x;
    const y1 = fromStation.y * scale + offset.y;
    const x2 = toStation.x * scale + offset.x;
    const y2 = toStation.y * scale + offset.y;

    const routeColor =
      {
        taxi: "#FFD700",
        bus: "#4CAF50",
        underground: "#2196F3",
        water: "#FF9800",
      }[transport] || "#ccc";

    return (
      <View
        key={`${from}-${to}-${transport}`}
        style={[
          styles.route,
          {
            left: Math.min(x1, x2),
            top: Math.min(y1, y2),
            width: Math.abs(x2 - x1) || 2,
            height: Math.abs(y2 - y1) || 2,
            backgroundColor: routeColor,
          },
        ]}
      />
    );
  };

  const renderRevelationIndicator = (stationId: number, round: number) => {
    const station = londonBoard.stations[stationId];
    if (!station) return null;

    const x = station.x * scale + offset.x;
    const y = station.y * scale + offset.y;

    return (
      <View
        key={`revelation-${stationId}-${round}`}
        style={[
          styles.revelationIndicator,
          {
            left: x - 20,
            top: y - 35,
          },
        ]}
      >
        <Text style={styles.revelationText}>R{round}</Text>
      </View>
    );
  };

  const renderControls = () => (
    <View style={styles.controls}>
      <TouchableOpacity
        style={styles.controlButton}
        onPress={() => {
          const newScale = Math.min(scale * 1.2, 3);
          setScale(newScale);
          scaleValue.setValue(newScale);
        }}
      >
        <Ionicons name="zoom-in" size={20} color="#333" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.controlButton}
        onPress={() => {
          const newScale = Math.max(scale / 1.2, 0.5);
          setScale(newScale);
          scaleValue.setValue(newScale);
        }}
      >
        <Ionicons name="zoom-out" size={20} color="#333" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.controlButton}
        onPress={() => {
          setOffset({ x: 0, y: 0 });
          pan.setValue({ x: 0, y: 0 });
        }}
      >
        <Ionicons name="refresh" size={20} color="#333" />
      </TouchableOpacity>
    </View>
  );

  const renderLegend = () => (
    <View style={styles.legend}>
      <Text style={styles.legendTitle}>Transport</Text>
      <View style={styles.legendItem}>
        <View style={[styles.legendColor, { backgroundColor: "#FFD700" }]} />
        <Text style={styles.legendText}>Taxi</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendColor, { backgroundColor: "#4CAF50" }]} />
        <Text style={styles.legendText}>Bus</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendColor, { backgroundColor: "#2196F3" }]} />
        <Text style={styles.legendText}>Underground</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendColor, { backgroundColor: "#FF9800" }]} />
        <Text style={styles.legendText}>Ferry</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.boardContainer,
          {
            transform: [{ scale: scaleValue }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        {/* Render all routes */}
        {Object.entries(londonBoard.adjacencyList).forEach(
          ([stationId, connections]) => {
            return Object.entries(connections).map(
              ([transport, connectedStations]) => {
                return connectedStations.map((targetStationId) =>
                  renderRoute(parseInt(stationId), targetStationId, transport)
                );
              }
            );
          }
        )}

        {/* Render highlighted routes */}
        {highlightedRoutes.map((route) =>
          renderRoute(route.from, route.to, route.transport)
        )}

        {/* Render all stations */}
        {Object.keys(londonBoard.stations).map((stationId) =>
          renderStation(parseInt(stationId))
        )}

        {/* Render revelation indicators */}
        {moves
          .filter((move) => move.isRevealed)
          .map((move) => renderRevelationIndicator(move.toStation, move.round))}
      </Animated.View>

      {renderControls()}
      {renderLegend()}

      {selectedStation && (
        <View style={styles.selectedInfo}>
          <Text style={styles.selectedStationText}>
            Station {selectedStation}
          </Text>
          <Text style={styles.selectedDetails}>
            {londonBoard.stations[selectedStation]?.transportTypes.join(", ")}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0f8ff",
    position: "relative",
  },
  boardContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 800,
    height: 600,
  },
  station: {
    position: "absolute",
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: "#333",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  highlightedStation: {
    backgroundColor: "#fff3cd",
    borderColor: "#ffc107",
    borderWidth: 3,
  },
  selectedStation: {
    backgroundColor: "#007AFF",
    borderColor: "#0056b3",
    borderWidth: 3,
  },
  hoveredStation: {
    transform: [{ scale: 1.2 }],
    zIndex: 2,
  },
  stationNumber: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#333",
  },
  playerMarkers: {
    position: "absolute",
    top: -10,
    right: -10,
  },
  playerMarker: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  playerMarkerText: {
    color: "white",
    fontSize: 8,
    fontWeight: "bold",
  },
  morePlayersMarker: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FF3B30",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  morePlayersText: {
    color: "white",
    fontSize: 8,
    fontWeight: "bold",
  },
  route: {
    position: "absolute",
    height: 2,
    opacity: 0.6,
    zIndex: 0,
  },
  revelationIndicator: {
    position: "absolute",
    backgroundColor: "#FF3B30",
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 2,
    zIndex: 3,
  },
  revelationText: {
    color: "white",
    fontSize: 8,
    fontWeight: "bold",
  },
  controls: {
    position: "absolute",
    top: 20,
    right: 20,
    flexDirection: "column",
    backgroundColor: "white",
    borderRadius: 8,
    padding: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  controlButton: {
    padding: 8,
    margin: 2,
  },
  legend: {
    position: "absolute",
    bottom: 20,
    left: 20,
    backgroundColor: "white",
    borderRadius: 8,
    padding: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  legendTitle: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#333",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 2,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 5,
  },
  legendText: {
    fontSize: 10,
    color: "#333",
  },
  selectedInfo: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "white",
    borderRadius: 8,
    padding: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedStationText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  selectedDetails: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
});

export default BoardVisualization;
