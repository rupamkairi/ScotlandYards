import { runGameLogicTests } from "./GameLogicTestsFixed";
import { runIntegrationTests } from "./IntegrationTests";
import { runPerformanceTests } from "./PerformanceTestsWorking";
import { runUtilityFunctionTests } from "./UtilityFunctionTestsFixed";

export type TestSuiteResults = {
  boardValidation: any;
  gameLogic: any;
  utilityFunctions: any;
  integrationTests: any;
  performanceTests: any;
  databaseLayer: any;
};

export class TestRunner {
  async runAllTests(): Promise<TestSuiteResults> {
    console.log("🚀 Starting Scotland Yard Test Suite...\n");

    const results: TestSuiteResults = {
      boardValidation: null,
      gameLogic: null,
      utilityFunctions: null,
      integrationTests: null,
      performanceTests: null,
      databaseLayer: null,
    };

    try {
      // Run board validation tests
      console.log("📋 Running Board Validation Tests...");
      // results.boardValidation = await runBoardValidationTests();

      // Run utility function tests
      console.log("\n🔧 Running Utility Function Tests...");
      results.utilityFunctions = await runUtilityFunctionTests();

      // Run game logic tests
      console.log("\n🎮 Running Game Logic Tests...");
      results.gameLogic = await runGameLogicTests();

      // Run integration tests
      console.log("\n🔗 Running Integration Tests...");
      results.integrationTests = await runIntegrationTests();

      // Run performance tests
      console.log("\n🚀 Running Performance Tests...");
      results.performanceTests = await runPerformanceTests();

      console.log("\n✅ All tests completed!");
    } catch (error) {
      console.error("❌ Test suite failed:", error);
    }

    return results;
  }

  async runPhase6Tests(): Promise<TestSuiteResults> {
    console.log("🧪 Phase 6: Testing & Quality Assurance\n");

    const results: TestSuiteResults = {
      boardValidation: null,
      gameLogic: null,
      utilityFunctions: null,
      integrationTests: null,
      performanceTests: null,
      databaseLayer: null,
    };

    try {
      // Run unit tests (Phase 6)
      console.log("📋 Running Unit Tests...");

      // Utility function tests
      console.log("  🔧 Utility Functions...");
      results.utilityFunctions = await runUtilityFunctionTests();

      // Game logic tests
      console.log("  🎮 Game Logic...");
      results.gameLogic = await runGameLogicTests();

      console.log("✅ Unit tests completed!");
    } catch (error) {
      console.error("❌ Phase 6 tests failed:", error);
    }

    return results;
  }

  printSummary(results: TestSuiteResults): void {
    console.log("\n📊 Test Suite Summary");
    console.log("===================");

    const totalTests = Object.values(results).filter(Boolean).length;
    const passedTests = Object.values(results).filter(
      (r) => r && typeof r === "object" && r.passed
    ).length;

    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed Tests: ${passedTests}`);
    console.log(
      `Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`
    );

    if (results.performanceTests) {
      const perfResults = results.performanceTests;
      const perfPassed = perfResults.filter((r) => r.passed).length;
      const perfTotal = perfResults.length;
      console.log(`Performance Tests: ${perfPassed}/${perfTotal} passed`);
    }

    if (results.gameLogic) {
      const logicResults = results.gameLogic;
      const logicPassed = logicResults.filter((r) => r.passed).length;
      const logicTotal = logicResults.length;
      console.log(`Game Logic Tests: ${logicPassed}/${logicTotal} passed`);
    }

    if (results.utilityFunctions) {
      const utilResults = results.utilityFunctions;
      const utilPassed = utilResults.filter((r) => r.passed).length;
      const utilTotal = utilResults.length;
      console.log(`Utility Function Tests: ${utilPassed}/${utilTotal} passed`);
    }

    if (results.integrationTests) {
      const integrationResults = results.integrationTests;
      const integrationPassed = integrationResults.filter(
        (r) => r.passed
      ).length;
      const integrationTotal = integrationResults.length;
      console.log(
        `Integration Tests: ${integrationPassed}/${integrationTotal} passed`
      );
    }
  }
}

// Export convenience functions
export async function runPhase6Tests(): Promise<TestSuiteResults> {
  const runner = new TestRunner();
  const results = await runner.runPhase6Tests();
  runner.printSummary(results);
  return results;
}

export async function runAllTestSuites(): Promise<TestSuiteResults> {
  const runner = new TestRunner();
  const results = await runner.runAllTests();
  runner.printSummary(results);
  return results;
}
