import type { ErrorRequestHandler } from 'express';

import { AuthenticationError, ConflictError, ValidationError } from '../../application/auth_errors.js';

export const errorMiddleware: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  let status = 500;
  let message = 'Internal server error';
  if (error instanceof ValidationError) {
    status = 400;
    message = error.message;
  } else if (error instanceof AuthenticationError) {
    status = 401;
    message = error.message;
  } else if (error instanceof ConflictError) {
    status = 409;
    message = error.message;
  } else if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
    status = 400;
    message = 'Invalid request body';
  }

  response.status(status).json({ success: false, data: null, message });
};
