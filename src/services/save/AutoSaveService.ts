import database from "../database";
import { Game } from "../types";

export type SaveStatus = "idle" | "saving" | "success" | "error";

export type SaveOperation = {
  id: string;
  type: "auto" | "manual";
  timestamp: Date;
  status: SaveStatus;
  error?: string;
  gameId: number;
};

export type SaveConflict = {
  localVersion: number;
  remoteVersion: number;
  gameId: number;
  conflictData: {
    local: Partial<Game>;
    remote: Partial<Game>;
  };
};

class AutoSaveService {
  private saveQueue: SaveOperation[] = [];
  private isProcessing = false;
  private saveInterval: NodeJS.Timeout | null = null;
  private lastSaveTime: Map<number, Date> = new Map();
  private saveStatus: Map<number, SaveStatus> = new Map();
  private conflictQueue: SaveConflict[] = [];

  constructor() {
    this.startAutoSave();
  }

  // Auto-save configuration
  private startAutoSave() {
    // Auto-save every 30 seconds
    this.saveInterval = setInterval(() => {
      this.performAutoSave();
    }, 30000);
  }

  private stopAutoSave() {
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
      this.saveInterval = null;
    }
  }

  // Main auto-save method
  async performAutoSave(): Promise<void> {
    if (this.isProcessing) {
      console.log("Auto-save already in progress, skipping");
      return;
    }

    try {
      this.isProcessing = true;

      // Get all active games
      const activeGames = await this.getActiveGames();

      for (const game of activeGames) {
        if (game.status === "in_progress") {
          await this.saveGame(game.id, "auto");
        }
      }
    } catch (error) {
      console.error("Auto-save failed:", error);
    } finally {
      this.isProcessing = false;
    }
  }

  // Save after specific events
  async saveAfterMove(gameId: number): Promise<void> {
    await this.saveGame(gameId, "auto");
  }

  async saveAfterStateChange(gameId: number): Promise<void> {
    await this.saveGame(gameId, "auto");
  }

  async manualSave(gameId: number): Promise<void> {
    await this.saveGame(gameId, "manual");
  }

  // Core save logic
  private async saveGame(
    gameId: number,
    type: "auto" | "manual"
  ): Promise<void> {
    const saveId = `${gameId}-${Date.now()}`;
    const existingStatus = this.saveStatus.get(gameId);

    // Don't save if already saving
    if (existingStatus === "saving") {
      console.log(`Game ${gameId} already being saved, skipping`);
      return;
    }

    try {
      this.saveStatus.set(gameId, "saving");

      const saveOperation: SaveOperation = {
        id: saveId,
        type,
        timestamp: new Date(),
        status: "saving",
        gameId,
      };

      this.saveQueue.push(saveOperation);
      this.notifySaveStatus(gameId, "saving");

      // Get current game state
      const gameState = await this.getGameState(gameId);

      if (!gameState) {
        throw new Error(`Game ${gameId} not found`);
      }

      // Check for conflicts before saving
      const conflict = await this.checkForSaveConflict(gameId, gameState);
      if (conflict) {
        await this.handleSaveConflict(conflict);
        this.saveStatus.set(gameId, "error");
        return;
      }

      // Perform the actual save
      await this.performSave(gameState);

      // Update save operation status
      const operationIndex = this.saveQueue.findIndex((op) => op.id === saveId);
      if (operationIndex !== -1) {
        this.saveQueue[operationIndex] = {
          ...this.saveQueue[operationIndex],
          status: "success",
        };
      }

      this.saveStatus.set(gameId, "success");
      this.lastSaveTime.set(gameId, new Date());
      this.notifySaveStatus(gameId, "success");

      console.log(`Game ${gameId} saved successfully (${type})`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Update save operation status
      const operationIndex = this.saveQueue.findIndex((op) => op.id === saveId);
      if (operationIndex !== -1) {
        this.saveQueue[operationIndex] = {
          ...this.saveQueue[operationIndex],
          status: "error",
          error: errorMessage,
        };
      }

      this.saveStatus.set(gameId, "error");
      this.notifySaveStatus(gameId, "error", errorMessage);

      console.error(`Failed to save game ${gameId}:`, errorMessage);
    }
  }

  // Conflict detection and resolution
  private async checkForSaveConflict(
    gameId: number,
    currentState: Game
  ): Promise<SaveConflict | null> {
    try {
      // Get the last saved version from database
      const savedGame = await database.getGame(gameId);

      if (!savedGame) {
        return null; // No previous save, no conflict
      }

      // Simple version check (could be enhanced with actual versioning)
      const localVersion = new Date(currentState.updatedAt).getTime();
      const remoteVersion = new Date(savedGame.updatedAt).getTime();

      if (localVersion <= remoteVersion) {
        return null; // No conflict
      }

      return {
        localVersion,
        remoteVersion,
        gameId,
        conflictData: {
          local: currentState,
          remote: savedGame,
        },
      };
    } catch (error) {
      console.error("Error checking for save conflicts:", error);
      return null;
    }
  }

  private async handleSaveConflict(conflict: SaveConflict): Promise<void> {
    this.conflictQueue.push(conflict);

    // For now, we'll log the conflict and proceed with the local version
    // In a real implementation, this would show a conflict resolution UI
    console.warn(
      `Save conflict detected for game ${conflict.gameId}:`,
      conflict
    );

    // Auto-resolve by keeping the local version (latest)
    await this.performSave(conflict.conflictData.local);

    // Remove from conflict queue after resolution
    const index = this.conflictQueue.findIndex(
      (c) => c.gameId === conflict.gameId
    );
    if (index !== -1) {
      this.conflictQueue.splice(index, 1);
    }
  }

  // Database operations
  private async getGameState(gameId: number): Promise<Game | null> {
    try {
      const game = await database.getGame(gameId);
      if (!game) return null;

      const players = await database.getPlayers(gameId);
      const moves = await database.getMoves(gameId);

      return {
        ...game,
        players,
        moves,
      };
    } catch (error) {
      console.error("Error getting game state:", error);
      return null;
    }
  }

  private async performSave(gameState: Game): Promise<void> {
    // Update game in database
    await database.updateGame(gameState.id, {
      currentRound: gameState.currentRound,
      currentTurn: gameState.currentTurn,
      status: gameState.status,
      result: gameState.result,
      notes: gameState.notes,
    });

    // Update players if needed
    if (gameState.players) {
      for (const player of gameState.players) {
        await database.updatePlayerTickets(player.id, {
          taxiTickets: player.taxiTickets,
          busTickets: player.busTickets,
          undergroundTickets: player.undergroundTickets,
          blackTickets: player.blackTickets,
          doubleTickets: player.doubleTickets,
        });
      }
    }

    // Save moves if needed
    if (gameState.moves) {
      for (const move of gameState.moves) {
        if (!move.id) {
          await database.addMove(move);
        }
      }
    }
  }

  private async getActiveGames(): Promise<Game[]> {
    try {
      // This would need to be implemented in the database service
      // For now, return empty array
      return [];
    } catch (error) {
      console.error("Error getting active games:", error);
      return [];
    }
  }

  // Status tracking
  getSaveStatus(gameId: number): SaveStatus {
    return this.saveStatus.get(gameId) || "idle";
  }

  getLastSaveTime(gameId: number): Date | null {
    return this.lastSaveTime.get(gameId) || null;
  }

  getSaveQueue(): SaveOperation[] {
    return [...this.saveQueue];
  }

  getConflicts(): SaveConflict[] {
    return [...this.conflictQueue];
  }

  clearConflicts(): void {
    this.conflictQueue = [];
  }

  // Notification system (would integrate with UI)
  private notifySaveStatus(
    gameId: number,
    status: SaveStatus,
    error?: string
  ): void {
    // This would emit events or call callbacks to update UI
    console.log(`Save status for game ${gameId}: ${status}`, error || "");

    // In a real implementation, this might use:
    // - Event emitters
    // - Redux actions
    // - React context updates
    // - WebSocket notifications
  }

  // Cleanup
  destroy(): void {
    this.stopAutoSave();
    this.saveQueue = [];
    this.isProcessing = false;
    this.lastSaveTime.clear();
    this.saveStatus.clear();
    this.conflictQueue = [];
  }
}

// Singleton instance
let autoSaveService: AutoSaveService | null = null;

export function createAutoSaveService(): AutoSaveService {
  if (!autoSaveService) {
    autoSaveService = new AutoSaveService();
  }
  return autoSaveService;
}

export function getAutoSaveService(): AutoSaveService | null {
  return autoSaveService;
}

export default AutoSaveService;
