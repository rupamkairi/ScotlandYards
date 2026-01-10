import database from "../database";
import { Game, Move, Player } from "../types";

export type ExportFormat = "json" | "csv" | "summary";
export type ExportOptions = {
  includePlayers: boolean;
  includeMoves: boolean;
  includeStatistics: boolean;
  compressOutput?: boolean;
};

export type ExportResult = {
  success: boolean;
  format: ExportFormat;
  data?: string;
  filename?: string;
  error?: string;
  size?: number; // bytes
};

export type GameSummary = {
  gameInfo: {
    id: number;
    name: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    currentRound: number;
    currentTurn: number;
    result?: string;
  };
  playerStats: {
    totalPlayers: number;
    mrXName: string;
    detectiveNames: string[];
    playerColors: string[];
  };
  moveStats: {
    totalMoves: number;
    mrxMoves: number;
    detectiveMoves: number;
    transportUsage: {
      taxi: number;
      bus: number;
      underground: number;
      black: number;
      double: number;
    };
    revelations: {
      total: number;
      rounds: number[];
    };
  };
  gameDuration?: {
    totalMinutes: number;
    averageMovesPerRound: number;
  };
};

class DataExportService {
  private exportQueue: ExportResult[] = [];
  private isExporting = false;

  // Main export methods
  async exportGame(
    gameId: number,
    format: ExportFormat,
    options: Partial<ExportOptions> = {}
  ): Promise<ExportResult> {
    const exportId = `${gameId}-${format}-${Date.now()}`;

    if (this.isExporting) {
      return {
        success: false,
        format,
        error: "Export already in progress",
      };
    }

    try {
      this.isExporting = true;

      // Get game data
      const game = await database.getGame(gameId);
      if (!game) {
        throw new Error(`Game ${gameId} not found`);
      }

      const players = await database.getPlayers(gameId);
      const moves = await database.getMoves(gameId);

      // Merge with default options
      const fullOptions: ExportOptions = {
        includePlayers: true,
        includeMoves: true,
        includeStatistics: true,
        compressOutput: false,
        ...options,
      };

      let result: ExportResult;

      switch (format) {
        case "json":
          result = await this.exportToJSON(game, players, moves, fullOptions);
          break;
        case "csv":
          result = await this.exportToCSV(game, players, moves, fullOptions);
          break;
        case "summary":
          result = await this.exportToSummary(
            game,
            players,
            moves,
            fullOptions
          );
          break;
        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

      this.exportQueue.push(result);
      console.log(`Game ${gameId} exported as ${format.toUpperCase()}`);

      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      const result: ExportResult = {
        success: false,
        format,
        error: errorMessage,
      };

      this.exportQueue.push(result);
      console.error(`Failed to export game ${gameId}:`, errorMessage);

      return result;
    } finally {
      this.isExporting = false;
    }
  }

  // JSON Export
  private async exportToJSON(
    game: Game,
    players: Player[],
    moves: Move[],
    options: ExportOptions
  ): Promise<ExportResult> {
    const exportData = {
      game: {
        ...game,
        exportedAt: new Date().toISOString(),
        version: "1.0",
      },
    };

    if (options.includePlayers) {
      exportData.players = players;
    }

    if (options.includeMoves) {
      exportData.moves = moves;
    }

    if (options.includeStatistics) {
      exportData.statistics = this.generateStatistics(game, players, moves);
    }

    const jsonString = JSON.stringify(exportData, null, 2);
    const filename = `scotland-yard-game-${game.id}-${Date.now()}.json`;

    return {
      success: true,
      format: "json",
      data: jsonString,
      filename,
      size: new Blob([jsonString]).size,
    };
  }

  // CSV Export
  private async exportToCSV(
    game: Game,
    players: Player[],
    moves: Move[],
    options: ExportOptions
  ): Promise<ExportResult> {
    const csvLines: string[] = [];

    // Header
    csvLines.push(
      "Round,Turn,Player,From,To,Transport,IsDoubleMove,IsRevealed,Notes"
    );

    if (options.includeMoves && moves) {
      for (const move of moves) {
        const playerName =
          players.find((p) => p.id === move.playerId)?.name || "Unknown";
        const row = [
          move.round,
          move.turn,
          `"${playerName}"`,
          move.fromStation,
          move.toStation,
          move.ticketType,
          move.isDoubleMove ? "Yes" : "No",
          move.isRevealed ? "Yes" : "No",
          `"${move.notes || ""}"`,
        ].join(",");

        csvLines.push(row);
      }
    }

    const csvString = csvLines.join("\n");
    const filename = `scotland-yard-moves-${game.id}-${Date.now()}.csv`;

    return {
      success: true,
      format: "csv",
      data: csvString,
      filename,
      size: new Blob([csvString]).size,
    };
  }

  // Summary Export
  private async exportToSummary(
    game: Game,
    players: Player[],
    moves: Move[],
    options: ExportOptions
  ): Promise<ExportResult> {
    const summary = this.generateGameSummary(game, players, moves);
    const summaryString = this.formatSummary(summary);
    const filename = `scotland-yard-summary-${game.id}-${Date.now()}.txt`;

    return {
      success: true,
      format: "summary",
      data: summaryString,
      filename,
      size: new Blob([summaryString]).size,
    };
  }

  // Statistics generation
  private generateStatistics(game: Game, players: Player[], moves: Move[]) {
    const stats = {
      totalMoves: moves.length,
      playerCount: players.length,
      gameDuration: this.calculateGameDuration(game),
      transportUsage: this.calculateTransportUsage(moves),
      revelations: this.calculateRevelations(moves),
    };

    return stats;
  }

  private generateGameSummary(
    game: Game,
    players: Player[],
    moves: Move[]
  ): GameSummary {
    const mrxPlayer = players.find((p) => p.role === "mrx");
    const detectivePlayers = players.filter((p) => p.role === "detective");

    const summary: GameSummary = {
      gameInfo: {
        id: game.id,
        name: game.name,
        status: game.status,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
        currentRound: game.currentRound,
        currentTurn: game.currentTurn,
        result: game.result || undefined,
      },
      playerStats: {
        totalPlayers: players.length,
        mrXName: mrxPlayer?.name || "Unknown",
        detectiveNames: detectivePlayers.map((p) => p.name),
        playerColors: players.map((p) => p.color || "Unknown"),
      },
      moveStats: {
        totalMoves: moves.length,
        mrxMoves: moves.filter((m) => mrxPlayer && m.playerId === mrxPlayer.id)
          .length,
        detectiveMoves: moves.filter((m) =>
          detectivePlayers.some((dp) => dp.id === m.playerId)
        ).length,
        transportUsage: this.calculateTransportUsage(moves),
        revelations: this.calculateRevelations(moves),
      },
    };

    // Calculate game duration if game is finished
    if (game.status === "finished") {
      const duration = this.calculateGameDuration(game);
      if (duration) {
        summary.gameDuration = {
          totalMinutes: duration.totalMinutes,
          averageMovesPerRound:
            duration.totalMinutes > 0 ? moves.length / game.currentRound : 0,
        };
      }
    }

    return summary;
  }

  private calculateTransportUsage(moves: Move[]) {
    const usage = {
      taxi: 0,
      bus: 0,
      underground: 0,
      black: 0,
      double: 0,
    };

    for (const move of moves) {
      if (move.ticketType === "taxi") usage.taxi++;
      else if (move.ticketType === "bus") usage.bus++;
      else if (move.ticketType === "underground") usage.underground++;
      else if (move.ticketType === "black") usage.black++;
      else if (move.ticketType === "double") usage.double++;
    }

    return usage;
  }

  private calculateRevelations(moves: Move[]) {
    const revelations = moves.filter((m) => m.isRevealed);
    const rounds = [...new Set(revelations.map((r) => r.round))];

    return {
      total: revelations.length,
      rounds: rounds.sort((a, b) => a - b),
    };
  }

  private calculateGameDuration(game: Game) {
    if (game.status !== "finished") {
      return null;
    }

    const start = new Date(game.createdAt).getTime();
    const end = new Date(game.updatedAt).getTime();
    const durationMs = end - start;

    return {
      totalMinutes: Math.floor(durationMs / 60000),
    };
  }

  private formatSummary(summary: GameSummary): string {
    const lines = [
      "==========================================",
      "         SCOTLAND YARD GAME SUMMARY",
      "==========================================",
      "",
      "GAME INFORMATION",
      "----------------",
      `Game ID: ${summary.gameInfo.id}`,
      `Name: ${summary.gameInfo.name}`,
      `Status: ${summary.gameInfo.status}`,
      `Created: ${new Date(summary.gameInfo.createdAt).toLocaleString()}`,
      `Updated: ${new Date(summary.gameInfo.updatedAt).toLocaleString()}`,
      `Current Round: ${summary.gameInfo.currentRound}`,
      `Current Turn: ${summary.gameInfo.currentTurn}`,
      summary.gameInfo.result ? `Result: ${summary.gameInfo.result}` : "",
      "",
      "PLAYER STATISTICS",
      "-----------------",
      `Total Players: ${summary.playerStats.totalPlayers}`,
      `Mr X: ${summary.playerStats.mrXName}`,
      `Detectives: ${summary.playerStats.detectiveNames.join(", ")}`,
      `Player Colors: ${summary.playerStats.playerColors.join(", ")}`,
      "",
      "MOVE STATISTICS",
      "----------------",
      `Total Moves: ${summary.moveStats.totalMoves}`,
      `Mr X Moves: ${summary.moveStats.mrxMoves}`,
      `Detective Moves: ${summary.moveStats.detectiveMoves}`,
      "",
      "TRANSPORT USAGE",
      "---------------",
      `Taxi: ${summary.moveStats.transportUsage.taxi}`,
      `Bus: ${summary.moveStats.transportUsage.bus}`,
      `Underground: ${summary.moveStats.transportUsage.underground}`,
      `Black: ${summary.moveStats.transportUsage.black}`,
      `Double: ${summary.moveStats.transportUsage.double}`,
      "",
      "REVELATIONS",
      "-----------",
      `Total Revelations: ${summary.moveStats.revelations.total}`,
      `Revelation Rounds: ${summary.moveStats.revelations.rounds.join(", ")}`,
    ];

    if (summary.gameDuration) {
      lines.push(
        "",
        "GAME DURATION",
        "---------------",
        `Total Duration: ${summary.gameDuration.totalMinutes} minutes`,
        `Average Moves/Round: ${summary.gameDuration.averageMovesPerRound.toFixed(
          2
        )}`
      );
    }

    lines.push(
      "",
      "==========================================",
      "              END OF SUMMARY",
      "=========================================="
    );

    return lines.join("\n");
  }

  // Share functionality
  async shareExport(result: ExportResult): Promise<boolean> {
    if (!result.success || !result.data) {
      return false;
    }

    try {
      // In a React Native app, this would use Share API
      // For now, we'll just log the share action
      console.log(`Sharing export: ${result.filename}`);

      // Example implementation (would need actual Share API integration):
      // await Share.share({
      //   title: result.filename,
      //   message: `Scotland Yard Game Export: ${result.filename}`,
      //   url: `data:${result.format};base64,${btoa(result.data)}`,
      // });

      return true;
    } catch (error) {
      console.error("Failed to share export:", error);
      return false;
    }
  }

  // Batch export
  async exportMultipleGames(
    gameIds: number[],
    format: ExportFormat,
    options: Partial<ExportOptions> = {}
  ): Promise<ExportResult[]> {
    const results: ExportResult[] = [];

    for (const gameId of gameIds) {
      const result = await this.exportGame(gameId, format, options);
      results.push(result);
    }

    return results;
  }

  // Status tracking
  getExportQueue(): ExportResult[] {
    return [...this.exportQueue];
  }

  isCurrentlyExporting(): boolean {
    return this.isExporting;
  }

  clearExportQueue(): void {
    this.exportQueue = [];
  }

  // Cleanup
  destroy(): void {
    this.exportQueue = [];
    this.isExporting = false;
  }
}

// Singleton instance
let dataExportService: DataExportService | null = null;

export function createDataExportService(): DataExportService {
  if (!dataExportService) {
    dataExportService = new DataExportService();
  }
  return dataExportService;
}

export function getDataExportService(): DataExportService | null {
  return dataExportService;
}

export default DataExportService;
