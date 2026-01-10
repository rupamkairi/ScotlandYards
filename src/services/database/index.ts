import * as SQLite from "expo-sqlite";

// Types
export type PlayerRole = "detective" | "mrx";
export type TransportType = "taxi" | "bus" | "underground" | "black" | "double";
export type GameStatus = "setup" | "in_progress" | "finished";
export type GameResult = "mrx_won" | "detectives_won" | "draw" | null;

// Database interface
export interface Database {
  init: () => Promise<void>;
  close: () => Promise<void>;
  // Game methods
  createGame: (name: string) => Promise<number>;
  getGame: (id: number) => Promise<Game | null>;
  getAllGames: () => Promise<Game[]>;
  updateGameStatus: (
    gameId: number,
    status: GameStatus,
    result?: GameResult
  ) => Promise<void>;
  deleteGame: (id: number) => Promise<void>;
  // Player methods
  addPlayer: (
    gameId: number,
    name: string,
    role: PlayerRole,
    color?: string
  ) => Promise<number>;
  getPlayers: (gameId: number) => Promise<Player[]>;
  // Move methods
  recordMove: (move: Omit<Move, "id" | "createdAt">) => Promise<number>;
  addMove: (
    gameId: number,
    move: Omit<Move, "id" | "createdAt" | "gameId">
  ) => Promise<number>;
  getMoves: (gameId: number) => Promise<Move[]>;
  // Ticket methods
  updatePlayerTickets: (
    playerId: number,
    tickets: TicketCount
  ) => Promise<void>;
  getPlayerTickets: (playerId: number) => Promise<TicketCount>;
}

// Interfaces
export interface Game {
  id: number;
  name: string;
  status: GameStatus;
  currentRound: number;
  currentTurn: number; // 0 = Mr. X, 1-5 = Detectives
  result: GameResult | null;
  mrxPin?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Player {
  id: number;
  gameId: number;
  name: string;
  role: PlayerRole;
  color: string;
  currentStation: number | null;
  isBobby: boolean;
  tickets: TicketCount;
  createdAt: string;
}

export interface Move {
  id: number;
  gameId: number;
  playerId: number;
  round: number;
  turn: number;
  fromStation: number | null;
  toStation: number;
  ticketType: TransportType;
  isRevealed: boolean;
  isDoubleMove: boolean;
  isRevelation: boolean;
  notes: string | null;
  createdAt: string;
}

export interface TicketCount {
  taxi: number;
  bus: number;
  underground: number;
  black: number;
  double: number;
}

// SQLite database implementation
class SQLiteDatabase implements Database {
  private db: SQLite.SQLiteDatabase | null = null;

  async init(): Promise<void> {
    try {
      this.db = await SQLite.openDatabaseAsync("scotland_yard.db");
      await this.initSchema();
    } catch (error) {
      console.error("Error initializing database:", error);
      throw error;
    }
  }

  async close(): Promise<void> {
    this.db = null;
  }

  private async initSchema(): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      // Games table
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS games (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'setup',
          current_round INTEGER NOT NULL DEFAULT 1,
          current_turn INTEGER NOT NULL DEFAULT 0,
          result TEXT,
          mrx_pin TEXT,
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Players table
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS players (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          game_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          role TEXT NOT NULL,
          color TEXT,
          current_station INTEGER,
          is_bobby BOOLEAN NOT NULL DEFAULT 0,
          taxi_tickets INTEGER NOT NULL DEFAULT 0,
          bus_tickets INTEGER NOT NULL DEFAULT 0,
          underground_tickets INTEGER NOT NULL DEFAULT 0,
          black_tickets INTEGER NOT NULL DEFAULT 0,
          double_tickets INTEGER NOT NULL DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE
        );
      `);

      // Moves table
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS moves (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          game_id INTEGER NOT NULL,
          player_id INTEGER NOT NULL,
          round INTEGER NOT NULL,
          turn INTEGER NOT NULL,
          from_station INTEGER,
          to_station INTEGER NOT NULL,
          ticket_type TEXT NOT NULL,
          is_revealed BOOLEAN NOT NULL DEFAULT 0,
          is_double_move BOOLEAN NOT NULL DEFAULT 0,
          is_revelation BOOLEAN NOT NULL DEFAULT 0,
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (game_id) REFERENCES games (id) ON DELETE CASCADE,
          FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
        );
      `);

