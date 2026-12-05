import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';

/**
 * SSR-safe storage for the JWT access token.
 *
 * - Works in the browser (localStorage) and no-ops on the server.
 * - Keeps backward compatibility with the legacy `token` key that the
 *   previous interceptor implementation was reading.
 * - Stores the expiry date so callers can proactively refresh.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly _platformId = inject(PLATFORM_ID);

  private readonly TOKEN_KEY = 'access_token';
  private readonly EXPIRES_AT_KEY = 'access_token_expires_at';
  private readonly LEGACY_TOKEN_KEY = 'token';

  private get _isBrowser(): boolean {
    return isPlatformBrowser(this._platformId);
  }

  getToken(): string | null {
    if (!this._isBrowser) {
      return null;
    }

    const token = localStorage.getItem(this.TOKEN_KEY);

    if (token) {
      return token;
    }

    // One-time migration from the legacy key.
    const legacyToken = localStorage.getItem(this.LEGACY_TOKEN_KEY);

    if (legacyToken) {
      localStorage.setItem(this.TOKEN_KEY, legacyToken);
      localStorage.removeItem(this.LEGACY_TOKEN_KEY);
      return legacyToken;
    }

    return null;
  }

  setToken(token: string, expiresAt?: string | null): void {
    if (!this._isBrowser || !token) {
      return;
    }

    localStorage.setItem(this.TOKEN_KEY, token);

    if (expiresAt) {
      localStorage.setItem(this.EXPIRES_AT_KEY, expiresAt);
    }
  }

  getExpiresAt(): string | null {
    if (!this._isBrowser) {
      return null;
    }

    return localStorage.getItem(this.EXPIRES_AT_KEY);
  }

  isExpired(clockSkewSeconds = 30): boolean {
    const expiresAt = this.getExpiresAt();

    if (!expiresAt) {
      return false;
    }

    const expiresAtMs = new Date(expiresAt).getTime();

    if (Number.isNaN(expiresAtMs)) {
      return false;
    }

    return expiresAtMs - clockSkewSeconds * 1000 <= Date.now();
  }

  clear(): void {
    if (!this._isBrowser) {
      return;
    }

    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.EXPIRES_AT_KEY);
    localStorage.removeItem(this.LEGACY_TOKEN_KEY);
  }
}
