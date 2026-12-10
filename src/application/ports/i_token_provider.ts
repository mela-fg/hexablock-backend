
/**
 * Data carried in an authentication token.
 */
export interface TokenPayload {
  sub: string;
}

/**
 * Application port for authentication tokens.
 *
 * JWT implementation belongs to Infrastructure.
 */
export interface ITokenProvider {
  sign(payload: TokenPayload): string;

  verify(token: string): TokenPayload;
}
