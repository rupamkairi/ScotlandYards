import * as SQLite from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const SimpleDatabaseTest: React.FC = () => {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    initializeDatabase();
  }, []);

  const initializeDatabase = async () => {
    try {
      addResult("🔌 Initializing database...");
      const database = await SQLite.openDatabaseAsync("scotland_yard_test.db");
      setDb(database);

      // Enable foreign keys
      await database.execAsync("PRAGMA foreign_keys = ON;");

      // Create test table
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS test_table (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          message TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      addResult("✅ Database initialized successfully!");
    } catch (error) {
      addResult(
        `❌ Database initialization failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const addResult = (message: string) => {
    setTestResults((prev) => [
      ...prev,
      `${new Date().toLocaleTimeString()}: ${message}`,
    ]);
  };

  const runTests = async () => {
    if (!db) {
      addResult("❌ Database not available");
      return;
    }

    setIsLoading(true);
    addResult("🚀 Starting simple database tests...");

    try {
      // Test 1: Insert a record
      addResult("📝 Inserting test record...");
      await db.runAsync("INSERT INTO test_table (message) VALUES (?)", [
        "Hello Database World!",
      ]);
      addResult("✅ Record inserted successfully");

      // Test 2: Query records
      addResult("🔍 Querying records...");
      const rows = await db.getAllAsync(
        "SELECT * FROM test_table ORDER BY id DESC LIMIT 5"
      );
      addResult(`✅ Found ${rows.length} records:`);
      rows.forEach((row: any) => {
        addResult(
          `   - ID: ${row.id}, Message: "${row.message}", Time: ${row.created_at}`
        );
      });

      // Test 3: Update a record
      addResult("✏️ Updating record...");
      await db.runAsync("UPDATE test_table SET message = ? WHERE id = ?", [
        "Updated Hello Database!",
        rows[0]?.id || 1,
      ]);
      addResult("✅ Record updated successfully");

      // Test 4: Verify update
      addResult("🔍 Verifying update...");
      const updatedRows = await db.getAllAsync(
        "SELECT * FROM test_table WHERE id = ?",
        [rows[0]?.id || 1]
      );
      if (updatedRows.length > 0) {
        addResult(`✅ Updated message: "${updatedRows[0].message}"`);
      }

      addResult("🎉 All simple tests completed successfully!");
    } catch (error) {
      addResult(
        `❌ Test failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearDatabase = async () => {
    if (!db) return;

    try {
      addResult("🗑️ Clearing database...");
      await db.runAsync("DELETE FROM test_table");
      addResult("✅ Database cleared");
    } catch (error) {
      addResult(
        `❌ Clear failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🗄️ Simple Database Test</Text>

      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>
          Database Status: {db ? "✅ Connected" : "❌ Disconnected"}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.testButton,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={runTests}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? "🔄 Running..." : "🚀 Run Tests"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={clearDatabase}
        >
          <Text style={styles.buttonText}>🗑️ Clear DB</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.resultsButton]}
          onPress={clearResults}
        >
          <Text style={styles.buttonText}>📋 Clear Log</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {testResults.map((result, index) => (
          <Text key={index} style={styles.resultText}>
            {result}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#333",
  },
  statusContainer: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  statusText: {
    fontSize: 16,
    color: "#333",
  },
  buttonContainer: {
    flexDirection: "column",
    gap: 10,
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  testButton: {
    backgroundColor: "#007AFF",
  },
  clearButton: {
    backgroundColor: "#FF9500",
  },
  resultsButton: {
    backgroundColor: "#34C759",
  },
  buttonDisabled: {
    backgroundColor: "#ccc",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  resultText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 5,
    fontFamily: "monospace",
  },
});

export default SimpleDatabaseTest;
