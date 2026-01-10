import database from "../database";
import { Game, Move, Player } from "../types";

export type ImportFormat = "json";
export type ImportResult = {
  success: boolean;
  gameId?: number;
  game?: Game;
  players?: Player[];
  moves?: Move[];
  conflicts?: ImportConflict[];
  errors?: string[];
  warnings?: string[];
};

export type ImportConflict = {
  type: "game_id" | "player_name" | "color" | "data_mismatch";
  existingData?: any;
  newData?: any;
  field?: string;
  resolution?: "keep_existing" | "use_new" | "merge" | "manual";
};

export type ImportOptions = {
  mergeWithExisting?: boolean;
  resolveConflicts?: boolean;
  validateData?: boolean;
  skipInvalidRecords?: boolean;
};

class DataImportService {
  private importQueue: ImportResult[] = [];
  private isImporting = false;

  // Main import methods
  async importGame(
    data: string,
    format: ImportFormat = "json",
    options: ImportOptions = {}
  ): Promise<ImportResult> {
    const importId = `import-${Date.now()}`;

    if (this.isImporting) {
      return {
        success: false,
        errors: ["Import already in progress"],
      };
    }

    try {
      this.isImporting = true;

      let parsedData: any;

      // Parse based on format
      switch (format) {
        case "json":
          parsedData = JSON.parse(data);
          break;
        default:
          throw new Error(`Unsupported import format: ${format}`);
      }

      // Validate basic structure
      if (!this.validateImportStructure(parsedData)) {
        throw new Error("Invalid game data structure");
      }

      // Extract game data
      const gameData = parsedData.game || parsedData;
      const playersData = parsedData.players || [];
      const movesData = parsedData.moves || [];

      // Validate and process data
      const validationResult = await this.validateImportData(
        gameData,
        playersData,
        movesData
      );

      if (!validationResult.isValid && options.validateData !== false) {
        return {
          success: false,
          errors: validationResult.errors,
          warnings: validationResult.warnings,
        };
      }

      // Check for conflicts
      const conflicts = await this.checkForImportConflicts(
        gameData,
        playersData,
        movesData
      );

      if (conflicts.length > 0 && options.resolveConflicts !== false) {
        const resolvedData = await this.resolveImportConflicts(
          gameData,
          playersData,
          movesData,
          conflicts,
          options
        );

        if (resolvedData) {
          return await this.performImport(
            resolvedData.game,
            resolvedData.players,
            resolvedData.moves
          );
        }
      }

      // Perform direct import if no conflicts or auto-resolve
      return await this.performImport(gameData, playersData, movesData);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      const result: ImportResult = {
        success: false,
        errors: [errorMessage],
      };

      this.importQueue.push(result);
      console.error("Import failed:", errorMessage);

      return result;
    } finally {
      this.isImporting = false;
    }
  }

  // Structure validation
  private validateImportStructure(data: any): boolean {
    // Basic structure checks
    if (!data || typeof data !== "object") {
      return false;
    }

    // Check if it has game data
    const hasGameData = data.game || (data.id && data.name);
    if (!hasGameData) {
      return false;
    }

    return true;
  }

  // Data validation
  private async validateImportData(
    gameData: any,
    playersData: any[],
    movesData: any[]
  ): Promise<{ isValid: boolean; errors: string[]; warnings: string[] }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate game data
    if (!gameData.id || typeof gameData.id !== "number") {
      errors.push("Invalid or missing game ID");
    }

    if (!gameData.name || typeof gameData.name !== "string") {
      errors.push("Invalid or missing game name");
    }

    if (
      !gameData.status ||
      !["setup", "in_progress", "finished"].includes(gameData.status)
    ) {
      errors.push("Invalid game status");
    }

    // Validate players
    if (!Array.isArray(playersData)) {
      errors.push("Players data must be an array");
    } else {
      const mrxCount = playersData.filter((p: any) => p.role === "mrx").length;
      if (mrxCount !== 1) {
        errors.push(`Must have exactly 1 Mr X, found ${mrxCount}`);
      }

      const detectiveCount = playersData.filter(
        (p: any) => p.role === "detective"
      ).length;
      if (detectiveCount < 2 || detectiveCount > 6) {
        errors.push(`Must have 2-6 detectives, found ${detectiveCount}`);
      }

      // Check for duplicate names
      const names = playersData.map((p: any) => p.name).filter(Boolean);
      const uniqueNames = new Set(names);
      if (names.length !== uniqueNames.size) {
        errors.push("Duplicate player names found");
      }

      // Check for duplicate colors
      const colors = playersData.map((p: any) => p.color).filter(Boolean);
      const uniqueColors = new Set(colors);
      if (colors.length !== uniqueColors.size) {
        warnings.push("Duplicate player colors found");
      }
    }

