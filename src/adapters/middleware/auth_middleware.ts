import type { RequestHandler } from 'express';

import { AuthenticationError } from '../../application/auth_errors.js';
import type { ITokenProvider } from '../../application/ports/i_token_provider.js';

export class AuthMiddleware {
  constructor(private readonly tokens: ITokenProvider) {}

  authenticate: RequestHandler = (request, response, next) => {
    const token = /^Bearer +([^\s]+)$/i.exec(request.get('authorization') ?? '')?.[1];
    if (!token) throw new AuthenticationError('Bearer token required');

    response.locals.userId = this.tokens.verify(token).sub;
    next();
  };
}
