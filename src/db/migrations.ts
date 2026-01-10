import * as SQLite from "expo-sqlite";

export interface Migration {
  version: number;
  name: string;
  up: (db: SQLite.SQLiteDatabase) => Promise<void>;
  down: (db: SQLite.SQLiteDatabase) => Promise<void>;
}

/**
 * Database migration system
 */
export class MigrationManager {
  private migrations: Migration[] = [];
  private db: SQLite.SQLiteDatabase;

  constructor(db: SQLite.SQLiteDatabase) {
    this.db = db;
  }

  /**
   * Register a migration
   */
  addMigration(migration: Migration): void {
    this.migrations.push(migration);
    this.migrations.sort((a, b) => a.version - b.version);
  }

  /**
   * Get current database version
   */
  async getCurrentVersion(): Promise<number> {
    try {
      const result = await this.db.getFirstAsync<{
        version: number;
      }>("SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1");
      return result?.version || 0;
    } catch {
      // Table doesn't exist, return 0
      return 0;
    }
  }

  /**
   * Create migrations table if it doesn't exist
   */
  private async createMigrationsTable(): Promise<void> {
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      )
    `);
  }

  /**
   * Apply pending migrations
   */
  async migrate(): Promise<void> {
    await this.createMigrationsTable();

    const currentVersion = await this.getCurrentVersion();
    const pendingMigrations = this.migrations.filter(
      (m) => m.version > currentVersion
    );

    if (pendingMigrations.length === 0) {
      console.log("✅ Database is up to date");
      return;
    }

    console.log(`🔄 Applying ${pendingMigrations.length} migrations...`);

    for (const migration of pendingMigrations) {
      try {
        console.log(
          `  → Applying migration ${migration.version}: ${migration.name}`
        );

        // Start transaction
        await this.db.execAsync("BEGIN TRANSACTION");

        try {
          await migration.up(this.db);

          // Record migration
          await this.db.runAsync(
            "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
            [migration.version, migration.name, new Date().toISOString()]
          );

          await this.db.execAsync("COMMIT");
          console.log(
            `  ✅ Migration ${migration.version} applied successfully`
          );
        } catch (error) {
          await this.db.execAsync("ROLLBACK");
          throw error;
        }
      } catch (error) {
        console.error(`  ❌ Migration ${migration.version} failed:`, error);
        throw error;
      }
    }

    console.log("✅ All migrations applied successfully");
  }

  /**
   * Rollback to a specific version
   */
  async rollback(targetVersion: number): Promise<void> {
    const currentVersion = await this.getCurrentVersion();

    if (targetVersion >= currentVersion) {
      console.log("⚠️  Target version is same or newer than current version");
      return;
    }

    const rollbackMigrations = this.migrations
      .filter((m) => m.version > targetVersion && m.version <= currentVersion)
      .sort((a, b) => b.version - a.version); // Reverse order for rollback

    console.log(`🔄 Rolling back ${rollbackMigrations.length} migrations...`);

    for (const migration of rollbackMigrations) {
      try {
        console.log(
          `  → Rolling back migration ${migration.version}: ${migration.name}`
        );

        await this.db.execAsync("BEGIN TRANSACTION");

        try {
          await migration.down(this.db);

          // Remove migration record
          await this.db.runAsync(
            "DELETE FROM schema_migrations WHERE version = ?",
            [migration.version]
          );

          await this.db.execAsync("COMMIT");
          console.log(
            `  ✅ Migration ${migration.version} rolled back successfully`
          );
        } catch (error) {
          await this.db.execAsync("ROLLBACK");
          throw error;
        }
      } catch (error) {
        console.error(`  ❌ Rollback ${migration.version} failed:`, error);
        throw error;
      }
    }

    console.log("✅ Rollback completed successfully");
  }
}

/**
 * Create initial database schema
 */
async function createInitialSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  // Create games table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'setup',
      current_round INTEGER NOT NULL DEFAULT 1,
      current_turn INTEGER NOT NULL DEFAULT 0,
      result TEXT,
      mrx_pin TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Create players table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      color TEXT DEFAULT '',
      current_station INTEGER,
      is_bobby INTEGER NOT NULL DEFAULT 0,
      taxi_tickets INTEGER NOT NULL DEFAULT 0,
      bus_tickets INTEGER NOT NULL DEFAULT 0,
      underground_tickets INTEGER NOT NULL DEFAULT 0,
      black_tickets INTEGER NOT NULL DEFAULT 0,
      double_tickets INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
    )
  `);

  // Create moves table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS moves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL,
      player_id INTEGER NOT NULL,
      round INTEGER NOT NULL,
      turn INTEGER NOT NULL,
      from_station INTEGER,
      to_station INTEGER NOT NULL,
      ticket_type TEXT NOT NULL,
      is_revealed INTEGER NOT NULL DEFAULT 0,
      is_double_move INTEGER NOT NULL DEFAULT 0,
      is_revelation INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
    )
  `);

  // Create revelations table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS revelations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL,
      round INTEGER NOT NULL,
      station INTEGER NOT NULL,
      revelation_type TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
    )
  `);

  // Create game_events table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS game_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
    )
  `);

  // Create indexes
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_players_game ON players (game_id)"
  );
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_moves_game ON moves (game_id)"
  );
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_moves_round ON moves (game_id, round)"
  );
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_revelations_game ON revelations (game_id)"
  );
  await db.execAsync(
    "CREATE INDEX IF NOT EXISTS idx_game_events_game ON game_events (game_id)"
  );
}

/**
 * Initialize database with migrations
 */
export async function initializeWithMigrations(): Promise<void> {
  const db = SQLite.openDatabaseSync("scotland_yard.db");
  const migrationManager = new MigrationManager(db);

  // Add initial setup migration (version 1)
  migrationManager.addMigration({
    version: 1,
    name: "initial_setup",
    up: async (db) => {
      // Create initial schema
      await createInitialSchema(db);
    },
    down: async (db) => {
      // Drop all tables
      await db.execAsync(`
        DROP TABLE IF EXISTS game_events;
        DROP TABLE IF EXISTS revelations;
        DROP TABLE IF EXISTS moves;
        DROP TABLE IF EXISTS players;
        DROP TABLE IF EXISTS games;
        DROP TABLE IF EXISTS schema_migrations;
      `);
    },
  });

  // Apply migrations
  await migrationManager.migrate();
}
