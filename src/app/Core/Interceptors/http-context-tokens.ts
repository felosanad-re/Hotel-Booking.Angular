import { HttpContextToken } from '@angular/common/http';

/**
 * Marks a request that must bypass the bearer-token logic entirely.
 * Used for anonymous endpoints (login/register) and for the refresh call itself
 * to prevent an infinite 401 → refresh → 401 loop.
 */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

/**
 * Marks a request that has already been retried after a token refresh,
 * so a second 401 is propagated to `ErrorHandlerService` instead of looping.
 */
export const RETRIED_REQUEST = new HttpContextToken<boolean>(() => false);
