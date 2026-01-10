import { londonBoard } from "../../data/board";
import {
  findStationsWithinRadius,
  getAllPossibleMoves,
  getAvailableTransportTypes,
  getConnectedStations,
  getStationDistance,
  getStationNeighbors,
  isValidMove,
  stationSupportsTransport,
} from "../../utils/boardValidation";
import {
  isValidGameStatus,
  isValidPlayerRole,
  isValidStationId,
  isValidTransportType,
} from "../../utils/typeGuards";

export type UtilityTestResult = {
  testName: string;
  category: "utility" | "board" | "validation" | "type_guards";
  passed: boolean;
  duration: number;
  error?: string;
  details?: any;
};

export type UtilityTestSuite = {
  boardGraph: UtilityTestResult[];
  validationFunctions: UtilityTestResult[];
  typeGuards: UtilityTestResult[];
  helperFunctions: UtilityTestResult[];
};

export class UtilityFunctionTests {
  private testResults: UtilityTestResult[] = [];

  async runAllTests(): Promise<UtilityTestSuite> {
    console.log("🧪 Running Utility Function Tests...\n");

    const boardGraph = await this.runBoardGraphTests();
    const validationFunctions = await this.runValidationFunctionTests();
    const typeGuards = await this.runTypeGuardTests();
    const helperFunctions = await this.runHelperFunctionTests();

    return {
      boardGraph,
      validationFunctions,
      typeGuards,
      helperFunctions,
    };
  }

  private async runBoardGraphTests(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];

    // Test 1: Station count
    results.push(await this.testStationCount());

    // Test 2: Get connected stations
    results.push(await this.testGetConnectedStations());

    // Test 3: Station neighbors
    results.push(await this.testStationNeighbors());

    // Test 4: Available transport types
    results.push(await this.testAvailableTransportTypes());

