import type { ErrorDetail, ErrorResponse } from '@mini-checkout/contracts';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { z } from 'zod';

// An error whose message is safe to show to the client.
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function toAppError(error: unknown) {
  if (error instanceof AppError) {
    return error;
  }
  if (error instanceof z.ZodError) {
    const details = error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return new AppError(
      400,
      'VALIDATION_ERROR',
      'The request is not valid.',
      details,
    );
  }
  // Express marks requests it cannot read, such as broken JSON, with a 4xx status.
  if (
    error instanceof Error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  ) {
    return new AppError(
      error.status,
      'BAD_REQUEST',
      'The request could not be read.',
    );
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong.');
}

export const notFoundHandler: RequestHandler = () => {
  throw new AppError(404, 'NOT_FOUND', 'This address does not exist.');
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, code, message, details } = toAppError(error);
  if (status >= 500) {
    // The request logger includes this in its log line.
    res.err = error instanceof Error ? error : new Error('Unknown error');
  }

  const body: ErrorResponse = {
    // The request logger always sets a string.
    error: { code, message, details, requestId: req.id as string },
  };
  res.status(status).json(body);
};
