import database from "../database";
import { Game, Move, Player } from "../types";

export type LoadStatus = "idle" | "loading" | "success" | "error" | "corrupted";

export type LoadOperation = {
  id: string;
  gameId: number;
  status: LoadStatus;
  timestamp: Date;
  error?: string;
  progress?: number; // 0-100
};

export type GameLoadResult = {
  game: Game;
  players: Player[];
  moves: Move[];
  isCorrupted: boolean;
  corruptionIssues?: string[];
};

class GameLoadingService {
  private loadQueue: LoadOperation[] = [];
  private isLoading = false;
  private loadStatus: Map<number, LoadStatus> = new Map();
  private corruptedGames: Set<number> = new Set();

  constructor() {
    this.loadGameListOnStartup();
  }

  // Load game list on startup
  private async loadGameListOnStartup(): Promise<void> {
    try {
      console.log("Loading game list on startup...");

      // This would be called when the app starts
      // For now, we'll just log the action
      const games = await this.getAllGames();
      console.log(`Loaded ${games.length} games on startup`);
    } catch (error) {
      console.error("Error loading game list on startup:", error);
    }
  }

  // Main loading methods
  async loadGame(gameId: number): Promise<GameLoadResult | null> {
    const loadId = `${gameId}-${Date.now()}`;
    const existingStatus = this.loadStatus.get(gameId);

    // Don't load if already loading
    if (existingStatus === "loading") {
      console.log(`Game ${gameId} already being loaded, skipping`);
      return null;
    }

    try {
      this.loadStatus.set(gameId, "loading");
      this.isLoading = true;

      const loadOperation: LoadOperation = {
        id: loadId,
        gameId,
        status: "loading",
        timestamp: new Date(),
        progress: 0,
      };

      this.loadQueue.push(loadOperation);
      this.notifyLoadStatus(gameId, "loading", 0);

      // Perform the actual loading
      const result = await this.performGameLoad(gameId);

      // Update load operation status
      const operationIndex = this.loadQueue.findIndex((op) => op.id === loadId);
      if (operationIndex !== -1) {
        this.loadQueue[operationIndex] = {
          ...this.loadQueue[operationIndex],
          status: result.isCorrupted ? "corrupted" : "success",
          error: result.isCorrupted ? "Game data corrupted" : undefined,
          progress: 100,
        };
      }

      this.loadStatus.set(gameId, result.isCorrupted ? "corrupted" : "success");
      this.notifyLoadStatus(
        gameId,
        result.isCorrupted ? "corrupted" : "success",
        100
      );

      if (result.isCorrupted) {
        this.corruptedGames.add(gameId);
        console.error(
          `Game ${gameId} loaded with corruption:`,
          result.corruptionIssues
        );
      } else {
        console.log(`Game ${gameId} loaded successfully`);
      }

      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Update load operation status
      const operationIndex = this.loadQueue.findIndex((op) => op.id === loadId);
      if (operationIndex !== -1) {
        this.loadQueue[operationIndex] = {
          ...this.loadQueue[operationIndex],
          status: "error",
          error: errorMessage,
        };
      }

      this.loadStatus.set(gameId, "error");
      this.notifyLoadStatus(gameId, "error", 0, errorMessage);

      console.error(`Failed to load game ${gameId}:`, errorMessage);
      return null;
    } finally {
      this.isLoading = false;
    }
  }

