import {
  BoardGraph,
  BoardTransportType,
  Connection,
  Station,
} from "../types/board";

/**
 * Parse station data from stations.txt file
 * Format: id x,y transportTypes
 */
export function parseStations(data: string): Map<number, Station> {
  const stations = new Map<number, Station>();
  const lines = data.trim().split("\n");

  for (const line of lines) {
    if (!line.trim()) continue;

    const parts = line.trim().split(" ");
    if (parts.length < 4) continue;

    const id = parseInt(parts[0]);
    const x = parseInt(parts[1]);
    const y = parseInt(parts[2]);
    const transportTypes = parts[3]
      .split(",")
      .filter((t) => t !== "") as BoardTransportType[];

    stations.set(id, { id, x, y, transportTypes });
  }

  return stations;
}

/**
 * Parse connection data from connections.txt file
 * Format: from to transportType
 */
export function parseConnections(data: string): Connection[] {
  const connections: Connection[] = [];
  const lines = data.trim().split("\n");

  for (const line of lines) {
    if (!line.trim()) continue;

    const parts = line.trim().split(" ");
    if (parts.length < 3) continue;

    const from = parseInt(parts[0]);
    const to = parseInt(parts[1]);
    const transportType = parts[2] as BoardTransportType;

    // Normalize water connections to 'water' type
    const normalizedTransportType =
      transportType === "water" ? "water" : transportType;

    connections.push({
      from,
      to,
      transportType: normalizedTransportType,
    });
  }

  return connections;
}

/**
 * Build adjacency list from connections for efficient lookups
 */
export function buildAdjacencyList(
  connections: Connection[]
): Map<number, Map<BoardTransportType, number[]>> {
  const adjacencyList = new Map<number, Map<BoardTransportType, number[]>>();

  for (const connection of connections) {
    // Add forward connection
    if (!adjacencyList.has(connection.from)) {
      adjacencyList.set(connection.from, new Map());
    }

    const fromMap = adjacencyList.get(connection.from)!;
    if (!fromMap.has(connection.transportType)) {
      fromMap.set(connection.transportType, []);
    }
    fromMap.get(connection.transportType)!.push(connection.to);

    // Add reverse connection (connections are bidirectional)
    if (!adjacencyList.has(connection.to)) {
      adjacencyList.set(connection.to, new Map());
    }

    const toMap = adjacencyList.get(connection.to)!;
    if (!toMap.has(connection.transportType)) {
      toMap.set(connection.transportType, []);
    }
    toMap.get(connection.transportType)!.push(connection.from);
  }

  return adjacencyList;
}

/**
 * Create complete board graph from station and connection data
 */
export function createBoardGraph(
  stationsData: string,
  connectionsData: string
): BoardGraph {
  const stations = parseStations(stationsData);
  const connections = parseConnections(connectionsData);
  const adjacencyList = buildAdjacencyList(connections);

  // Group connections by station for easy access
  const connectionsByStation = new Map<number, Connection[]>();

  for (const connection of connections) {
    // Add to from station
    if (!connectionsByStation.has(connection.from)) {
      connectionsByStation.set(connection.from, []);
    }
    connectionsByStation.get(connection.from)!.push(connection);

    // Add to to station (bidirectional)
    if (!connectionsByStation.has(connection.to)) {
      connectionsByStation.set(connection.to, []);
    }
    const reverseConnection = {
      ...connection,
      from: connection.to,
      to: connection.from,
    };
    connectionsByStation.get(connection.to)!.push(reverseConnection);
  }

  return {
    stations,
    connections: connectionsByStation,
    adjacencyList,
  };
}
