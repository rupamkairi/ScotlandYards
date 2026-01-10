import {
  createMovementValidation,
  createRevelationSystem,
  createTurnSequence,
  createWinCondition,
  TransportType,
} from "../../services/game";
import { Player } from "../../types";

export type GameLogicTestResult = {
  testName: string;
  category: "game_logic" | "utility" | "integration" | "ui" | "performance";
  passed: boolean;
  duration: number;
  error?: string;
  details?: any;
};

export type GameLogicTestSuite = {
  moveValidation: GameLogicTestResult[];
  turnProgression: GameLogicTestResult[];
  winConditions: GameLogicTestResult[];
  revelations: GameLogicTestResult[];
};

export class GameLogicTests {
  private movementValidation = createMovementValidation();
  private turnSequence = createTurnSequence();
  private winCondition = createWinCondition();
  private revelationSystem = createRevelationSystem();
  private testResults: GameLogicTestResult[] = [];

  async runAllTests(): Promise<GameLogicTestSuite> {
    console.log("🧪 Running Game Logic Tests...\n");

    const moveValidation = await this.runMoveValidationTests();
    const turnProgression = await this.runTurnProgressionTests();
    const winConditions = await this.runWinConditionTests();
    const revelations = await this.runRevelationTests();

    return {
      moveValidation,
      turnProgression,
      winConditions,
      revelations,
    };
  }

  private async runMoveValidationTests(): Promise<GameLogicTestResult[]> {
    const results: GameLogicTestResult[] = [];

    // Test 1: Valid taxi move
    results.push(await this.testValidTaxiMove());

    // Test 2: Invalid move (same station)
    results.push(await this.testInvalidMoveSameStation());

    // Test 3: Invalid transport type
    results.push(await this.testInvalidTransportType());

    // Test 4: Move to unconnected station
    results.push(await this.testMoveToUnconnectedStation());

    this.testResults.push(...results);
    return results;
  }

  private createTestPlayer(role: "detective" | "mrx" = "detective"): Player {
    return {
      id: 1,
      gameId: 1,
      name: "Test Player",
      role,
      color: "blue",
      currentStation: 1,
      isBobby: false,
      taxiTickets: 11,
      busTickets: 8,
      undergroundTickets: 4,
      blackTickets: 0,
      doubleTickets: 0,
      createdAt: new Date().toISOString(),
    };
  }

