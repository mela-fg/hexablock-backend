import { leaderboardLimit } from '../../application/ports/i_score_repository.js';
import { GameId } from '../../domain/game_id.js';

type Schema = Record<string, unknown>;

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const object = (properties: Record<string, Schema>, required = Object.keys(properties)) =>
  ({ type: 'object', required, properties });
const array = (items: Schema) => ({ type: 'array', items });
const json = (schema: Schema, example: unknown) =>
  ({ 'application/json': { schema, example } });
const body = (schema: string, example: unknown) =>
  ({ required: true, content: json(ref(schema), example) });
const success = (description: string, schema: Schema, data: unknown, message: string) => ({
  description,
  content: json(object({ success: { const: true }, data: schema, message: { type: 'string' } }), {
    success: true, data, message,
  }),
});
const error = (message: string, description = message) => ({
  description,
  content: json(ref('ErrorEnvelope'), { success: false, data: null, message }),
});
const unexpected = error('Internal server error');
const unauthorized = error('Bearer token required', 'Bearer token missing, invalid or expired');
const publicOperation: [] = [];
const bearerSecurity = [{ BearerAuth: [] }];
const gameParameter = { $ref: '#/components/parameters/GameId' };

const text = { type: 'string' };
const uuid = { type: 'string', format: 'uuid' };
const dateTime = { type: 'string', format: 'date-time' };
const email = { type: 'string', format: 'email' };
const levelId = { type: 'string', minLength: 1, pattern: '\\S' };
const count = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER };
const gameId = ref('GameId');
const nullable = (schema: Schema) => ({ anyOf: [schema, { type: 'null' }] });

const username = { type: 'string', pattern: '^[a-z0-9_]{3,20}$' };
const registrationUsername = {
  type: 'string', pattern: '^\\s*[A-Za-z0-9_]{3,20}\\s*$',
  description: 'Required. Trimmed and stored in lowercase. Usernames are unique ignoring case.',
};
const credentials = { email: 'player@example.com', password: 'example-password' };
const userId = '018f00ad-2b94-4e81-98c8-138b1c6b159a';
const timestamp = '2026-12-12T12:00:00.000Z';
const session = { userId, email: credentials.email, username: 'player_01', accessToken: '<access-token>' };
const progressInput = {
  gameId: GameId.hexaLines, bestScore: 120, completedLevels: ['level-1'], starsByLevel: { 'level-1': 3 },
};
const progress = { ...progressInput, userId, updatedAt: timestamp };
const scoreInput = { gameId: GameId.hexaLines, levelId: 'level-1', score: 120 };
const score = {
  ...scoreInput, id: 'e7899435-63f0-4df6-9cee-ce6ed6abd48b', userId, achievedAt: timestamp,
};
const level = { gameId: GameId.hexaFit, levelId: 'example-id', version: 1, definition: {} };

const progressFields = {
  gameId, bestScore: count, completedLevels: array(levelId), starsByLevel: {
    type: 'object', propertyNames: levelId, additionalProperties: count,
  },
};

