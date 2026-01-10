export interface ErrorReport {
  id: string;
  timestamp: string;
  message: string;
  stack?: string;
  userAgent?: string;
  userId?: string;
  gameId?: string;
  sessionId: string;
  severity: "low" | "medium" | "high" | "critical";
  category: "crash" | "error" | "warning" | "performance";
  context?: Record<string, any>;
}

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: "ms" | "bytes" | "count" | "percentage";
  timestamp: string;
  tags?: Record<string, string>;
}

export class ErrorTracker {
  private static instance: ErrorTracker;
  private sessionId: string;
  private errorQueue: ErrorReport[] = [];
  private metricsQueue: PerformanceMetric[] = [];
  private isOnline: boolean = true;

  private constructor() {
    this.sessionId = this.generateSessionId();
    this.setupGlobalHandlers();
    this.setupPerformanceMonitoring();
  }

  static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker();
    }
    return ErrorTracker.instance;
  }

  private generateSessionId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private setupGlobalHandlers(): void {
    // Handle uncaught JavaScript errors
    if (typeof window !== "undefined") {
      window.onerror = (
        message: string | Event,
        source?: string,
        lineno?: number,
        colno?: number,
        error?: Error
      ) => {
        // Handle string messages properly
        const errorMessage =
          typeof message === "string"
            ? message
            : (message as Event).message || "Unknown error";

        this.reportError({
          message: errorMessage,
          stack: error instanceof Error ? error.stack : undefined,
          context: { source, lineno, colno },
        });
      };

      // Handle unhandled promise rejections
      window.onunhandledrejection = (event) => {
        this.reportError({
          message: event.reason?.message || "Unhandled promise rejection",
          stack: event.reason?.stack,
          severity: "high",
          category: "error",
          context: { reason: event.reason },
        });
      };
    }
  }

  private setupPerformanceMonitoring(): void {
    // Monitor page load performance
    if (typeof window !== "undefined" && "performance" in window) {
      window.addEventListener("load", () => {
        setTimeout(() => {
          const navigation = performance.getEntriesByType(
            "navigation"
          )[0] as PerformanceNavigationTiming;
          if (navigation) {
            this.recordMetric(
              "page_load_time",
              navigation.loadEventEnd - navigation.loadEventStart,
              "ms"
            );
            this.recordMetric(
              "dom_content_loaded",
              navigation.domContentLoadedEventEnd -
                navigation.domContentLoadedEventStart,
              "ms"
            );
            this.recordMetric(
              "first_paint",
              navigation.responseStart - navigation.requestStart,
              "ms"
            );
          }
        }, 0);
      });
    }
  }

  reportError(error: Partial<ErrorReport>): void {
    const errorReport: ErrorReport = {
      id: this.generateErrorId(),
      timestamp: new Date().toISOString(),
      message: error.message || "Unknown error",
      stack: error.stack,
      severity: error.severity || "medium",
      category: error.category || "error",
      sessionId: this.sessionId,
      userAgent:
        typeof navigator !== "undefined" ? navigator.userAgent : undefined,
      context: error.context,
    };

    this.errorQueue.push(errorReport);
    this.flushErrors();
  }

  recordMetric(
    name: string,
    value: number,
    unit: PerformanceMetric["unit"],
    tags?: Record<string, string>
  ): void {
    const metric: PerformanceMetric = {
      name,
      value,
      unit,
      timestamp: new Date().toISOString(),
      tags,
    };

    this.metricsQueue.push(metric);

    // Flush metrics every 10 metrics or every 30 seconds
    if (this.metricsQueue.length >= 10) {
      this.flushMetrics();
    } else {
      setTimeout(() => this.flushMetrics(), 30000);
    }
  }

  private async flushErrors(): Promise<void> {
    if (this.errorQueue.length === 0 || !this.isOnline) return;

    const errors = [...this.errorQueue];
    this.errorQueue = [];

    try {
      // In a real implementation, this would send to your error tracking service
      await this.sendToErrorService(errors);
    } catch (sendError) {
      console.error("Failed to send error reports:", sendError);
      // Re-queue errors if send failed
      this.errorQueue.unshift(...errors);
    }
  }

  private async flushMetrics(): Promise<void> {
    if (this.metricsQueue.length === 0 || !this.isOnline) return;

    const metrics = [...this.metricsQueue];
    this.metricsQueue = [];

    try {
      // In a real implementation, this would send to your metrics service
      await this.sendToMetricsService(metrics);
    } catch (sendError) {
      console.error("Failed to send metrics:", sendError);
      // Re-queue metrics if send failed
      this.metricsQueue.unshift(...metrics);
    }
  }

  private async sendToErrorService(errors: ErrorReport[]): Promise<void> {
    // Simulate sending to error tracking service
    console.log("📊 Sending error reports:", errors.length);

    // In production, this would be an actual API call
    // await fetch('https://errors.scotlandyard.app/api/errors', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ errors }),
    // });
  }

  private async sendToMetricsService(
    metrics: PerformanceMetric[]
  ): Promise<void> {
    // Simulate sending to metrics service
    console.log("📈 Sending performance metrics:", metrics.length);

    // In production, this would be an actual API call
    // await fetch('https://metrics.scotlandyard.app/api/metrics', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ metrics }),
    // });
  }

  private generateErrorId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Public API methods
  trackUserAction(action: string, context?: Record<string, any>): void {
    this.recordMetric(`user_action_${action}`, 1, "count", context);
  }

  trackScreenView(screen: string): void {
    this.recordMetric(`screen_view_${screen}`, 1, "count");
  }

  trackPerformance(operation: string, duration: number): void {
    this.recordMetric(`performance_${operation}`, duration, "ms");
  }

  setOnlineStatus(isOnline: boolean): void {
    this.isOnline = isOnline;
    if (isOnline) {
      // Flush queued data when coming back online
      this.flushErrors();
      this.flushMetrics();
    }
  }

  getSessionId(): string {
    return this.sessionId;
  }

  // Manual error reporting
  reportCustomError(
    message: string,
    severity: ErrorReport["severity"] = "medium",
    context?: Record<string, any>
  ): void {
    this.reportError({
      message,
      severity,
      category: "error",
      context,
    });
  }
}

// Global error tracking instance
export const errorTracker = ErrorTracker.getInstance();

// Convenience functions for common tracking
export const trackError = (
  error: Error | string,
  context?: Record<string, any>
) => {
  const message = error instanceof Error ? error.message : error;
  const stack = error instanceof Error ? error.stack : undefined;

  errorTracker.reportError({
    message,
    stack,
    severity: "medium",
    category: "error",
    context,
  });
};

export const trackPerformance = (operation: string, startTime: number) => {
  const duration = Date.now() - startTime;
  errorTracker.trackPerformance(operation, duration);
};

export const trackUserAction = (
  action: string,
  context?: Record<string, any>
) => {
  errorTracker.trackUserAction(action, context);
};
