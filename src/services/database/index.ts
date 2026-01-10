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
  updateGameStatus: (
    gameId: number,
    status: GameStatus,
    result?: GameResult
  ) => Promise<void>;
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
  private db: SQLite.WebSQLDatabase | null = null;

  async init(): Promise<void> {
    this.db = SQLite.openDatabase("scotland_yard.db");
    await this.initSchema();
  }

  async close(): Promise<void> {
    // No explicit close needed for WebSQL
    this.db = null;
  }

  private async initSchema(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          // Games table
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS games (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              status TEXT NOT NULL DEFAULT 'setup',
              current_round INTEGER NOT NULL DEFAULT 1,
              current_turn INTEGER NOT NULL DEFAULT 0,
              result TEXT,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`
          );

          // Players table
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS players (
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
            )`
          );

          // Moves table
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS moves (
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
            )`
          );
        },
        (error) => {
          console.error("Error initializing database:", error);
          reject(error);
        },
        () => {
          console.log("Database initialized successfully");
          resolve();
        }
      );
    });
  }

  // Game methods
  async createGame(name: string): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "INSERT INTO games (name, status) VALUES (?, ?)",
            [name, "setup"],
            (_, result) => {
              resolve(result.insertId!);
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  async getGame(id: number): Promise<Game | null> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "SELECT * FROM games WHERE id = ?",
            [id],
            (_, { rows }) => {
              const game = rows.length > 0 ? rows.item(0) : null;
              if (game) {
                resolve({
                  id: game.id,
                  name: game.name,
                  status: game.status,
                  currentRound: game.current_round,
                  currentTurn: game.current_turn,
                  result: game.result,
                  createdAt: game.created_at,
                  updatedAt: game.updated_at,
                });
              } else {
                resolve(null);
              }
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  async updateGameStatus(
    gameId: number,
    status: GameStatus,
    result: GameResult = null
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "UPDATE games SET status = ?, result = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [status, result, gameId],
            () => {
              resolve();
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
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
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      // Set default ticket counts based on role
      const defaultTickets = {
        taxi: role === "mrx" ? 4 : 11,
        bus: role === "mrx" ? 3 : 8,
        underground: role === "mrx" ? 3 : 4,
        black: role === "mrx" ? 5 : 0,
        double: role === "mrx" ? 2 : 0,
      };

      const finalTickets = { ...defaultTickets, ...tickets };

      this.db.transaction(
        (tx) => {
          tx.executeSql(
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
            ],
            (_, result) => {
              resolve(result.insertId!);
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  async getPlayers(gameId: number): Promise<Player[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "SELECT * FROM players WHERE game_id = ? ORDER BY role DESC, id ASC",
            [gameId],
            (_, { rows }) => {
              const players: Player[] = [];
              for (let i = 0; i < rows.length; i++) {
                const player = rows.item(i);
                players.push({
                  id: player.id,
                  gameId: player.game_id,
                  name: player.name,
                  role: player.role,
                  color: player.color,
                  currentStation: player.current_station,
                  isBobby: Boolean(player.is_bobby),
                  tickets: {
                    taxi: player.taxi_tickets,
                    bus: player.bus_tickets,
                    underground: player.underground_tickets,
                    black: player.black_tickets,
                    double: player.double_tickets,
                  },
                  createdAt: player.created_at,
                });
              }
              resolve(players);
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  // Move methods
  async recordMove(move: Omit<Move, "id" | "createdAt">): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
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
            ],
            (_, result) => {
              // Update player's current station
              tx.executeSql(
                "UPDATE players SET current_station = ? WHERE id = ?",
                [move.toStation, move.playerId],
                () => {
                  resolve(result.insertId!);
                },
                (_, error) => {
                  console.error("Error updating player station:", error);
                  reject(error);
                  return false;
                }
              );
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        },
        () => {
          // Update game's current turn/round if needed
          this.updateGameTurn(move.gameId, move.round, move.turn).catch(
            console.error
          );
        }
      );
    });
  }

  private async updateGameTurn(
    gameId: number,
    round: number,
    turn: number
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "UPDATE games SET current_round = ?, current_turn = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [round, turn, gameId],
            () => {
              resolve();
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  async getMoves(gameId: number): Promise<Move[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "SELECT * FROM moves WHERE game_id = ? ORDER BY round ASC, turn ASC, created_at ASC",
            [gameId],
            (_, { rows }) => {
              const moves: Move[] = [];
              for (let i = 0; i < rows.length; i++) {
                const move = rows.item(i);
                moves.push({
                  id: move.id,
                  gameId: move.game_id,
                  playerId: move.player_id,
                  round: move.round,
                  turn: move.turn,
                  fromStation: move.from_station,
                  toStation: move.to_station,
                  ticketType: move.ticket_type,
                  isRevealed: Boolean(move.is_revealed),
                  isDoubleMove: Boolean(move.is_double_move),
                  isRevelation: Boolean(move.is_revelation),
                  notes: move.notes,
                  createdAt: move.created_at,
                });
              }
              resolve(moves);
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  // Ticket methods
  async updatePlayerTickets(
    playerId: number,
    tickets: TicketCount
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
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
            ],
            () => {
              resolve();
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  async getPlayerTickets(playerId: number): Promise<TicketCount> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      this.db.transaction(
        (tx) => {
          tx.executeSql(
            "SELECT taxi_tickets, bus_tickets, underground_tickets, black_tickets, double_tickets FROM players WHERE id = ?",
            [playerId],
            (_, { rows }) => {
              if (rows.length > 0) {
                const tickets = rows.item(0);
                resolve({
                  taxi: tickets.taxi_tickets,
                  bus: tickets.bus_tickets,
                  underground: tickets.underground_tickets,
                  black: tickets.black_tickets,
                  double: tickets.double_tickets,
                });
              } else {
                reject(new Error("Player not found"));
              }
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => {
          reject(error);
        }
      );
    });
  }
}

// Create and export a singleton instance
const database = new SQLiteDatabase();
export default database;