export const openApiSpec = {
  openapi: '3.1.1',
  info: {
    title: 'HexaBlock Suite API',
    version: '0.1.0',
    description: 'REST API for authentication, progress, submitted scores and generic level reads.',
  },
  servers: [{ url: '/' }],
  paths: {
    '/health': {
      get: {
        tags: ['Health'], operationId: 'health', summary: 'Check service status', security: publicOperation,
        responses: {
          200: success('Service is running', ref('Health'), { service: 'hexablock-api', status: 'ok' }, 'Service healthy'),
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'], operationId: 'register', summary: 'Register a player', security: publicOperation,
        requestBody: body('Registration', { ...credentials, username: 'Player_01' }),
        responses: {
          201: success('Player registered', ref('Session'), session, 'User registered successfully'),
          400: error('Invalid registration data', 'Invalid JSON body or credentials format'),
          409: {
            description: 'Email or username already registered',
            content: {
              'application/json': {
                schema: ref('ErrorEnvelope'),
                examples: {
                  email: { value: { success: false, data: null, message: 'Email already registered' } },
                  username: { value: { success: false, data: null, message: 'Username already registered' } },
                },
              },
            },
          },
          500: unexpected,
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'], operationId: 'login', summary: 'Start a session', security: publicOperation,
        requestBody: body('Login', credentials),
        responses: {
          200: success('Session started', ref('Session'), session, 'Login successful'),
          400: error('Invalid login data', 'Invalid JSON body or credentials format'),
          401: error('Invalid email or password'),
          500: unexpected,
        },
      },
    },
    '/progress': {
      get: {
        tags: ['Progress'], operationId: 'getProgress', summary: 'Read the authenticated player’s progress',
        security: bearerSecurity, parameters: [gameParameter],
        responses: {
          200: {
            description: 'Progress for this game, or null for a player without saved progress',
            content: {
              'application/json': {
                schema: object({ success: { const: true }, data: nullable(ref('Progress')), message: text }),
                examples: {
                  found: { value: { success: true, data: progress, message: 'Progress found' } },
                  missing: { value: { success: true, data: null, message: 'No progress found' } },
                },
              },
            },
          },
          400: error('Invalid progress query'),
          401: unauthorized,
          500: unexpected,
        },
      },
      put: {
        tags: ['Progress'], operationId: 'upsertProgress', summary: 'Merge progress for a game', security: bearerSecurity,
        description: 'Keeps the highest score, all completed levels and the highest star count per level. The JWT supplies the player ID; the server supplies the timestamp.',
        requestBody: body('ProgressUpdate', progressInput),
        responses: {
          200: success('Progress saved', ref('Progress'), progress, 'Progress saved'),
          400: error('Invalid progress data', 'Invalid JSON body or progress fields'),
          401: unauthorized,
          500: unexpected,
        },
      },
    },
    '/leaderboard': {
      get: {
        tags: ['Leaderboard'], operationId: 'getLeaderboard', summary: 'Read the ranking for a game or level',
        security: publicOperation,
        description: `Returns up to ${leaderboardLimit} submissions ordered by score descending, then achievement time and UUID ascending.`,
        parameters: [gameParameter, {
          name: 'levelId', in: 'query', required: false, schema: levelId,
          description: 'Exact level identifier. Omit it to include every submission for the game.',
          example: 'level-1',
        }],
        responses: {
          200: success('Ranked submissions; an empty ranking returns []',
            { ...array(ref('LeaderboardEntry')), maxItems: leaderboardLimit }, [{ ...score, username: session.username }], 'Leaderboard retrieved'),
          400: error('Invalid leaderboard query'),
          500: unexpected,
        },
      },
      post: {
        tags: ['Leaderboard'], operationId: 'submitScore', summary: 'Submit a client-reported score', security: bearerSecurity,
        description: 'The JWT supplies the player ID. The server generates the score ID and timestamp. Gameplay verification is pending.',
        requestBody: body('ScoreSubmission', scoreInput),
        responses: {
          201: success('Submission stored', ref('Score'), score, 'Score submitted'),
          400: error('Invalid score data', 'Invalid JSON body or score fields'),
          401: unauthorized,
          500: unexpected,
        },
      },
    },
    '/levels': {
      get: {
        tags: ['Levels'], operationId: 'listLevels', summary: 'List generic levels for a game',
        security: publicOperation, parameters: [gameParameter],
        responses: {
          200: success('Levels ordered by levelId; the initial catalog is empty', array(ref('Level')), [], 'Levels retrieved'),
          400: error('Invalid level query'),
          500: unexpected,
        },
      },
    },
    '/levels/{id}': {
      get: {
        tags: ['Levels'], operationId: 'getLevel', summary: 'Read a level for a game', security: publicOperation,
        parameters: [gameParameter, {
          name: 'id', in: 'path', required: true, schema: levelId, description: 'URL-encoded level identifier',
          example: 'example-id',
        }],
        responses: {
          200: success('Level found. The example shows the envelope only.', ref('Level'), level, 'Level retrieved'),
          400: error('Invalid level query'),
          404: error('Level not found'),
          500: unexpected,
        },
      },
    },
  },
  components: {
    securitySchemes: { BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    parameters: {
      GameId: { name: 'gameId', in: 'query', required: true, schema: gameId, example: GameId.hexaLines },
    },
    schemas: {
      GameId: { type: 'string', enum: Object.values(GameId) },
      ErrorEnvelope: object({ success: { const: false }, data: { type: 'null' }, message: text }),
      Health: object({ service: { const: 'hexablock-api' }, status: { const: 'ok' } }),
      Registration: object({ email, username: registrationUsername, password: { ...text, format: 'password', minLength: 8, maxLength: 1024 } }),
      Login: object({ email, password: { ...text, format: 'password', minLength: 1, maxLength: 1024 } }),
      Session: object({ userId: uuid, email, username, accessToken: text }),
      ProgressUpdate: object(progressFields),
      Progress: object({ ...progressFields, userId: uuid, updatedAt: dateTime }),
      ScoreSubmission: object({ gameId, levelId, score: count }, ['gameId', 'score']),
      Score: object({ id: uuid, userId: uuid, gameId, levelId: nullable(levelId), score: count, achievedAt: dateTime }),
      LeaderboardEntry: {
        allOf: [ref('Score'), object({ username })],
        description: 'Ranking submission with the current username. The user ID identifies the player.',
      },
      Level: object({
        gameId, levelId, version: { ...count, minimum: 1 },
        definition: { type: 'object', additionalProperties: true, description: 'Variant-specific JSON interpreted by the game engine.' },
      }),
    },
  },
};
