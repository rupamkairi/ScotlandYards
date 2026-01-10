import {
  runBoardValidationTests,
  validateBoardData,
} from "./tests/boardValidation.test";

/**
 * Quick test runner for development
 */
export function runTests() {
  console.log("🚀 Scotland Yard - PHASE 1 Board Validation Tests\n");

  // Run board validation tests
  runBoardValidationTests();

  // Validate board data integrity
  const isValid = validateBoardData();

  console.log("\n" + "=".repeat(50));
  console.log(
    `📊 Overall Status: ${isValid ? "✅ READY FOR PHASE 2" : "❌ ISSUES FOUND"}`
  );
  console.log("=".repeat(50));
}

// Run tests if this file is executed directly
if (typeof window === "undefined") {
  runTests();
}
