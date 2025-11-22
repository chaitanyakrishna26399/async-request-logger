import { AsyncLocalStorage } from 'async_hooks';

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export interface LogContext {
  requestId?: string;
  [key: string]: any;
}

export interface LoggerOptions {
  serviceName?: string;
  enableColors?: boolean;
}

export class RequestLogger {
  private static asyncLocalStorage = new AsyncLocalStorage<LogContext>();
  private serviceName: string;
  private enableColors: boolean;

  constructor(options: LoggerOptions = {}) {
    this.serviceName = options.serviceName || 'app';
    this.enableColors = options.enableColors ?? true;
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
        logObject.context = otherContext;
      }
    }

    if (meta) {
      logObject.meta = meta;
    }

    const colorCode = this.getColorCode(level);
    const resetColor = this.resetColor();
    
    return `${colorCode}${JSON.stringify(logObject)}${resetColor}`;
  }

  debug(message: string, meta?: any): void {
    console.log(this.formatLog(LogLevel.DEBUG, message, meta));
  }

  info(message: string, meta?: any): void {
    console.log(this.formatLog(LogLevel.INFO, message, meta));
  }

  warn(message: string, meta?: any): void {
    console.warn(this.formatLog(LogLevel.WARN, message, meta));
  }

  error(message: string, meta?: any): void {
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
