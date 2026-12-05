import {
  HttpErrorResponse,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import {
  catchError,
  finalize,
  map,
  shareReplay,
  switchMap,
  throwError,
  Observable,
  of,
} from 'rxjs';

import { AuthService } from '../Services/AuthServices/auth.service';
import { TokenStorageService } from '../Services/token-storage.service';
import { RETRIED_REQUEST, SKIP_AUTH } from './http-context-tokens';

/** Shared in-flight refresh, so concurrent 401s trigger a single refresh call. */
let refreshInFlight$: Observable<string> | null = null;

const REFRESH_URL_FRAGMENT = '/Auth/refresh-token';

function withBearerToken(req: HttpRequest<unknown>, token: string) {
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
}

/**
 * 1. Attaches `Authorization: Bearer <token>` to every outgoing request.
 * 2. On `401`, refreshes the access token once (single-flight) and replays the
 *    request. If the refresh fails, the token is cleared and the original error
 *    is propagated to `errorHandlerInterceptor`.
 *
 * `AuthService` is resolved lazily through `Injector` because injecting it
 * directly would create a circular dependency (AuthService → HttpClient →
 * this interceptor).
 */
export const tokenHandlerInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenStorage = inject(TokenStorageService);
  const injector = inject(Injector);

  if (req.context.get(SKIP_AUTH)) {
    return next(req);
  }

  const token = tokenStorage.getToken();
  const authorizedReq = token ? withBearerToken(req, token) : req;

  return next(authorizedReq).pipe(
    catchError((error: unknown) => {
      const shouldRefresh =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !req.context.get(RETRIED_REQUEST) &&
        !req.url.includes(REFRESH_URL_FRAGMENT);

      if (!shouldRefresh) {
        return throwError(() => error);
      }

      return refreshAccessToken(injector, tokenStorage).pipe(
        switchMap((newToken) =>
          next(
            withBearerToken(
              req.clone({
                context: req.context.set(RETRIED_REQUEST, true),
              }),
              newToken,
            ),
          ),
        ),
        catchError(() => {
          tokenStorage.clear();
          // Surface the original 401 so the UI can redirect to login.
          return throwError(() => error);
        }),
      );
    }),
  );
};

function refreshAccessToken(
  injector: Injector,
  tokenStorage: TokenStorageService,
): Observable<string> {
  if (!refreshInFlight$) {
    const authService = injector.get(AuthService);

    refreshInFlight$ = authService.refreshToken().pipe(
      map((result) => {
        const accessToken = result?.data?.accessToken;

        if (!accessToken) {
          throw new Error(
            'Refresh token response did not contain an access token.',
          );
        }

        tokenStorage.setToken(accessToken, result.data.expiresAt);
        return accessToken;
      }),
      finalize(() => {
        refreshInFlight$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }

  return refreshInFlight$;
}

/**
 * Kept for completeness: an empty observable used when no refresh is needed.
 * (Not part of the public API.)
 */
export const noopResponse = of(undefined);
