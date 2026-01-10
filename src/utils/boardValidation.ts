import { londonBoard } from "../data/board";
import { BoardTransportType, MoveValidation } from "../types/board";

/**
 * Get all stations connected to a given station by transport type
 */
export function getConnectedStations(
  stationId: number,
  transportType: BoardTransportType
): number[] {
  const adjacencyList = londonBoard.adjacencyList.get(stationId);
  if (!adjacencyList) {
    return [];
  }

  return adjacencyList.get(transportType) || [];
}

/**
 * Get all neighboring stations (all transport types)
 */
export function getStationNeighbors(stationId: number): number[] {
  const connections = londonBoard.connections.get(stationId);
  if (!connections) {
    return [];
  }

  // Get unique destination stations
  const neighbors = new Set<number>();
  for (const connection of connections) {
    neighbors.add(connection.to);
  }

  return Array.from(neighbors);
}

/**
 * Get all available transport types from a station
 */
export function getAvailableTransportTypes(
  stationId: number
): BoardTransportType[] {
  const adjacencyList = londonBoard.adjacencyList.get(stationId);
  if (!adjacencyList) {
    return [];
  }

  return Array.from(adjacencyList.keys());
}

/**
 * Validate if a move is legal
 */
export function isValidMove(
  from: number,
  to: number,
  transportType: BoardTransportType
): MoveValidation {
  // Check if stations exist
  const fromStation = londonBoard.stations.get(from);
  const toStation = londonBoard.stations.get(to);

  if (!fromStation) {
    return {
      isValid: false,
      reason: `Station ${from} does not exist`,
    };
  }

  if (!toStation) {
    return {
      isValid: false,
      reason: `Station ${to} does not exist`,
    };
  }

  // Check if stations are different
  if (from === to) {
    return {
      isValid: false,
      reason: "Cannot move to the same station",
    };
  }

  // Check if connection exists with specified transport type
  const connectedStations = getConnectedStations(from, transportType);
  const isValidConnection = connectedStations.includes(to);

  if (!isValidConnection) {
    const availableTypes = getAvailableTransportTypes(from);
    return {
      isValid: false,
      reason: `No ${transportType} connection from station ${from} to station ${to}`,
      availableTransportTypes: availableTypes,
    };
  }

  return {
    isValid: true,
  };
}

/**
 * Get all possible moves from a station
 */
export function getAllPossibleMoves(stationId: number): {
  to: number;
  transportType: BoardTransportType;
}[] {
  const adjacencyList = londonBoard.adjacencyList.get(stationId);
  if (!adjacencyList) {
    return [];
  }

  const moves: { to: number; transportType: BoardTransportType }[] = [];

  for (const [transportType, stations] of adjacencyList) {
    for (const toStation of stations) {
      moves.push({
        to: toStation,
        transportType: transportType,
      });
    }
  }

  return moves;
}

/**
 * Check if a station supports a specific transport type
 */
export function stationSupportsTransport(
  stationId: number,
  transportType: BoardTransportType
): boolean {
  const station = londonBoard.stations.get(stationId);
  if (!station) {
    return false;
  }

  return station.transportTypes.includes(transportType);
}

/**
 * Get distance between two stations (Manhattan distance)
 */
export function getStationDistance(
  station1Id: number,
  station2Id: number
): number {
  const station1 = londonBoard.stations.get(station1Id);
  const station2 = londonBoard.stations.get(station2Id);

  if (!station1 || !station2) {
    return Infinity;
  }

  return Math.abs(station1.x - station2.x) + Math.abs(station1.y - station2.y);
}

/**
 * Find stations within a certain radius
 */
export function findStationsWithinRadius(
  centerStationId: number,
  radius: number
): number[] {
  const centerStation = londonBoard.stations.get(centerStationId);
  if (!centerStation) {
    return [];
  }

  const stationsWithinRadius: number[] = [];

  for (const [stationId, station] of londonBoard.stations) {
    if (stationId === centerStationId) continue;

    const distance =
      Math.abs(station.x - centerStation.x) +
      Math.abs(station.y - centerStation.y);
    if (distance <= radius) {
      stationsWithinRadius.push(stationId);
    }
  }

  return stationsWithinRadius;
}