      console.log("Database initialized successfully");
    } catch (error) {
      console.error("Error initializing schema:", error);
      throw error;
    }
  }

  // Game methods
  async createGame(name: string): Promise<number> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.runAsync(
        "INSERT INTO games (name, status) VALUES (?, ?)",
        [name, "setup"]
      );
      return result.lastInsertRowId!;
    } catch (error) {
      console.error("Error creating game:", error);
      throw error;
    }
  }

  async getGame(id: number): Promise<Game | null> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.getFirstAsync(
        "SELECT * FROM games WHERE id = ?",
        [id]
      );

      if (!result) return null;

      return {
        id: result.id,
        name: result.name,
        status: result.status,
        currentRound: result.current_round,
        currentTurn: result.current_turn,
        result: result.result,
        mrxPin: result.mrx_pin,
        notes: result.notes,
        createdAt: result.created_at,
        updatedAt: result.updated_at,
      };
    } catch (error) {
      console.error("Error getting game:", error);
      throw error;
    }
  }

  async getAllGames(): Promise<Game[]> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.getAllAsync(
        "SELECT * FROM games ORDER BY created_at DESC"
      );

      return result.map((row: any) => ({
        id: row.id,
        name: row.name,
        status: row.status,
        currentRound: row.current_round,
        currentTurn: row.current_turn,
        result: row.result,
        mrxPin: row.mrx_pin,
        notes: row.notes,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
    } catch (error) {
      console.error("Error getting all games:", error);
      throw error;
    }
  }

  async updateGameStatus(
    gameId: number,
    status: GameStatus,
    result: GameResult = null
  ): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      await this.db.runAsync(
        "UPDATE games SET status = ?, result = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [status, result, gameId]
      );
    } catch (error) {
      console.error("Error updating game status:", error);
      throw error;
    }
  }

  async deleteGame(id: number): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      await this.db.runAsync("DELETE FROM games WHERE id = ?", [id]);
    } catch (error) {
      console.error("Error deleting game:", error);
      throw error;
    }
  }

  // Player methods
  async addPlayer(
    gameId: number,
    name: string,
    role: PlayerRole,
    color: string = "",
    isBobby: boolean = false,
    tickets: Partial<TicketCount> = {}
  ): Promise<number> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      // Set default ticket counts based on role
      const defaultTickets = {
        taxi: role === "mrx" ? 4 : 11,
        bus: role === "mrx" ? 3 : 8,
        underground: role === "mrx" ? 3 : 4,
        black: role === "mrx" ? 5 : 0,
        double: role === "mrx" ? 2 : 0,
      };

      const finalTickets = { ...defaultTickets, ...tickets };

      const result = await this.db.runAsync(
        `INSERT INTO players (
          game_id, name, role, color, is_bobby, 
          taxi_tickets, bus_tickets, underground_tickets, black_tickets, double_tickets
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          gameId,
          name,
          role,
          color,
          isBobby ? 1 : 0,
          finalTickets.taxi,
          finalTickets.bus,
          finalTickets.underground,
          finalTickets.black,
          finalTickets.double,
        ]
      );
      return result.lastInsertRowId!;
    } catch (error) {
      console.error("Error adding player:", error);
      throw error;
    }
  }

  async getPlayers(gameId: number): Promise<Player[]> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.getAllAsync(
        "SELECT * FROM players WHERE game_id = ? ORDER BY role DESC, id ASC",
        [gameId]
      );

      return result.map((row: any) => ({
        id: row.id,
        gameId: row.game_id,
        name: row.name,
        role: row.role,
        color: row.color,
        currentStation: row.current_station,
        isBobby: Boolean(row.is_bobby),
        tickets: {
          taxi: row.taxi_tickets,
          bus: row.bus_tickets,
          underground: row.underground_tickets,
          black: row.black_tickets,
          double: row.double_tickets,
        },
        createdAt: row.created_at,
      }));
    } catch (error) {
      console.error("Error getting players:", error);
      throw error;
    }
  }

  // Move methods
  async recordMove(move: Omit<Move, "id" | "createdAt">): Promise<number> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.runAsync(
        `INSERT INTO moves (
          game_id, player_id, round, turn, from_station, to_station, 
          ticket_type, is_revealed, is_double_move, is_revelation, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          move.gameId,
          move.playerId,
          move.round,
          move.turn,
          move.fromStation,
          move.toStation,
          move.ticketType,
          move.isRevealed ? 1 : 0,
          move.isDoubleMove ? 1 : 0,
          move.isRevelation ? 1 : 0,
          move.notes || null,
        ]
      );

      // Update player's current station
      await this.db.runAsync(
        "UPDATE players SET current_station = ? WHERE id = ?",
        [move.toStation, move.playerId]
      );

      // Update game's current turn/round if needed
      await this.updateGameTurn(move.gameId, move.round, move.turn);

      return result.lastInsertRowId!;
    } catch (error) {
      console.error("Error recording move:", error);
      throw error;
    }
  }

  async addMove(
    gameId: number,
    move: Omit<Move, "id" | "createdAt" | "gameId">
  ): Promise<number> {
    return this.recordMove({
      ...move,
      gameId,
    });
  }

  private async updateGameTurn(
    gameId: number,
    round: number,
    turn: number
  ): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      await this.db.runAsync(
        "UPDATE games SET current_round = ?, current_turn = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [round, turn, gameId]
      );
    } catch (error) {
      console.error("Error updating game turn:", error);
      throw error;
    }
  }

  async getMoves(gameId: number): Promise<Move[]> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.getAllAsync(
        "SELECT * FROM moves WHERE game_id = ? ORDER BY round ASC, turn ASC, created_at ASC",
        [gameId]
      );

      return result.map((row: any) => ({
        id: row.id,
        gameId: row.game_id,
        playerId: row.player_id,
        round: row.round,
        turn: row.turn,
        fromStation: row.from_station,
        toStation: row.to_station,
        ticketType: row.ticket_type,
        isRevealed: Boolean(row.is_revealed),
        isDoubleMove: Boolean(row.is_double_move),
        isRevelation: Boolean(row.is_revelation),
        notes: row.notes,
        createdAt: row.created_at,
      }));
    } catch (error) {
      console.error("Error getting moves:", error);
      throw error;
    }
  }

  // Ticket methods
  async updatePlayerTickets(
    playerId: number,
    tickets: TicketCount
  ): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      await this.db.runAsync(
        `UPDATE players SET 
          taxi_tickets = ?, 
          bus_tickets = ?, 
          underground_tickets = ?, 
          black_tickets = ?,
          double_tickets = ?
        WHERE id = ?`,
        [
          tickets.taxi,
          tickets.bus,
          tickets.underground,
          tickets.black,
          tickets.double,
          playerId,
        ]
      );
    } catch (error) {
      console.error("Error updating player tickets:", error);
      throw error;
    }
  }

  async getPlayerTickets(playerId: number): Promise<TicketCount> {
    if (!this.db) throw new Error("Database not initialized");

    try {
      const result = await this.db.getFirstAsync(
        "SELECT taxi_tickets, bus_tickets, underground_tickets, black_tickets, double_tickets FROM players WHERE id = ?",
        [playerId]
      );

      if (!result) throw new Error("Player not found");

      return {
        taxi: result.taxi_tickets,
        bus: result.bus_tickets,
        underground: result.underground_tickets,
        black: result.black_tickets,
        double: result.double_tickets,
      };
    } catch (error) {
      console.error("Error getting player tickets:", error);
      throw error;
    }
  }
}

// Create and export a singleton instance
const database = new SQLiteDatabase();
export default database;
