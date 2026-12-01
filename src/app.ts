import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

/** Application factory: testable without listening on a network port. */
export function createApp() {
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

  return app;
}
