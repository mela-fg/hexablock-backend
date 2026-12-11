import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { LoggingUseCaseDecorator } from './adapters/aop/logging_use_case_decorator.js';
import { AuthController } from './adapters/controllers/auth_controller.js';
import type { ILogger } from './adapters/logging/i_logger.js';
import { errorMiddleware } from './adapters/middleware/error_middleware.js';
import type { IPasswordHasher } from './application/ports/i_password_hasher.js';
import type { ITokenProvider } from './application/ports/i_token_provider.js';
import type { IUserRepository } from './application/ports/i_user_repository.js';
import { LoginUseCase } from './application/use_cases/login_use_case.js';
import { RegisterUserUseCase } from './application/use_cases/register_user_use_case.js';
import { ConsoleLogger } from './infrastructure/logging/console_logger.js';

export interface AuthDependencies {
  users: IUserRepository;
  hasher: IPasswordHasher;
  tokens: ITokenProvider;
  logger?: ILogger;
}

/** Application factory: testable without listening on a network port. */
export function createApp(auth?: AuthDependencies) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_request, response) => {
    response.status(200).json({
      success: true,
      data: { service: 'hexablock-api', status: 'ok' },
      message: 'Service healthy',
    });
  });

  if (auth) {
    const { users, hasher, tokens } = auth;
    const logger = auth.logger ?? new ConsoleLogger();
    const controller = new AuthController(
      new LoggingUseCaseDecorator(
        new RegisterUserUseCase(users, hasher, tokens, randomUUID, () => new Date()),
        logger,
        'RegisterUserUseCase',
      ),
      new LoggingUseCaseDecorator(
        new LoginUseCase(users, hasher, tokens),
        logger,
        'LoginUseCase',
      ),
    );
    app.post('/auth/register', controller.register);
    app.post('/auth/login', controller.login);
  }

  app.use(errorMiddleware);
  return app;
}