  // Core loading logic
  private async performGameLoad(gameId: number): Promise<GameLoadResult> {
    const result: GameLoadResult = {
      game: {} as Game,
      players: [],
      moves: [],
      isCorrupted: false,
      corruptionIssues: [],
    };

    try {
      // Load game data
      const game = await database.getGame(gameId);
      if (!game) {
        throw new Error(`Game ${gameId} not found`);
      }
      result.game = game;

      // Load players
      const players = await database.getPlayers(gameId);
      if (!players || players.length === 0) {
        result.corruptionIssues.push("No players found");
        result.isCorrupted = true;
      } else {
        result.players = players;

        // Validate player data
        for (const player of players) {
          if (!player.name || player.name.trim() === "") {
            result.corruptionIssues.push(
              `Player ${player.id} has invalid name`
            );
            result.isCorrupted = true;
          }

          if (!player.color || player.color.trim() === "") {
            result.corruptionIssues.push(
              `Player ${player.id} has invalid color`
            );
            result.isCorrupted = true;
          }

          // Validate ticket counts
          const ticketTypes = [
            "taxiTickets",
            "busTickets",
            "undergroundTickets",
            "blackTickets",
            "doubleTickets",
          ];
          for (const ticketType of ticketTypes) {
            const count = (player as any)[ticketType];
            if (typeof count !== "number" || count < 0) {
              result.corruptionIssues.push(
                `Player ${player.id} has invalid ${ticketType} count`
              );
              result.isCorrupted = true;
            }
          }
        }
      }

      // Load moves
      const moves = await database.getMoves(gameId);
      if (moves) {
        result.moves = moves;

        // Validate move data
        for (const move of moves) {
          if (!move.fromStation || !move.toStation) {
            result.corruptionIssues.push(
              `Move ${move.id} has invalid stations`
            );
            result.isCorrupted = true;
          }

          if (!move.ticketType) {
            result.corruptionIssues.push(
              `Move ${move.id} has invalid ticket type`
            );
            result.isCorrupted = true;
          }

          if (move.fromStation === move.toStation) {
            result.corruptionIssues.push(
              `Move ${move.id} has same from/to stations`
            );
            result.isCorrupted = true;
          }
        }
      }

      // Additional integrity checks
      await this.performIntegrityChecks(game, players, moves, result);
    } catch (error) {
      result.isCorrupted = true;
      result.corruptionIssues.push(
        `Database error: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }

    return result;
  }

  // Data integrity checks
  private async performIntegrityChecks(
    game: Game,
    players: Player[],
    moves: Move[],
    result: GameLoadResult
  ): Promise<void> {
    // Check game status consistency
    if (
      game.status === "in_progress" &&
      (!game.currentRound || game.currentRound < 0)
    ) {
      result.corruptionIssues.push(
        "Invalid current round for in-progress game"
      );
      result.isCorrupted = true;
    }

    // Check player count consistency
    const mrxCount = players.filter((p) => p.role === "mrx").length;
    const detectiveCount = players.filter((p) => p.role === "detective").length;

    if (mrxCount !== 1) {
      result.corruptionIssues.push(
        `Invalid Mr X count: ${mrxCount} (should be 1)`
      );
      result.isCorrupted = true;
    }

    if (detectiveCount < 2 || detectiveCount > 6) {
      result.corruptionIssues.push(
        `Invalid detective count: ${detectiveCount} (should be 2-6)`
      );
      result.isCorrupted = true;
    }

    // Check move sequence consistency
    if (moves.length > 0) {
      const sortedMoves = [...moves].sort((a, b) => {
        if (a.round !== b.round) return a.round - b.round;
        if (a.turn !== b.turn) return a.turn - b.turn;
        return 0;
      });

      // Check for gaps in move sequence
      for (let i = 1; i < sortedMoves.length; i++) {
        const prev = sortedMoves[i - 1];
        const curr = sortedMoves[i];

        if (prev.round === curr.round && prev.turn >= curr.turn) {
          result.corruptionIssues.push(
            `Invalid turn sequence in round ${curr.round}`
          );
          result.isCorrupted = true;
        }
      }
    }

    // Check for duplicate player colors
    const colorCounts = new Map<string, number>();
    for (const player of players) {
      const count = colorCounts.get(player.color || "") || 0;
      colorCounts.set(player.color || "", count + 1);

      if (count > 0) {
        result.corruptionIssues.push(`Duplicate color: ${player.color}`);
        result.isCorrupted = true;
      }
    }
  }

  // Resume game at correct turn
  async resumeGame(gameId: number): Promise<GameLoadResult | null> {
    const result = await this.loadGame(gameId);

    if (!result || result.isCorrupted) {
      return null;
    }

    // Additional resume-specific logic
    try {
      // Validate that game can be resumed
      if (result.game.status !== "in_progress") {
        throw new Error("Cannot resume game that is not in progress");
      }

      // Check if any player is at an invalid position
      for (const player of result.players) {
        if (player.currentStation && player.currentStation < 1) {
          console.warn(
            `Player ${player.name} at invalid station ${player.currentStation}`
          );
        }
      }

      console.log(
        `Game ${gameId} resumed successfully at round ${result.game.currentRound}, turn ${result.game.currentTurn}`
      );
    } catch (error) {
      console.error("Error resuming game:", error);
      return null;
    }

    return result;
  }

  // Handle corrupted save files
  async handleCorruptedFile(gameId: number): Promise<boolean> {
    try {
      // Attempt to repair the game data
      const game = await database.getGame(gameId);
      if (!game) return false;

      // Basic repair: reset to last known good state
      await database.updateGame(gameId, {
        status: "setup", // Reset to setup for manual review
        notes: `Data corruption detected on ${new Date().toISOString()}. Please review game state.`,
      });

      // Clear corrupted flag
      this.corruptedGames.delete(gameId);
      this.loadStatus.delete(gameId);

      console.log(`Attempted to repair corrupted game ${gameId}`);
      return true;
    } catch (error) {
      console.error("Failed to repair corrupted game:", error);
      return false;
    }
  }

  // Utility methods
  async getAllGames(): Promise<Game[]> {
    try {
      // This would need to be implemented in the database service
      // For now, return empty array
      return [];
    } catch (error) {
      console.error("Error getting all games:", error);
      return [];
    }
  }

  async hydrateGameState(gameId: number): Promise<GameLoadResult | null> {
    return this.loadGame(gameId);
  }

  // Status tracking
  getLoadStatus(gameId: number): LoadStatus {
    return this.loadStatus.get(gameId) || "idle";
  }

  getLoadQueue(): LoadOperation[] {
    return [...this.loadQueue];
  }

  getCorruptedGames(): number[] {
    return Array.from(this.corruptedGames);
  }

  isGameCorrupted(gameId: number): boolean {
    return this.corruptedGames.has(gameId);
  }

  clearCorruptedFlag(gameId: number): void {
    this.corruptedGames.delete(gameId);
  }

  // Notification system
  private notifyLoadStatus(
    gameId: number,
    status: LoadStatus,
    progress: number = 0,
    error?: string
  ): void {
    console.log(
      `Load status for game ${gameId}: ${status} (${progress}%)`,
      error || ""
    );

    // In a real implementation, this might use:
    // - Event emitters
    // - Redux actions
    // - React context updates
    // - Progress indicators
  }

  // Cleanup
  destroy(): void {
    this.loadQueue = [];
    this.isLoading = false;
    this.loadStatus.clear();
    this.corruptedGames.clear();
  }
}

// Singleton instance
let gameLoadingService: GameLoadingService | null = null;

export function createGameLoadingService(): GameLoadingService {
  if (!gameLoadingService) {
    gameLoadingService = new GameLoadingService();
  }
  return gameLoadingService;
}

export function getGameLoadingService(): GameLoadingService | null {
  return gameLoadingService;
}

export default GameLoadingService;
