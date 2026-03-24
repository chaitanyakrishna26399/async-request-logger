import { AsyncLocalStorage } from 'async_hooks';

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  [LogLevel.DEBUG]: 10,
  [LogLevel.INFO]: 20,
  [LogLevel.WARN]: 30,
  [LogLevel.ERROR]: 40,
};

export interface LogContext {
  requestId?: string;
  [key: string]: any;
}

export interface LoggerOptions {
  serviceName?: string;
  enableColors?: boolean;
  minLevel?: LogLevel;
  redactKeys?: string[];
}

export class RequestLogger {
  private static asyncLocalStorage = new AsyncLocalStorage<LogContext>();
  private serviceName: string;
  private enableColors: boolean;
  private minLevel: LogLevel;
  private redactKeys: Set<string>;

  constructor(options: LoggerOptions = {}) {
    this.serviceName = options.serviceName || 'app';
    this.enableColors = options.enableColors ?? true;
    this.minLevel = options.minLevel ?? LogLevel.DEBUG;
    this.redactKeys = new Set((options.redactKeys ?? []).map((key) => key.toLowerCase()));
  }

  /**
   * Get the AsyncLocalStorage instance
   */
  static getAsyncLocalStorage(): AsyncLocalStorage<LogContext> {
    return RequestLogger.asyncLocalStorage;
  }

  /**
   * Run a function with the given context
   */
  static runWithContext<T>(context: LogContext, fn: () => T): T {
    return RequestLogger.asyncLocalStorage.run(context, fn);
  }

  /**
   * Get the current context
   */
  static getContext(): LogContext | undefined {
    return RequestLogger.asyncLocalStorage.getStore();
  }

  /**
   * Get the current request ID
   */
  static getRequestId(): string | undefined {
    const context = RequestLogger.getContext();
    return context?.requestId;
  }

  /**
   * Set a value in the current context
   */
  static setContextValue(key: string, value: any): void {
    const context = RequestLogger.getContext();
    if (context) {
      context[key] = value;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.minLevel];
  }

  private redactValue(value: any): any {
    if (value === null || value === undefined) {
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.redactValue(item));
    }

    if (typeof value === 'object') {
      const redactedObject: Record<string, any> = {};

      for (const [key, nestedValue] of Object.entries(value)) {
        if (this.redactKeys.has(key.toLowerCase())) {
          redactedObject[key] = '[REDACTED]';
        } else {
          redactedObject[key] = this.redactValue(nestedValue);
        }
      }

      return redactedObject;
    }

    return value;
  }

  private getColorCode(level: LogLevel): string {
    if (!this.enableColors) return '';

    const colors: Record<LogLevel, string> = {
      [LogLevel.DEBUG]: '\x1b[36m', // Cyan
      [LogLevel.INFO]: '\x1b[32m',  // Green
      [LogLevel.WARN]: '\x1b[33m',  // Yellow
      [LogLevel.ERROR]: '\x1b[31m', // Red
    };
    return colors[level];
  }

  private resetColor(): string {
    return this.enableColors ? '\x1b[0m' : '';
  }

  private formatLog(level: LogLevel, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const requestId = RequestLogger.getRequestId();
    const context = RequestLogger.getContext();

    const logObject: any = {
      timestamp,
      level,
      service: this.serviceName,
      message,
    };

    if (requestId) {
      logObject.requestId = requestId;
    }

    if (context) {
      const { requestId: _, ...otherContext } = context;
      if (Object.keys(otherContext).length > 0) {
        logObject.context = this.redactValue(otherContext);
      }
    }

    if (meta) {
      logObject.meta = this.redactValue(meta);
    }

    const colorCode = this.getColorCode(level);
    const resetColor = this.resetColor();

    return `${colorCode}${JSON.stringify(logObject)}${resetColor}`;
  }

  debug(message: string, meta?: any): void {
    if (!this.shouldLog(LogLevel.DEBUG)) return;
    console.log(this.formatLog(LogLevel.DEBUG, message, meta));
  }

  info(message: string, meta?: any): void {
    if (!this.shouldLog(LogLevel.INFO)) return;
    console.log(this.formatLog(LogLevel.INFO, message, meta));
  }

  warn(message: string, meta?: any): void {
    if (!this.shouldLog(LogLevel.WARN)) return;
    console.warn(this.formatLog(LogLevel.WARN, message, meta));
  }

  error(message: string, meta?: any): void {
    if (!this.shouldLog(LogLevel.ERROR)) return;
    console.error(this.formatLog(LogLevel.ERROR, message, meta));
  }

  /**
   * Create a child logger with additional context
   */
  child(additionalContext: Record<string, any>): RequestLogger {
    const currentContext = RequestLogger.getContext();
    if (currentContext) {
      Object.assign(currentContext, additionalContext);
    }
    return this;
  }
}