    // Validate moves
    if (!Array.isArray(movesData)) {
      errors.push("Moves data must be an array");
    } else {
      for (const move of movesData) {
        if (!move.fromStation || !move.toStation) {
          errors.push("Move missing from or to station");
        }

        if (
          !move.ticketType ||
          !["taxi", "bus", "underground", "black", "double"].includes(
            move.ticketType
          )
        ) {
          errors.push(`Invalid ticket type: ${move.ticketType}`);
        }

        if (move.fromStation === move.toStation) {
          errors.push("Move cannot have same from and to station");
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  // Conflict detection
  private async checkForImportConflicts(
    gameData: any,
    playersData: any[],
    movesData: any[]
  ): Promise<ImportConflict[]> {
    const conflicts: ImportConflict[] = [];

    try {
      // Check for game ID conflict
      if (gameData.id) {
        const existingGame = await database.getGame(gameData.id);
        if (existingGame) {
          conflicts.push({
            type: "game_id",
            existingData: existingGame,
            newData: gameData,
            field: "id",
            resolution: "merge",
          });
        }
      }

      // Check for player name conflicts
      for (const player of playersData) {
        if (player.name) {
          const existingPlayers = await database.getAllPlayers(); // This would need to be implemented
          const nameConflict = existingPlayers?.find(
            (p: any) => p.name === player.name
          );
          if (nameConflict) {
            conflicts.push({
              type: "player_name",
              existingData: nameConflict,
              newData: player,
              field: "name",
              resolution: "manual",
            });
          }
        }
      }

      // Check for color conflicts
      for (const player of playersData) {
        if (player.color) {
          const existingPlayers = await database.getAllPlayers();
          const colorConflict = existingPlayers?.find(
            (p: any) => p.color === player.color
          );
          if (colorConflict) {
            conflicts.push({
              type: "color",
              existingData: colorConflict,
              newData: player,
              field: "color",
              resolution: "use_new",
            });
          }
        }
      }
    } catch (error) {
      console.error("Error checking for conflicts:", error);
    }

    return conflicts;
  }

  // Conflict resolution
  private async resolveImportConflicts(
    gameData: any,
    playersData: any[],
    movesData: any[],
    conflicts: ImportConflict[],
    options: ImportOptions
  ): Promise<{ game: any; players: any[]; moves: any[] } | null> {
    try {
      let resolvedGame = { ...gameData };
      let resolvedPlayers = [...playersData];
      let resolvedMoves = [...movesData];

      for (const conflict of conflicts) {
        switch (conflict.type) {
          case "game_id":
            if (conflict.resolution === "merge") {
              // Generate new ID for imported game
              resolvedGame.id = await this.generateNewGameId();
            } else if (conflict.resolution === "use_new") {
              resolvedGame.id = await this.generateNewGameId();
            }
            break;

          case "player_name":
            if (conflict.resolution === "use_new") {
              // Generate new name for conflicting player
              const playerIndex = resolvedPlayers.findIndex(
                (p: any) => p.id === conflict.newData.id
              );
              if (playerIndex !== -1) {
                resolvedPlayers[playerIndex] = {
                  ...resolvedPlayers[playerIndex],
                  name: `${conflict.newData.name}_imported`,
                };
              }
            }
            break;

          case "color":
            if (conflict.resolution === "use_new") {
              // Assign new color for conflicting player
              const availableColors = [
                "red",
                "blue",
                "green",
                "yellow",
                "purple",
                "orange",
              ];
              const usedColors = resolvedPlayers
                .map((p: any) => p.color)
                .filter(Boolean);
              const newColor =
                availableColors.find((color) => !usedColors.includes(color)) ||
                "gray";

              const playerIndex = resolvedPlayers.findIndex(
                (p: any) => p.id === conflict.newData.id
              );
              if (playerIndex !== -1) {
                resolvedPlayers[playerIndex] = {
                  ...resolvedPlayers[playerIndex],
                  color: newColor,
                };
              }
            }
            break;
        }
      }

      return {
        game: resolvedGame,
        players: resolvedPlayers,
        moves: resolvedMoves,
      };
    } catch (error) {
      console.error("Error resolving conflicts:", error);
      return null;
    }
  }

  // Perform the actual import
  private async performImport(
    gameData: any,
    playersData: any[],
    movesData: any[]
  ): Promise<ImportResult> {
    try {
      // Create game
      const gameId = await database.createGame(gameData.name);

      // Update game with additional data
      await database.updateGame(gameId, {
        status: gameData.status || "setup",
        currentRound: gameData.currentRound || 0,
        currentTurn: gameData.currentTurn || 0,
        result: gameData.result,
        notes: gameData.notes,
      });

      // Add players
      for (const playerData of playersData) {
        await database.addPlayer(
          gameId,
          playerData.name,
          playerData.role,
          playerData.color
        );
      }

      // Add moves
      for (const moveData of movesData) {
        await database.addMove({
          ...moveData,
          gameId,
        });
      }

      const result: ImportResult = {
        success: true,
        gameId,
        game: gameData,
        players: playersData,
        moves: movesData,
      };

      this.importQueue.push(result);
      console.log(`Game imported successfully with ID: ${gameId}`);

      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      const result: ImportResult = {
        success: false,
        errors: [errorMessage],
      };

      this.importQueue.push(result);
      console.error("Failed to perform import:", errorMessage);

      return result;
    }
  }

  // Merge with existing games
  async mergeWithExistingGame(
    importData: any,
    existingGameId: number,
    options: ImportOptions = {}
  ): Promise<ImportResult> {
    try {
      const existingGame = await database.getGame(existingGameId);
      if (!existingGame) {
        throw new Error(`Existing game ${existingGameId} not found`);
      }

      // Get existing data
      const existingPlayers = await database.getPlayers(existingGameId);
      const existingMoves = await database.getMoves(existingGameId);

      // Merge logic
      const mergedGame = {
        ...existingGame,
        ...importData.game,
        id: existingGameId, // Keep existing ID
        updatedAt: new Date().toISOString(),
      };

      // Merge players (add new ones, keep existing)
      const mergedPlayers = [...existingPlayers];
      if (importData.players) {
        for (const importPlayer of importData.players) {
          const exists = existingPlayers.find(
            (p: any) => p.name === importPlayer.name
          );
          if (!exists) {
            mergedPlayers.push(importPlayer);
          }
        }
      }

      // Merge moves (append new ones)
      const mergedMoves = [...existingMoves];
      if (importData.moves) {
        mergedMoves.push(...importData.moves);
      }

      return await this.performImport(mergedGame, mergedPlayers, mergedMoves);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        errors: [errorMessage],
      };
    }
  }

  // Utility methods
  private async generateNewGameId(): Promise<number> {
    try {
      // Get all existing games to find next available ID
      const games = await database.getAllGames();
      const maxId = Math.max(...games.map((g) => g.id), 0);
      return maxId + 1;
    } catch (error) {
      // Fallback to timestamp-based ID
      return Date.now();
    }
  }

  // Batch import
  async importMultipleGames(
    gameDataList: any[],
    format: ImportFormat = "json",
    options: ImportOptions = {}
  ): Promise<ImportResult[]> {
    const results: ImportResult[] = [];

    for (const gameData of gameDataList) {
      const jsonString = JSON.stringify(gameData);
      const result = await this.importGame(jsonString, format, options);
      results.push(result);
    }

    return results;
  }

  // Validation for import
  async validateImportFile(
    data: string,
    format: ImportFormat = "json"
  ): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    try {
      let parsedData: any;

      switch (format) {
        case "json":
          parsedData = JSON.parse(data);
          break;
        default:
          return {
            isValid: false,
            errors: [`Unsupported format: ${format}`],
            warnings: [],
          };
      }

      if (!this.validateImportStructure(parsedData)) {
        return {
          isValid: false,
          errors: ["Invalid file structure"],
          warnings: [],
        };
      }

      // Additional validation
      const gameData = parsedData.game || parsedData;
      const playersData = parsedData.players || [];
      const movesData = parsedData.moves || [];

      return await this.validateImportData(gameData, playersData, movesData);
    } catch (error) {
      return {
        isValid: false,
        errors: [
          error instanceof Error ? error.message : "Invalid file format",
        ],
        warnings: [],
      };
    }
  }

  // Status tracking
  getImportQueue(): ImportResult[] {
    return [...this.importQueue];
  }

  isCurrentlyImporting(): boolean {
    return this.isImporting;
  }

  clearImportQueue(): void {
    this.importQueue = [];
  }

  // Cleanup
  destroy(): void {
    this.importQueue = [];
    this.isImporting = false;
  }
}

// Singleton instance
let dataImportService: DataImportService | null = null;

export function createDataImportService(): DataImportService {
  if (!dataImportService) {
    dataImportService = new DataImportService();
  }
  return dataImportService;
}

export function getDataImportService(): DataImportService | null {
  return dataImportService;
}

export default DataImportService;
