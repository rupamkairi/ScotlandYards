export type ErrorSeverity = "low" | "medium" | "high" | "critical";

export type ErrorCategory =
  | "database"
  | "network"
  | "validation"
  | "game_logic"
  | "ui"
  | "performance"
  | "security"
  | "unknown";

export type ErrorReport = {
  id: string;
  timestamp: Date;
  severity: ErrorSeverity;
  category: ErrorCategory;
  message: string;
  stack?: string;
  context?: {
    gameId?: number;
    playerId?: number;
    action?: string;
    screen?: string;
    userAgent?: string;
    deviceInfo?: any;
  };
  userId?: string;
  sessionId?: string;
  resolved: boolean;
  resolutionTime?: Date;
  resolutionNotes?: string;
};

export type PerformanceMetrics = {
  timestamp: Date;
  gameId?: number;
  action: string;
  duration: number; // milliseconds
  memoryUsage?: number;
  cpuUsage?: number;
  networkLatency?: number;
  renderTime?: number;
  success: boolean;
};

export type UserFeedback = {
  id: string;
  timestamp: Date;
  type: "bug" | "feature_request" | "improvement" | "other";
  rating?: number; // 1-5 stars
  category: string;
  title: string;
  description: string;
  userId?: string;
  gameId?: number;
  screen?: string;
  deviceInfo?: any;
  status: "new" | "in_progress" | "resolved" | "closed";
  resolvedAt?: Date;
  resolutionNotes?: string;
};

class ErrorTrackingService {
  private errorReports: ErrorReport[] = [];
  private performanceMetrics: PerformanceMetrics[] = [];
  private userFeedback: UserFeedback[] = [];
  private maxReports = 1000;
  private reportQueue: any[] = [];

  constructor() {
    this.initializeErrorTracking();
    this.setupGlobalErrorHandlers();
  }

  // Error reporting
  reportError(
    error: Error,
    category: ErrorCategory = "unknown",
    context?: Partial<ErrorReport["context"]>
  ): void {
    const errorReport: ErrorReport = {
      id: this.generateId(),
      timestamp: new Date(),
      severity: this.determineErrorSeverity(error),
      category,
      message: error.message,
      stack: error.stack,
      context: {
        ...context,
        userAgent: this.getUserAgent(),
        deviceInfo: this.getDeviceInfo(),
      },
      resolved: false,
    };

    this.errorReports.push(errorReport);
    this.queueErrorReport(errorReport);

    console.error("Error reported:", errorReport);
  }

  // Performance monitoring
  recordPerformanceMetrics(
    metrics: Omit<PerformanceMetrics, "timestamp">
  ): void {
    const performanceReport: PerformanceMetrics = {
      ...metrics,
      timestamp: new Date(),
    };

    this.performanceMetrics.push(performanceReport);

    // Keep only recent metrics
    if (this.performanceMetrics.length > this.maxReports) {
      this.performanceMetrics = this.performanceMetrics.slice(-this.maxReports);
    }

    console.log("Performance metrics recorded:", performanceReport);
  }

  // User feedback collection
  submitFeedback(feedback: Omit<UserFeedback, "id" | "timestamp">): void {
    const userFeedback: UserFeedback = {
      ...feedback,
      id: this.generateId(),
      timestamp: new Date(),
      status: "new",
    };

    this.userFeedback.push(userFeedback);
    this.queueUserFeedback(userFeedback);

    console.log("User feedback submitted:", userFeedback);
  }

  // Error severity determination
  private determineErrorSeverity(error: Error): ErrorSeverity {
    const message = error.message.toLowerCase();

    if (message.includes("critical") || message.includes("fatal")) {
      return "critical";
    } else if (message.includes("error") || message.includes("failed")) {
      return "high";
    } else if (message.includes("warning") || message.includes("deprecated")) {
      return "medium";
    } else {
      return "low";
    }
  }

  // Global error handlers
  private setupGlobalErrorHandlers(): void {
    // Handle unhandled promise rejections
    window.addEventListener("unhandledrejection", (event) => {
      const error = new Error(`Unhandled promise rejection: ${event.reason}`);
      this.reportError(error, "unknown");
    });

    // Handle uncaught errors
    window.onerror = (message, source, lineno, colno, error) => {
      const errorObj = new Error(message);
      errorObj.stack = error;
      this.reportError(errorObj, "unknown");
    };

    // Handle React errors (if in React environment)
    if (typeof window !== "undefined" && (window as any).React) {
      const originalError = (window as any).React.ErrorUtils;
      if (originalError) {
        (window as any).React.ErrorUtils.reportError = (error: Error) => {
          this.reportError(error, "ui");
        };
      }
    }
  }

  // Crash reporting
  async reportCrash(
    error: Error,
    context?: Partial<ErrorReport["context"]>
  ): Promise<void> {
    const crashReport: ErrorReport = {
      id: this.generateId(),
      timestamp: new Date(),
      severity: "critical",
      category: "unknown",
      message: `Crash: ${error.message}`,
      stack: error.stack,
      context: {
        ...context,
        userAgent: this.getUserAgent(),
        deviceInfo: this.getDeviceInfo(),
        crashData: {
          timestamp: new Date().toISOString(),
          memory: this.getMemoryUsage(),
          state: this.getCurrentAppState(),
        },
      },
      resolved: false,
    };

    this.errorReports.push(crashReport);
    await this.sendCrashReport(crashReport);

    console.error("Crash reported:", crashReport);
  }

