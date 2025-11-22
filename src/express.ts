import { Request, Response, NextFunction } from 'express';
import { RequestLogger } from './logger';
import { randomUUID } from 'crypto';

export interface RequestIdMiddlewareOptions {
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
 * Express middleware to capture and store request IDs using AsyncLocalStorage
 */
export function requestIdMiddleware(options: RequestIdMiddlewareOptions = {}) {
  const {
    headerName = 'x-request-id',
    generateId = randomUUID,
    setResponseHeader = true,
  } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    // Get request ID from header or generate a new one
    const requestId = (req.headers[headerName] as string) || generateId();

    // Set response header if enabled
    if (setResponseHeader) {
      res.setHeader(headerName, requestId);
    }

    // Run the rest of the request within the AsyncLocalStorage context
    RequestLogger.runWithContext({ requestId }, () => {
      next();
    });
  };
}

/**
 * Utility type for Express Request with request ID
 */
export interface RequestWithId extends Request {
  requestId: string;
}

/**
 * Express middleware that also attaches requestId to req object
 */
export function requestIdMiddlewareWithAttach(options: RequestIdMiddlewareOptions = {}) {
  const {
    headerName = 'x-request-id',
    generateId = randomUUID,
    setResponseHeader = true,
  } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    const requestId = (req.headers[headerName] as string) || generateId();

    if (setResponseHeader) {
      res.setHeader(headerName, requestId);
    }

    // Attach to request object
    (req as any).requestId = requestId;

    RequestLogger.runWithContext({ requestId }, () => {
      next();
    });
  };
}
