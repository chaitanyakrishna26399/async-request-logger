import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, Subscriber } from 'rxjs';
import { RequestLogger } from './logger';
import { randomUUID } from 'crypto';

export interface RequestIdInterceptorOptions {
  /**
   * Header name to look for the request ID
   * @default 'x-request-id'
   */
  headerName?: string;
  
  /**
   * Function to generate a request ID if not found in headers
   * @default randomUUID
   */
  generateId?: () => string;

  /**
   * Whether to set the request ID in the response header
   * @default true
   */
  setResponseHeader?: boolean;
}

/**
 * NestJS Interceptor to capture and store request IDs using AsyncLocalStorage
 */
@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  private readonly headerName: string;
  private readonly generateId: () => string;
  private readonly setResponseHeader: boolean;

  constructor(options: RequestIdInterceptorOptions = {}) {
    this.headerName = options.headerName || 'x-request-id';
    this.generateId = options.generateId || randomUUID;
    this.setResponseHeader = options.setResponseHeader ?? true;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const response = httpContext.getResponse();

    // Get request ID from header or generate a new one
    const requestId = request.headers[this.headerName] || this.generateId();

    // Set response header if enabled
    if (this.setResponseHeader) {
      response.setHeader(this.headerName, requestId);
    }

    // Attach to request object for easy access
    request.requestId = requestId;

    // Create a promise that will handle the async context
    return new Observable((subscriber: Subscriber<any>) => {
      RequestLogger.runWithContext({ requestId }, () => {
        const subscription = next.handle().subscribe({
          next: (value: any) => subscriber.next(value),
          error: (err: any) => subscriber.error(err),
          complete: () => subscriber.complete(),
        });

        return () => subscription.unsubscribe();
      });
    });
  }
}

/**
 * Injectable NestJS service that wraps the RequestLogger
 */
@Injectable()
export class LoggerService extends RequestLogger {
  constructor() {
    super({ serviceName: 'nest-app' });
  }
}