  // Performance monitoring helpers
  startPerformanceTimer(action: string, gameId?: number): () => void {
    const startTime = Date.now();
    let memoryBefore = this.getMemoryUsage();

    return () => {
      const endTime = Date.now();
      const memoryAfter = this.getMemoryUsage();

      this.recordPerformanceMetrics({
        gameId,
        action,
        duration: endTime - startTime,
        memoryUsage: memoryAfter - memoryBefore,
        success: true,
      });
    };
  }

  // User feedback helpers
  updateFeedbackStatus(
    feedbackId: string,
    status: UserFeedback["status"],
    resolutionNotes?: string
  ): void {
    const feedback = this.userFeedback.find((f) => f.id === feedbackId);
    if (feedback) {
      feedback.status = status;
      feedback.resolvedAt = status === "resolved" ? new Date() : undefined;
      feedback.resolutionNotes = resolutionNotes;
    }
  }

  // Data management
  getErrorReports(limit: number = 100): ErrorReport[] {
    return this.errorReports.slice(-limit);
  }

  getPerformanceMetrics(limit: number = 100): PerformanceMetrics[] {
    return this.performanceMetrics.slice(-limit);
  }

  getUserFeedback(limit: number = 100): UserFeedback[] {
    return this.userFeedback.slice(-limit);
  }

  getErrorStats() {
    const total = this.errorReports.length;
    const bySeverity = this.errorReports.reduce((acc, error) => {
      acc[error.severity] = (acc[error.severity] || 0) + 1;
      return acc;
    }, {} as Record<ErrorSeverity, number>);

    const byCategory = this.errorReports.reduce((acc, error) => {
      acc[error.category] = (acc[error.category] || 0) + 1;
      return acc;
    }, {} as Record<ErrorCategory, number>);

    return {
      total,
      bySeverity,
      byCategory,
      recentErrors: this.errorReports.slice(-10),
    };
  }

  // Cleanup and maintenance
  clearOldReports(daysToKeep: number = 30): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    this.errorReports = this.errorReports.filter(
      (report) => report.timestamp >= cutoffDate
    );
    this.performanceMetrics = this.performanceMetrics.filter(
      (metric) => metric.timestamp >= cutoffDate
    );
    this.userFeedback = this.userFeedback.filter(
      (feedback) => feedback.timestamp >= cutoffDate
    );
  }

  // Private helper methods
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private getUserAgent(): string {
    return typeof navigator !== "undefined" ? navigator.userAgent : "Unknown";
  }

  private getDeviceInfo(): any {
    // In a real implementation, this would collect device information
    return {
      platform:
        typeof navigator !== "undefined" ? navigator.platform : "Unknown",
      vendor: typeof navigator !== "undefined" ? navigator.vendor : "Unknown",
      // Add more device info as needed
    };
  }

  private getMemoryUsage(): number {
    // In a real implementation, this would use performance.memory API
    if (typeof performance !== "undefined" && (performance as any).memory) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return 0;
  }

  private getCurrentAppState(): any {
    // In a real implementation, this would capture current app state
    return {
      timestamp: new Date().toISOString(),
      // Add relevant app state information
    };
  }

  private async sendCrashReport(crashReport: ErrorReport): Promise<void> {
    try {
      // In a real implementation, this would send to:
      // - Error tracking service (Sentry, Bugsnag, etc.)
      // - Custom backend endpoint
      // - Analytics service

      console.log("Crash report sent to monitoring service");
    } catch (error) {
      console.error("Failed to send crash report:", error);
    }
  }

  private queueErrorReport(report: ErrorReport): void {
    this.reportQueue.push({ type: "error", data: report });
    this.processQueue();
  }

  private queueUserFeedback(feedback: UserFeedback): void {
    this.reportQueue.push({ type: "feedback", data: feedback });
    this.processQueue();
  }

  private async processQueue(): Promise<void> {
    if (this.reportQueue.length === 0) return;

    const items = this.reportQueue.splice(0, 10); // Process 10 items at a time
    // In a real implementation, this would send to backend
    console.log(`Processing ${items.length} queued items`);
  }

  private initializeErrorTracking(): void {
    // Load existing reports from storage
    try {
      const stored = localStorage.getItem("scotland-yard-error-reports");
      if (stored) {
        const reports = JSON.parse(stored);
        this.errorReports = reports.map((r: any) => ({
          ...r,
          timestamp: new Date(r.timestamp),
        }));
      }
    } catch (error) {
      console.error("Failed to load error reports:", error);
    }
  }
}

// Singleton instance
let errorTrackingService: ErrorTrackingService | null = null;

export function createErrorTrackingService(): ErrorTrackingService {
  if (!errorTrackingService) {
    errorTrackingService = new ErrorTrackingService();
  }
  return errorTrackingService;
}

export function getErrorTrackingService(): ErrorTrackingService | null {
  return errorTrackingService;
}

export default ErrorTrackingService;
