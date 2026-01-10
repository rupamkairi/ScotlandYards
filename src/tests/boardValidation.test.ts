import { londonBoard } from "../data/board";
import {
  findStationsWithinRadius,
  getAllPossibleMoves,
  getAvailableTransportTypes,
  getConnectedStations,
  getStationDistance,
  getStationNeighbors,
  isValidMove,
  stationSupportsTransport,
} from "../utils/boardValidation";

/**
 * Test board validation utilities
 */
export function runBoardValidationTests() {
  console.log("🧪 Running Board Validation Tests...\n");

  // Test 1: Station count
  console.log("Test 1: Station Count");
  console.log(`Expected: 199 stations`);
  console.log(`Actual: ${londonBoard.stations.size} stations`);
  console.log(`✅ ${londonBoard.stations.size === 199 ? "PASS" : "FAIL"}\n`);

  // Test 2: Get connected stations
  console.log("Test 2: Get Connected Stations (Station 1, Taxi)");
  const taxiConnections = getConnectedStations(1, "taxi");
  console.log(`Station 1 taxi connections: ${taxiConnections.join(", ")}`);
  console.log(`✅ ${taxiConnections.length > 0 ? "PASS" : "FAIL"}\n`);

  // Test 3: Get station neighbors
  console.log("Test 3: Get Station Neighbors (Station 13)");
  const neighbors = getStationNeighbors(13);
  console.log(`Station 13 neighbors: ${neighbors.join(", ")}`);
  console.log(`✅ ${neighbors.length > 0 ? "PASS" : "FAIL"}\n`);

  // Test 4: Get available transport types
  console.log("Test 4: Get Available Transport Types (Station 13)");
  const transportTypes = getAvailableTransportTypes(13);
  console.log(`Station 13 transport types: ${transportTypes.join(", ")}`);
  console.log(
    `✅ ${
      transportTypes.includes("taxi") &&
      transportTypes.includes("bus") &&
      transportTypes.includes("underground")
        ? "PASS"
        : "FAIL"
    }\n`
  );

  // Test 5: Valid move validation
  console.log("Test 5: Valid Move Validation (1 → 8, Taxi)");
  const validMove = isValidMove(1, 8, "taxi");
  console.log(`Move 1 → 8 by taxi: ${validMove.isValid ? "Valid" : "Invalid"}`);
  if (!validMove.isValid) {
    console.log(`Reason: ${validMove.reason}`);
  }
  console.log(`✅ ${validMove.isValid ? "PASS" : "FAIL"}\n`);

  // Test 6: Invalid move validation
  console.log("Test 6: Invalid Move Validation (1 → 100, Taxi)");
  const invalidMove = isValidMove(1, 100, "taxi");
  console.log(
    `Move 1 → 100 by taxi: ${invalidMove.isValid ? "Valid" : "Invalid"}`
  );
  if (!invalidMove.isValid) {
    console.log(`Reason: ${invalidMove.reason}`);
  }
  console.log(`✅ ${!invalidMove.isValid ? "PASS" : "FAIL"}\n`);

  // Test 7: Get all possible moves
  console.log("Test 7: Get All Possible Moves (Station 1)");
  const possibleMoves = getAllPossibleMoves(1);
  console.log(`Station 1 possible moves: ${possibleMoves.length}`);
  console.log(
    `First few moves: ${possibleMoves
      .slice(0, 3)
      .map((m) => `${m.to}(${m.transportType})`)
      .join(", ")}`
  );
  console.log(`✅ ${possibleMoves.length > 0 ? "PASS" : "FAIL"}\n`);

  // Test 8: Station transport support
  console.log("Test 8: Station Transport Support (Station 1, Underground)");
  const supportsUnderground = stationSupportsTransport(1, "underground");
  console.log(`Station 1 supports underground: ${supportsUnderground}`);
  console.log(`✅ ${supportsUnderground ? "PASS" : "FAIL"}\n`);

  // Test 9: Station distance
  console.log("Test 9: Station Distance (1 ↔ 13)");
  const distance = getStationDistance(1, 13);
  console.log(`Distance between station 1 and 13: ${distance}`);
  console.log(`✅ ${distance > 0 && distance < Infinity ? "PASS" : "FAIL"}\n`);

  // Test 10: Find stations within radius
  console.log("Test 10: Find Stations Within Radius (Station 1, Radius 500)");
  const nearbyStations = findStationsWithinRadius(1, 500);
  console.log(
    `Stations within 500 units of station 1: ${nearbyStations.length}`
  );
  console.log(`Nearby stations: ${nearbyStations.slice(0, 5).join(", ")}`);
  console.log(`✅ ${nearbyStations.length > 0 ? "PASS" : "FAIL"}\n`);

  // Test 11: Water connections
  console.log("Test 11: Water Connections (Thames Ferry)");
  const waterConnections = getConnectedStations(108, "water");
  console.log(`Station 108 water connections: ${waterConnections.join(", ")}`);
  console.log(`✅ ${waterConnections.includes(115) ? "PASS" : "FAIL"}\n`);

  console.log("🎉 Board Validation Tests Complete!");
}

/**
 * Validate board data integrity
 */
export function validateBoardData() {
  console.log("🔍 Validating Board Data Integrity...\n");

  let issues: string[] = [];

  // Check all stations have coordinates
  for (const [id, station] of londonBoard.stations) {
    if (station.x < 0 || station.y < 0) {
      issues.push(
        `Station ${id} has invalid coordinates: (${station.x}, ${station.y})`
      );
    }
  }

  // Check all stations have at least one transport type
  for (const [id, station] of londonBoard.stations) {
    if (station.transportTypes.length === 0) {
      issues.push(`Station ${id} has no transport types`);
    }
  }

  // Check adjacency list consistency
  for (const [stationId, connections] of londonBoard.adjacencyList) {
    if (!londonBoard.stations.has(stationId)) {
      issues.push(`Adjacency list contains non-existent station: ${stationId}`);
    }

    for (const stations of connections.values()) {
      for (const connectedStation of stations) {
        if (!londonBoard.stations.has(connectedStation)) {
          issues.push(
            `Station ${stationId} connects to non-existent station: ${connectedStation}`
          );
        }
      }
    }
  }

  if (issues.length === 0) {
    console.log("✅ Board data integrity validation passed!");
  } else {
    console.log("❌ Board data integrity issues found:");
    issues.forEach((issue) => console.log(`  - ${issue}`));
  }

  return issues.length === 0;
}
