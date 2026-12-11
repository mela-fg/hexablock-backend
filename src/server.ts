import 'dotenv/config';
import { createApp } from './app.js';
import { createAuthDependencies } from './infrastructure/auth_dependencies.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

createApp(createAuthDependencies(process.env)).listen(port, () => {
  console.log(`HexaBlock API listening on port ${port}`);
});