  private async testValidTaxiMove(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const player = this.createTestPlayer();
      const allPlayers = [player];

      const result = this.movementValidation.validateMove(
        player,
        1,
        8, // Station 8 is connected to 1 by taxi
        "taxi",
        allPlayers
      );

      const passed = result.isValid;

      return {
        testName: "Valid Taxi Move",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 8, transport: "taxi", result },
      };
    } catch (error) {
      return {
        testName: "Valid Taxi Move",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testInvalidMoveSameStation(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const player = this.createTestPlayer();
      const allPlayers = [player];

      const result = this.movementValidation.validateMove(
        player,
        1,
        1, // Same station
        "taxi",
        allPlayers
      );

      const passed = !result.isValid; // Should be invalid

      return {
        testName: "Invalid Move - Same Station",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 1, transport: "taxi", result },
      };
    } catch (error) {
      return {
        testName: "Invalid Move - Same Station",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testInvalidTransportType(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const player = this.createTestPlayer();
      const allPlayers = [player];

      const result = this.movementValidation.validateMove(
        player,
        1,
        8,
        "invalid" as TransportType,
        allPlayers
      );

      const passed = !result.isValid; // Should be invalid

      return {
        testName: "Invalid Transport Type",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 8, transport: "invalid", result },
      };
    } catch (error) {
      return {
        testName: "Invalid Transport Type",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testMoveToUnconnectedStation(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const player = this.createTestPlayer();
      const allPlayers = [player];

      const result = this.movementValidation.validateMove(
        player,
        1,
        199, // Far away station
        "taxi",
        allPlayers
      );

      const passed = !result.isValid; // Should be invalid

      return {
        testName: "Move to Unconnected Station",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { from: 1, to: 199, transport: "taxi", result },
      };
    } catch (error) {
      return {
        testName: "Move to Unconnected Station",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async runTurnProgressionTests(): Promise<GameLogicTestResult[]> {
    const results: GameLogicTestResult[] = [];

    // Test 1: Basic turn progression
    results.push(await this.testBasicTurnProgression());

    // Test 2: Mr X double move
    results.push(await this.testMrXDoubleMove());

    // Test 3: Detective turn order
    results.push(await this.testDetectiveTurnOrder());

    this.testResults.push(...results);
    return results;
  }

  private async testBasicTurnProgression(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const game = {
        id: 1,
        name: "Test Game",
        status: "in_progress" as const,
        currentRound: 1,
        currentTurn: 0,
        result: null,
        mrxPin: "1234",
        notes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const players = [
        this.createTestPlayer("mrx"),
        this.createTestPlayer("detective"),
      ];

      const currentTurn = this.turnSequence.getCurrentTurn(game);
      const nextTurn = this.turnSequence.getNextTurn(currentTurn, players);

      const passed = currentTurn.isMrXTurn && !nextTurn.isMrXTurn;

      return {
        testName: "Basic Turn Progression",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { currentTurn, nextTurn },
      };
    } catch (error) {
      return {
        testName: "Basic Turn Progression",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testMrXDoubleMove(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const isDoubleMoveRound = this.turnSequence.isMrXDoubleMoveRound(2);
      const passed = isDoubleMoveRound; // Round 2 should be a double move round

      return {
        testName: "Mr X Double Move Round",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { round: 2, isDoubleMoveRound },
      };
    } catch (error) {
      return {
        testName: "Mr X Double Move Round",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testDetectiveTurnOrder(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const players = [
        this.createTestPlayer("detective"),
        { ...this.createTestPlayer("detective"), id: 2, color: "red" },
        { ...this.createTestPlayer("detective"), id: 3, color: "green" },
      ];

      const turnOrder = this.turnSequence.getDetectiveTurnOrder(players);
      const passed = turnOrder.length === 3;

      return {
        testName: "Detective Turn Order",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: {
          turnOrder: turnOrder.map((p) => ({ id: p.id, color: p.color })),
        },
      };
    } catch (error) {
      return {
        testName: "Detective Turn Order",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async runWinConditionTests(): Promise<GameLogicTestResult[]> {
    const results: GameLogicTestResult[] = [];

    // Test 1: Catch condition
    results.push(await this.testCatchCondition());

    // Test 2: Timeout condition
    results.push(await this.testTimeoutCondition());

    this.testResults.push(...results);
    return results;
  }

  private async testCatchCondition(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const players = [
        { ...this.createTestPlayer("mrx"), currentStation: 50 },
        { ...this.createTestPlayer("detective"), currentStation: 50 }, // Same station
      ];

      const isCaught = this.winCondition.checkCatchCondition(players);
      const passed = isCaught;

      return {
        testName: "Catch Condition",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: {
          players: players.map((p) => ({
            id: p.id,
            role: p.role,
            station: p.currentStation,
          })),
        },
      };
    } catch (error) {
      return {
        testName: "Catch Condition",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testTimeoutCondition(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const game = {
        id: 1,
        name: "Test Game",
        status: "in_progress" as const,
        currentRound: 22, // Final round
        currentTurn: 0,
        result: null,
        mrxPin: "1234",
        notes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const isTimeout = this.winCondition.checkTimeoutCondition(game);
      const passed = isTimeout;

      return {
        testName: "Timeout Condition",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { round: game.currentRound, isTimeout },
      };
    } catch (error) {
      return {
        testName: "Timeout Condition",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async runRevelationTests(): Promise<GameLogicTestResult[]> {
    const results: GameLogicTestResult[] = [];

    // Test 1: Mandatory revelation rounds
    results.push(await this.testMandatoryRevelationRounds());

    // Test 2: Get revelation for round
    results.push(await this.testGetRevelationForRound());

    this.testResults.push(...results);
    return results;
  }

  private async testMandatoryRevelationRounds(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      // Test that round 3 should have a mandatory revelation
      const hasRevelation = this.revelationSystem.shouldForceRevelation(3);
      const passed = hasRevelation;

      return {
        testName: "Mandatory Revelation Round",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { round: 3, hasRevelation },
      };
    } catch (error) {
      return {
        testName: "Mandatory Revelation Round",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async testGetRevelationForRound(): Promise<GameLogicTestResult> {
    const startTime = Date.now();

    try {
      const revelation = await this.revelationSystem.getRevelationForRound(
        1,
        3
      );
      const passed = revelation !== null;

      return {
        testName: "Get Revelation For Round",
        category: "game_logic",
        passed,
        duration: Date.now() - startTime,
        details: { round: 3, revelation },
      };
    } catch (error) {
      return {
        testName: "Get Revelation For Round",
        category: "game_logic",
        passed: false,
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  getTestResults(): GameLogicTestResult[] {
    return this.testResults;
  }

  printResults(): void {
    console.log("\n📊 Game Logic Test Results:");
    console.log("================================");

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
export async function runGameLogicTests(): Promise<GameLogicTestSuite> {
  const tests = new GameLogicTests();
  const results = await tests.runAllTests();
  tests.printResults();
  return results;
}
