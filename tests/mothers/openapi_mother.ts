export const OpenApiMother = {
  operations() {
    return [
      { path: '/health', method: 'get', status: 200, errors: [], requiresJwt: false },
      { path: '/auth/register', method: 'post', status: 201, errors: [400, 409, 500], requiresJwt: false },
      { path: '/auth/login', method: 'post', status: 200, errors: [400, 401, 500], requiresJwt: false },
      { path: '/progress', method: 'get', status: 200, errors: [400, 401, 500], requiresJwt: true },
      { path: '/progress', method: 'put', status: 200, errors: [400, 401, 500], requiresJwt: true },
      { path: '/leaderboard', method: 'get', status: 200, errors: [400, 500], requiresJwt: false },
      { path: '/leaderboard', method: 'post', status: 201, errors: [400, 401, 500], requiresJwt: true },
      { path: '/levels', method: 'get', status: 200, errors: [400, 500], requiresJwt: false },
      { path: '/levels/{id}', method: 'get', status: 200, errors: [400, 404, 500], requiresJwt: false },
    ];
  },
};
