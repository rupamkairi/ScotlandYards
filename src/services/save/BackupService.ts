import { Game } from "../types";
import { createDataExportService } from "./DataExportService";

export type BackupConfig = {
  autoBackup: boolean;
  backupInterval: number; // hours
  maxBackups: number;
  backupLocation: "local" | "cloud";
  compressionEnabled: boolean;
};

export type BackupInfo = {
  id: string;
  gameId: number;
  timestamp: Date;
  size: number;
  format: string;
  location: string;
  isAutoBackup: boolean;
  checksum: string;
};

export type BackupResult = {
  success: boolean;
  backupId?: string;
  error?: string;
  size?: number;
};

export type BackupStatus =
  | "idle"
  | "creating"
  | "success"
  | "error"
  | "restoring";

class BackupService {
  private config: BackupConfig = {
    autoBackup: true,
    backupInterval: 24, // 24 hours
    maxBackups: 30,
    backupLocation: "local",
    compressionEnabled: true,
  };

  private backupQueue: BackupInfo[] = [];
  private isProcessing = false;
  private backupInterval: NodeJS.Timeout | null = null;
  private backupStatus: Map<number, BackupStatus> = new Map();

  constructor(config?: Partial<BackupConfig>) {
    this.config = { ...this.config, ...config };
    this.startAutoBackup();
    this.initializeBackupStorage();
  }

  // Auto-backup management
  private startAutoBackup() {
    if (!this.config.autoBackup) return;

    this.backupInterval = setInterval(async () => {
      await this.performAutoBackup();
    }, this.config.backupInterval * 60 * 60 * 1000); // Convert hours to milliseconds

    console.log(
      `Auto-backup started with ${this.config.backupInterval} hour interval`
    );
  }

  private stopAutoBackup() {
    if (this.backupInterval) {
      clearInterval(this.backupInterval);
      this.backupInterval = null;
    }
  }

  // Monthly exports
  async performMonthlyExport(): Promise<BackupResult[]> {
    try {
      console.log("Starting monthly export...");

      // Get all active games
      const games = await this.getAllGamesForBackup();
      const results: BackupResult[] = [];

      for (const game of games) {
        if (game.status === "in_progress" || game.status === "finished") {
          const result = await this.exportGameForBackup(game.id);
          results.push(result);
        }
      }

      console.log(
        `Monthly export completed: ${results.length} games processed`
      );
      return results;
    } catch (error) {
      console.error("Monthly export failed:", error);
      return [
        {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        },
      ];
    }
  }

