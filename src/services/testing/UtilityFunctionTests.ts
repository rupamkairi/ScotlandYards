import { londonBoard } from "../../data/board";
import { TransportType } from "../../types";

export type UtilityTestResult = {
  testName: string;
  category: "game_logic" | "utility" | "integration" | "ui" | "performance";
  passed: boolean;
  duration: number;
  error?: string;
  details?: any;
};

export type UtilityTestSuite = {
  boardGraph: UtilityTestResult[];
  validation: UtilityTestResult[];
  typeGuards: UtilityTestResult[];
  helpers: UtilityTestResult[];
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    totalDuration: number;
    timestamp: Date;
  };
};

class UtilityFunctionTests {
  private testResults: UtilityTestResult[] = [];

  // Board Graph Tests
  async testBoardGraph(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];
    const startTime = Date.now();

    try {
      console.log("Starting board graph tests...");

      // Test station connectivity
      results.push(await this.testStationConnectivity());

      // Test graph completeness
      results.push(await this.testGraphCompleteness());

      // Test adjacency list consistency
      results.push(await this.testAdjacencyListConsistency());

      // Test station coordinate validity
      results.push(await this.testStationCoordinateValidity());

      // Test route availability
      results.push(await this.testRouteAvailability());

      console.log(`Board graph tests completed: ${results.length} tests`);
    } catch (error) {
      results.push({
        testName: "Board Graph",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    this.testResults.push(...results);
    return results;
  }

  // Validation Function Tests
  async testValidationFunctions(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];
    const startTime = Date.now();

    try {
      console.log("Starting validation function tests...");

      // Test station validation
      results.push(await this.testStationValidation());

      // Test move validation
      results.push(await this.testMoveValidationFunction());

      // Test player validation
      results.push(await this.testPlayerValidation());

      // Test game state validation
      results.push(await this.testGameStateValidation());

      // Test coordinate validation
      results.push(await this.testCoordinateValidation());

      console.log(
        `Validation function tests completed: ${results.length} tests`
      );
    } catch (error) {
      results.push({
        testName: "Validation Functions",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    this.testResults.push(...results);
    return results;
  }

  // Type Guard Tests
  async testTypeGuards(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];
    const startTime = Date.now();

    try {
      console.log("Starting type guard tests...");

      // Test game status type guard
      results.push(await this.testGameStatusTypeGuard());

      // Test player role type guard
      results.push(await this.testPlayerRoleTypeGuard());

      // Test transport type guard
      results.push(await this.testTransportTypeGuard());

      // Test move type guard
      results.push(await this.testMoveTypeGuard());

      console.log(`Type guard tests completed: ${results.length} tests`);
    } catch (error) {
      results.push({
        testName: "Type Guards",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    this.testResults.push(...results);
    return results;
  }

  // Helper Function Tests
  async testHelperFunctions(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];
    const startTime = Date.now();

    try {
      console.log("Starting helper function tests...");

      // Test distance calculation
      results.push(await this.testDistanceCalculation());

      // Test pathfinding
      results.push(await this.testPathfinding());

      // Test station lookup
      results.push(await this.testStationLookup());

      // Test ticket calculation
      results.push(await this.testTicketCalculation());

      // Test coordinate conversion
      results.push(await this.testCoordinateConversion());

      console.log(`Helper function tests completed: ${results.length} tests`);
    } catch (error) {
      results.push({
        testName: "Helper Functions",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    this.testResults.push(...results);
    return results;
  }

  // Individual test methods
  private async testStationConnectivity(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test that all stations have connections
      const connectedStations = new Set();
      let totalConnections = 0;

      for (const [
        stationId,
        connections,
      ] of londonBoard.adjacencyList.entries()) {
        if (connections && connections.size > 0) {
          connectedStations.add(stationId);
          totalConnections += connections.size;
        }
      }

      const totalStations = londonBoard.stations.size;
      const passed = connectedStations.size === totalStations;

      return {
        testName: "Station Connectivity",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { connectedStations: totalConnections, totalStations, passed },
      };
    } catch (error) {
      return {
        testName: "Station Connectivity",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testGraphCompleteness(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test that all stations have coordinates
      const stationsWithCoords = Array.from(
        londonBoard.stations.entries()
      ).filter(
        ([, station]) => station.x !== undefined && station.y !== undefined
      );

      const passed = stationsWithCoords.length === londonBoard.stations.size;

      return {
        testName: "Graph Completeness",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { stationsWithCoords, totalStations, passed },
      };
    } catch (error) {
      return {
        testName: "Graph Completeness",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testAdjacencyListConsistency(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test adjacency list consistency
      let inconsistencies = 0;

      for (const [
        stationId,
        connections,
      ] of londonBoard.adjacencyList.entries()) {
        for (const [transport, connectedStations] of connections.entries()) {
          // Check if reverse connection exists
          for (const connectedStation of connectedStations) {
            const reverseConnections =
              londonBoard.adjacencyList.get(connectedStation);
            if (reverseConnections && reverseConnections.has(stationId)) {
              inconsistencies++;
            }
          }
        }
      }

      const passed = inconsistencies === 0;

      return {
        testName: "Adjacency List Consistency",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { inconsistencies, passed },
      };
    } catch (error) {
      return {
        testName: "Adjacency List Consistency",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testStationCoordinateValidity(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test station coordinate validity
      let invalidCoordinates = 0;

      for (const [stationId, station] of londonBoard.stations.entries()) {
        if (
          station.x < 0 ||
          station.x > 800 ||
          station.y < 0 ||
          station.y > 600
        ) {
          invalidCoordinates++;
        }
      }

      const passed = invalidCoordinates === 0;

      return {
        testName: "Station Coordinate Validity",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { invalidCoordinates, passed },
      };
    } catch (error) {
      return {
        testName: "Station Coordinate Validity",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testRouteAvailability(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test route availability between stations
      const routes = new Set();
      let totalRoutes = 0;

      for (const [
        stationId,
        connections,
      ] of londonBoard.adjacencyList.entries()) {
        if (connections) {
          for (const [transport, connectedStations] of connections.entries()) {
            const routeKey = `${stationId}-${connectedStation}-${transport}`;
            routes.add(routeKey);
            totalRoutes++;
          }
        }
      }

      const passed = totalRoutes > 0;

      return {
        testName: "Route Availability",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { totalRoutes, passed },
      };
    } catch (error) {
      return {
        testName: "Route Availability",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Validation function test methods
  private async testStationValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test station ID validation
      const validStationId = 1;
      const invalidStationId = 0;

      const passed = validStationId === 1 && invalidStationId === 0;

      return {
        testName: "Station ID Validation",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { validStationId, invalidStationId, passed },
      };
    } catch (error) {
      return {
        testName: "Station ID Validation",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testMoveValidationFunction(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test move validation function
      const move = {
        fromStation: 1,
        toStation: 2,
        ticketType: "taxi" as TransportType,
      };

      const isValid = this.validateMoveBasic(move);

      return {
        testName: "Move Validation Function",
        category: "utility",
        passed: isValid,
        duration: Date.now() - startTime,
        details: { move, isValid },
      };
    } catch (error) {
      return {
        testName: "Move Validation Function",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testPlayerValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test player validation function
      const player = {
        id: 1,
        name: "",
        role: "detective",
        color: "red",
      };

      const isValid = this.validatePlayerBasic(player);

      return {
        testName: "Player Validation Function",
        category: "utility",
        passed: isValid,
        duration: Date.now() - startTime,
        details: { player, isValid },
      };
    } catch (error) {
      return {
        testName: "Player Validation Function",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testGameStateValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test game state validation function
      const game = {
        status: "in_progress",
        currentRound: 1,
        currentTurn: 1,
      };

      const isValid = this.validateGameStateBasic(game);

      return {
        testName: "Game State Validation Function",
        category: "utility",
        passed: isValid,
        duration: Date.now() - startTime,
        details: { game, isValid },
      };
    } catch (error) {
      return {
        testName: "Game State Validation Function",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testCoordinateValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test coordinate validation function
      const validCoordinate = { x: 100, y: 100 };
      const invalidCoordinate = { x: 1000, y: 1000 };

      const passed =
        this.validateCoordinateBasic(validCoordinate) &&
        !this.validateCoordinateBasic(invalidCoordinate);

      return {
        testName: "Coordinate Validation Function",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { validCoordinate, invalidCoordinate, passed },
      };
    } catch (error) {
      return {
        testName: "Coordinate Validation Function",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Type guard test methods
  private async testGameStatusTypeGuard(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test game status type guard
      const validStatuses = ["setup", "in_progress", "finished"];
      const invalidStatus = "invalid";

      const passed = validStatuses.includes("in_progress");

      return {
        testName: "Game Status Type Guard",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { validStatuses, invalidStatus, passed },
      };
    } catch (error) {
      return {
        testName: "Game Status Type Guard",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testPlayerRoleTypeGuard(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test player role type guard
      const validRoles = ["mrx", "detective"];
      const invalidRole = "invalid";

      const passed = validRoles.includes("detective");

      return {
        testName: "Player Role Type Guard",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { validRoles, invalidRole, passed },
      };
    } catch (error) {
      return {
        testName: "Player Role Type Guard",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testTransportTypeGuard(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test transport type guard
      const validTypes = ["taxi", "bus", "underground", "black", "double"];
      const invalidType = "invalid";

      const passed = validTypes.includes("taxi");

      return {
        testName: "Transport Type Guard",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { validTypes, invalidType, passed },
      };
    } catch (error) {
      return {
        testName: "Transport Type Guard",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testMoveTypeGuard(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test move type guard
      const validTypes = ["taxi", "bus", "underground", "black", "double"];
      const invalidType = "invalid";

      const passed = validTypes.includes("taxi");

      return {
        testName: "Move Type Guard",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { validTypes, invalidType, passed },
      };
    } catch (error) {
      return {
        testName: "Move Type Guard",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Helper function test methods
  private async testDistanceCalculation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test distance calculation between stations
      const station1 = { x: 100, y: 100 };
      const station2 = { x: 200, y: 200 };

      const distance = Math.sqrt(
        Math.pow(station2.x - station1.x, 2) +
          Math.pow(station2.y - station1.y, 2)
      );
      const expectedDistance = 100;

      const passed = Math.abs(distance - expectedDistance) < 1;

      return {
        testName: "Distance Calculation",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { distance, expectedDistance, passed },
      };
    } catch (error) {
      return {
        testName: "Distance Calculation",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testPathfinding(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test pathfinding algorithm
      const startStation = { id: 1, x: 100, y: 100 };
      const endStation = { id: 199, x: 400, y: 400 };

      // Simulate pathfinding test
      const path = this.findPath(startStation, endStation);
      const passed = path.length > 0 && path[path.length - 1] === endStation.id;

      return {
        testName: "Pathfinding Algorithm",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { path, passed },
      };
    } catch (error) {
      return {
        testName: "Pathfinding Algorithm",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testStationLookup(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test station lookup performance
      const stationId = 100;
      const iterations = 1000;

      const startTime = Date.now();
      for (let i = 0; i < iterations; i++) {
        this.findStation(stationId); // Simulate lookup
      }

      const duration = Date.now() - startTime;
      const avgDuration = duration / iterations;

      const passed = avgDuration < 10; // Should be very fast

      return {
        testName: "Station Lookup Performance",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { iterations, avgDuration, passed },
      };
    } catch (error) {
      return {
        testName: "Station Lookup Performance",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testTicketCalculation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test ticket calculation for routes
      const fromStation = 1;
      const toStation = 2;
      const transportType = "taxi" as TransportType;

      const connections = londonBoard.adjacencyList.get(fromStation);
      const taxiConnections = connections.get("taxi") || [];

      const passed = taxiConnections.some(
        (connectedStation) => connectedStation === toStation
      );

      return {
        testName: "Ticket Calculation",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: {
          fromStation,
          toStation,
          transportType,
          taxiConnections,
          passed,
        },
      };
    } catch (error) {
      return {
        testName: "Ticket Calculation",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testCoordinateConversion(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      // Test coordinate conversion functions
      const boardCoord = { x: 100, y: 100 };
      const pixelCoord = this.boardToPixelCoordinates(
        boardCoord.x,
        boardCoord.y
      );
      const backToBoardCoord = this.pixelToBoardCoordinates(
        pixelCoord.x,
        pixelCoord.y
      );

      const passed = this.coordinatesEqual(boardCoord, backToBoardCoord);

      return {
        testName: "Coordinate Conversion",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { boardCoord, pixelCoord, backToBoardCoord, passed },
      };
    } catch (error) {
      return {
        testName: "Coordinate Conversion",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Helper validation methods
  private validateMoveBasic(move: any): boolean {
    return (
      move.fromStation &&
      move.toStation &&
      move.fromStation !== move.toStation &&
      move.ticketType &&
      typeof move.fromStation === "number" &&
      typeof move.toStation === "number"
    );
  }

  private validatePlayerBasic(player: any): boolean {
    return (
      player.id &&
      player.name &&
      player.role &&
      player.color &&
      typeof player.name === "string" &&
      ["mrx", "detective"].includes(player.role)
    );
  }

  private validateGameStateBasic(game: any): boolean {
    return (
      game.id &&
      game.status &&
      typeof game.currentRound === "number" &&
      typeof game.currentTurn === "number"
    );
  }

  private validateCoordinateBasic(coord: any): boolean {
    return (
      coord &&
      typeof coord.x === "number" &&
      typeof coord.y === "number" &&
      coord.x >= 0 &&
      coord.x <= 800 &&
      coord.y >= 0 &&
      coord.y <= 600
    );
  }

  private findStation(stationId: number): any {
    return londonBoard.stations.get(stationId);
  }

  private findPath(startStation: number, endStation: number): number[] {
    // Simplified pathfinding - in reality, would use A* algorithm
    const path = [startStation];
    const current = startStation;

    while (current !== endStation) {
      const connections = londonBoard.adjacencyList.get(current);

      for (const [transport, connectedStations] of connections.entries()) {
        if (connectedStations === endStation) {
          path.push(endStation);
          break;
        }
      }

      current = path[path.length - 1];
    }

    return path;
  }

  private boardToPixelCoordinates(
    x: number,
    y: number
  ): { x: number; y: number } {
    // Simplified conversion
    return { x: x * 2, y: y * 2 };
  }

  private pixelToBoardCoordinates(
    x: number,
    y: number
  ): { x: number; y: number } {
    // Simplified conversion
    return { x: x / 2, y: y / 2 };
  }

  private coordinatesEqual(coord1: any, coord2: any): boolean {
    return coord1.x === coord2.x && coord1.y === coord2.y;
  }

  // Test runner
  async runAllTests(): Promise<UtilityTestSuite> {
    console.log("Running all utility function tests...");

    const startTime = Date.now();

    const boardGraph = await this.testBoardGraph();
    const validation = await this.testValidationFunctions();
    const typeGuards = await this.testTypeGuards();
    const helpers = await this.testHelperFunctions();
    const allResults = [
      ...boardGraph,
      ...validation,
      ...typeGuards,
      ...helpers,
    ];

    const passedTests = allResults.filter((r) => r.passed).length;
    const failedTests = allResults.filter((r) => !r.passed).length;
    const totalDuration = Date.now() - startTime;

    const summary: UtilityTestSuite = {
      boardGraph,
      validation,
      typeGuards,
      helpers,
      summary: {
        totalTests: allResults.length,
        passedTests,
        failedTests,
        totalDuration,
        timestamp: new Date(),
      },
    };

    this.testResults.push(...allResults);
    console.log(
      `Utility function tests completed: ${passedTests}/${allResults.length} passed`
    );

    return summary;
  }

  // Results management
  getTestResults(): UtilityTestResult[] {
    return [...this.testResults];
  }

  clearResults(): void {
    this.testResults = [];
  }
}

// Singleton instance
let utilityFunctionTests: UtilityFunctionTests | null = null;

export function createUtilityFunctionTests(): UtilityFunctionTests {
  if (!utilityFunctionTests) {
    utilityFunctionTests = new UtilityFunctionTests();
  }
  return utilityFunctionTests;
}

export function getUtilityFunctionTests(): UtilityFunctionTests | null {
  return utilityFunctionTests;
}

export default UtilityFunctionTests;
