import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { pino } from 'pino';
import { pinoHttp } from 'pino-http';

// Drizzle puts query values in its message and keeps the original error in
// `cause`. PostgreSQL puts values in `detail`. Both can hold customer data, so
// log only these fields of the original error.
export function describeError(error: Error) {
  const source = error.cause instanceof Error ? error.cause : error;

  return {
    type: source.name,
    code: 'code' in source ? source.code : undefined,
    message: source.message,
    stack: source.stack,
  };
}

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  serializers: { err: describeError },
});

// An order ID opens the order without a login, so it must not reach the logs.
function describePath(url = '') {
  const path = url.split('?')[0];
  return path?.replace(/^(\/api\/orders\/)[^/]+/i, '$1:id');
}

export const requestLogger = pinoHttp({
  logger,
  genReqId: (_req, res) => {
    const requestId = randomUUID();
    res.setHeader('X-Request-Id', requestId);
    return requestId;
  },
  customLogLevel: (_req, res) => (res.statusCode >= 500 ? 'error' : 'info'),
  // Log only these fields: headers, query strings and bodies can hold customer data.
  wrapSerializers: false,
  serializers: {
    err: describeError,
    req: (req: IncomingMessage) => ({
      id: req.id,
      method: req.method,
      path: describePath(req.url),
    }),
    res: (res: ServerResponse) => ({ status: res.statusCode }),
  },
});