    this.testResults.push(...results);
    return results;
  }

  private async testStationCount(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const expected = 199;
      const totalStations = londonBoard.stations.size;
      const passed = totalStations === expected;

      return {
        testName: "Station Count",
        category: "board",
        passed,
        duration: Date.now() - startTime,
        details: { totalStations, expected },
      };
    } catch (error) {
      return {
        testName: "Station Count",
        category: "board",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testGetConnectedStations(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const connectedStations = getConnectedStations(1, "taxi");
      const passed =
        Array.isArray(connectedStations) && connectedStations.length > 0;

      return {
        testName: "Get Connected Stations",
        category: "board",
        passed,
        duration: Date.now() - startTime,
        details: { stationId: 1, transport: "taxi", connectedStations },
      };
    } catch (error) {
      return {
        testName: "Get Connected Stations",
        category: "board",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testStationNeighbors(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const neighbors = getStationNeighbors(13);
      const passed = Array.isArray(neighbors) && neighbors.length > 0;

      return {
        testName: "Station Neighbors",
        category: "board",
        passed,
        duration: Date.now() - startTime,
        details: { stationId: 13, neighbors },
      };
    } catch (error) {
      return {
        testName: "Station Neighbors",
        category: "board",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testAvailableTransportTypes(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const transportTypes = getAvailableTransportTypes(13);
      const hasTaxi = transportTypes.includes("taxi");
      const hasBus = transportTypes.includes("bus");
      const hasUnderground = transportTypes.includes("underground");
      const passed = hasTaxi && hasBus && hasUnderground;

      return {
        testName: "Available Transport Types",
        category: "board",
        passed,
        duration: Date.now() - startTime,
        details: { stationId: 13, transportTypes },
      };
    } catch (error) {
      return {
        testName: "Available Transport Types",
        category: "board",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async runValidationFunctionTests(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];

    // Test 1: Valid move validation
    results.push(await this.testValidMoveValidation());

    // Test 2: Invalid move validation
    results.push(await this.testInvalidMoveValidation());

    // Test 3: Station transport support
    results.push(await this.testStationTransportSupport());

    this.testResults.push(...results);
    return results;
  }

  private async testValidMoveValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const result = isValidMove(1, 8, "taxi");
      const passed = result.isValid;

      return {
        testName: "Valid Move Validation",
        category: "validation",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 8, transport: "taxi", result },
      };
    } catch (error) {
      return {
        testName: "Valid Move Validation",
        category: "validation",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testInvalidMoveValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const result = isValidMove(1, 100, "taxi"); // Non-existent connection
      const passed = !result.isValid;

      return {
        testName: "Invalid Move Validation",
        category: "validation",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 100, transport: "taxi", result },
      };
    } catch (error) {
      return {
        testName: "Invalid Move Validation",
        category: "validation",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testStationTransportSupport(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const supportsUnderground = stationSupportsTransport(1, "underground");
      const passed = typeof supportsUnderground === "boolean";

      return {
        testName: "Station Transport Support",
        category: "validation",
        passed,
        duration: Date.now() - startTime,
        details: {
          stationId: 1,
          transport: "underground",
          supportsUnderground,
        },
      };
    } catch (error) {
      return {
        testName: "Station Transport Support",
        category: "validation",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async runTypeGuardTests(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];

    // Test 1: Game status validation
    results.push(await this.testGameStatusValidation());

    // Test 2: Player role validation
    results.push(await this.testPlayerRoleValidation());

    // Test 3: Station ID validation
    results.push(await this.testStationIdValidation());

    // Test 4: Transport type validation
    results.push(await this.testTransportTypeValidation());

    this.testResults.push(...results);
    return results;
  }

  private async testGameStatusValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const validStatus = isValidGameStatus("in_progress");
      const invalidStatus = isValidGameStatus("invalid");
      const passed = validStatus && !invalidStatus;

      return {
        testName: "Game Status Validation",
        category: "type_guards",
        passed,
        duration: Date.now() - startTime,
        details: { validStatus, invalidStatus },
      };
    } catch (error) {
      return {
        testName: "Game Status Validation",
        category: "type_guards",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testPlayerRoleValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const validRole = isValidPlayerRole("detective");
      const invalidRole = isValidPlayerRole("invalid");
      const passed = validRole && !invalidRole;

      return {
        testName: "Player Role Validation",
        category: "type_guards",
        passed,
        duration: Date.now() - startTime,
        details: { validRole, invalidRole },
      };
    } catch (error) {
      return {
        testName: "Player Role Validation",
        category: "type_guards",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testStationIdValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const validId = isValidStationId(1);
      const invalidId = isValidStationId(0);
      const passed = validId && !invalidId;

      return {
        testName: "Station ID Validation",
        category: "type_guards",
        passed,
        duration: Date.now() - startTime,
        details: { validId, invalidId },
      };
    } catch (error) {
      return {
        testName: "Station ID Validation",
        category: "type_guards",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testTransportTypeValidation(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const validType = isValidTransportType("taxi");
      const invalidType = isValidTransportType("invalid");
      const passed = validType && !invalidType;

      return {
        testName: "Transport Type Validation",
        category: "type_guards",
        passed,
        duration: Date.now() - startTime,
        details: { validType, invalidType },
      };
    } catch (error) {
      return {
        testName: "Transport Type Validation",
        category: "type_guards",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async runHelperFunctionTests(): Promise<UtilityTestResult[]> {
    const results: UtilityTestResult[] = [];

    // Test 1: Station distance calculation
    results.push(await this.testStationDistance());

    // Test 2: Find stations within radius
    results.push(await this.testFindStationsWithinRadius());

    // Test 3: Get all possible moves
    results.push(await this.testGetAllPossibleMoves());

    this.testResults.push(...results);
    return results;
  }

  private async testStationDistance(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const distance = getStationDistance(1, 13);
      const passed =
        typeof distance === "number" && distance > 0 && distance < Infinity;

      return {
        testName: "Station Distance Calculation",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 13, distance },
      };
    } catch (error) {
      return {
        testName: "Station Distance Calculation",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testFindStationsWithinRadius(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const nearbyStations = findStationsWithinRadius(1, 500);
      const passed = Array.isArray(nearbyStations) && nearbyStations.length > 0;

      return {
        testName: "Find Stations Within Radius",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: {
          centerStation: 1,
          radius: 500,
          count: nearbyStations.length,
        },
      };
    } catch (error) {
      return {
        testName: "Find Stations Within Radius",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testGetAllPossibleMoves(): Promise<UtilityTestResult> {
    const startTime = Date.now();

    try {
      const possibleMoves = getAllPossibleMoves(1);
      const passed = Array.isArray(possibleMoves) && possibleMoves.length > 0;

      return {
        testName: "Get All Possible Moves",
        category: "utility",
        passed,
        duration: Date.now() - startTime,
        details: { stationId: 1, moveCount: possibleMoves.length },
      };
    } catch (error) {
      return {
        testName: "Get All Possible Moves",
        category: "utility",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  getTestResults(): UtilityTestResult[] {
    return this.testResults;
  }

  printResults(): void {
    console.log("\n📊 Utility Function Test Results:");
    console.log("=====================================");

    const results = this.getTestResults();
    const passed = results.filter((r) => r.passed).length;
    const total = results.length;

    results.forEach((result) => {
      const status = result.passed ? "✅ PASS" : "❌ FAIL";
      const duration = `${result.duration}ms`;
      console.log(`${status} ${result.testName} (${duration})`);

      if (result.error) {
        console.log(`    Error: ${result.error}`);
      }

      if (result.details) {
        console.log(`    Details:`, result.details);
      }
    });

    console.log(
      `\n📈 Summary: ${passed}/${total} tests passed (${Math.round(
        (passed / total) * 100
      )}%)`
    );
  }
}

// Export a function to run tests easily
export async function runUtilityFunctionTests(): Promise<UtilityTestSuite> {
  const tests = new UtilityFunctionTests();
  const results = await tests.runAllTests();
  tests.printResults();
  return results;
}
