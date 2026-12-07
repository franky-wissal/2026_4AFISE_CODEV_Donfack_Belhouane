/**
 * Authentication token source.
 *
 * The contract requires `Authorization: Bearer <token>` on mutating endpoints
 * (docs/api-contracts.md §3), but no login endpoint exists yet (INT-05).
 * The token is therefore held in memory only and set at runtime.
 * No token is ever hardcoded or read from committed configuration.
 */

export interface TokenProvider {
  getToken(): string | null;
}

class InMemoryTokenProvider implements TokenProvider {
  private token: string | null = null;

  getToken(): string | null {
    return this.token;
  }

  setToken(token: string | null): void {
    const trimmed = token?.trim();
    this.token = trimmed ? trimmed : null;
  }
}

export const tokenStore = new InMemoryTokenProvider();

export function setAccessToken(token: string | null): void {
  tokenStore.setToken(token);
}

export function clearAccessToken(): void {
  tokenStore.setToken(null);
}