  private async exportGameForBackup(gameId: number): Promise<BackupResult> {
    try {
      const exportService = createDataExportService();
      const result = await exportService.exportGame(gameId, "json", {
        includePlayers: true,
        includeMoves: true,
        includeStatistics: true,
        compressOutput: this.config.compressionEnabled,
      });

      if (result.success && result.data) {
        const backupInfo: BackupInfo = {
          id: `backup-${gameId}-${Date.now()}`,
          gameId,
          timestamp: new Date(),
          size: result.size || 0,
          format: "json",
          location: this.config.backupLocation,
          isAutoBackup: false,
          checksum: this.calculateChecksum(result.data),
        };

        await this.storeBackup(backupInfo);

        return {
          success: true,
          backupId: backupInfo.id,
          size: result.size,
        };
      }

      return {
        success: false,
        error: "Export failed",
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Local backup storage
  private async storeBackup(backupInfo: BackupInfo): Promise<void> {
    try {
      // In a real implementation, this would store to:
      // - Local file system
      // - AsyncStorage
      // - IndexedDB
      // - Cloud storage

      if (this.config.backupLocation === "local") {
        await this.storeLocalBackup(backupInfo);
      } else {
        await this.storeCloudBackup(backupInfo);
      }

      console.log(`Backup stored: ${backupInfo.id}`);
    } catch (error) {
      console.error("Failed to store backup:", error);
    }
  }

  private async storeLocalBackup(backupInfo: BackupInfo): Promise<void> {
    // Simulate local storage
    const backupData = {
      id: backupInfo.id,
      gameId: backupInfo.gameId,
      timestamp: backupInfo.timestamp.toISOString(),
      data: backupInfo, // In reality, this would be the actual file data
    };

    // Store in localStorage/AsyncStorage simulation
    const existingBackups = JSON.parse(
      localStorage.getItem("scotland-yard-backups") || "[]"
    );
    existingBackups.push(backupData);

    // Keep only the most recent backups
    const sortedBackups = existingBackups
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, this.config.maxBackups);

    localStorage.setItem(
      "scotland-yard-backups",
      JSON.stringify(sortedBackups)
    );
  }

  private async storeCloudBackup(backupInfo: BackupInfo): Promise<void> {
    // Simulate cloud storage
    console.log("Cloud backup storage would be implemented here");

    // In reality, this would use:
    // - AWS S3
    // - Google Cloud Storage
    // - Firebase Storage
    // - Custom cloud solution
  }

  // Backup cleanup
  async cleanupOldBackups(): Promise<void> {
    try {
      console.log("Starting backup cleanup...");

      const backups = await this.getAllBackups();
      const cutoffDate = new Date();
      cutoffDate.setMonth(cutoffDate.getMonth() - 3); // Keep 3 months of backups

      let cleanedCount = 0;

      for (const backup of backups) {
        if (backup.timestamp < cutoffDate) {
          await this.deleteBackup(backup.id);
          cleanedCount++;
        }
      }

      console.log(`Cleanup completed: ${cleanedCount} old backups removed`);
    } catch (error) {
      console.error("Backup cleanup failed:", error);
    }
  }

  private async deleteBackup(backupId: string): Promise<void> {
    try {
      if (this.config.backupLocation === "local") {
        await this.deleteLocalBackup(backupId);
      } else {
        await this.deleteCloudBackup(backupId);
      }
    } catch (error) {
      console.error(`Failed to delete backup ${backupId}:`, error);
    }
  }

  private async deleteLocalBackup(backupId: string): Promise<void> {
    const backups = JSON.parse(
      localStorage.getItem("scotland-yard-backups") || "[]"
    );
    const filteredBackups = backups.filter((b: any) => b.id !== backupId);
    localStorage.setItem(
      "scotland-yard-backups",
      JSON.stringify(filteredBackups)
    );
  }

  private async deleteCloudBackup(backupId: string): Promise<void> {
    console.log(`Cloud backup deletion would be implemented for: ${backupId}`);
  }

  // Backup status tracking
  async getBackupStatus(gameId: number): Promise<BackupStatus> {
    return this.backupStatus.get(gameId) || "idle";
  }

  async getAllBackups(): Promise<BackupInfo[]> {
    try {
      if (this.config.backupLocation === "local") {
        const backups = JSON.parse(
          localStorage.getItem("scotland-yard-backups") || "[]"
        );
        return backups.map((b: any) => ({
          ...b,
          timestamp: new Date(b.timestamp),
        }));
      } else {
        // Would fetch from cloud storage
        return [];
      }
    } catch (error) {
      console.error("Error getting backups:", error);
      return [];
    }
  }

  async getBackupsForGame(gameId: number): Promise<BackupInfo[]> {
    const allBackups = await this.getAllBackups();
    return allBackups.filter((backup) => backup.gameId === gameId);
  }

  // Manual backup creation
  async createManualBackup(gameId: number): Promise<BackupResult> {
    try {
      this.backupStatus.set(gameId, "creating");

      const result = await this.exportGameForBackup(gameId);

      if (result.success) {
        this.backupStatus.set(gameId, "success");
      } else {
        this.backupStatus.set(gameId, "error");
      }

      return result;
    } catch (error) {
      this.backupStatus.set(gameId, "error");
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Utility methods
  private calculateChecksum(data: string): string {
    // Simple checksum calculation (in reality, would use more robust algorithm)
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }

  private async getAllGamesForBackup(): Promise<Game[]> {
    // This would need to be implemented in the database service
    // For now, return empty array
    return [];
  }

  private initializeBackupStorage(): void {
    // Initialize backup storage if needed
    if (!localStorage.getItem("scotland-yard-backups")) {
      localStorage.setItem("scotland-yard-backups", JSON.stringify([]));
    }
  }

  // Configuration
  updateConfig(newConfig: Partial<BackupConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Restart auto-backup if interval changed
    if (newConfig.backupInterval) {
      this.stopAutoBackup();
      this.startAutoBackup();
    }
  }

  getConfig(): BackupConfig {
    return { ...this.config };
  }

  getBackupQueue(): BackupInfo[] {
    return [...this.backupQueue];
  }

  // Cleanup
  destroy(): void {
    this.stopAutoBackup();
    this.backupQueue = [];
    this.isProcessing = false;
    this.backupStatus.clear();
  }
}

// Singleton instance
let backupService: BackupService | null = null;

export function createBackupService(
  config?: Partial<BackupConfig>
): BackupService {
  if (!backupService) {
    backupService = new BackupService(config);
  }
  return backupService;
}

export function getBackupService(): BackupService | null {
  return backupService;
}

export default BackupService;
