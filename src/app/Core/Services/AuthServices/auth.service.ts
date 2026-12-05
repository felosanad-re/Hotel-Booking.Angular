import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApplicationResult } from '../../Interfaces/application-result';
import { CheckAccountRequest } from '../../Interfaces/Auth/Requests/check-account-request';
import { CheckEmailConfirmationRequest } from '../../Interfaces/Auth/Requests/check-email-confirmation-request';
import { CheckOTPRequest } from '../../Interfaces/Auth/Requests/check-otprequest';
import { ConfirmAccountRequest } from '../../Interfaces/Auth/Requests/confirm-account-request';
import { LoginRequest } from '../../Interfaces/Auth/Requests/login-request';
import { RegisterRequest } from '../../Interfaces/Auth/Requests/register-request';
import { ResetPasswordRequest } from '../../Interfaces/Auth/Requests/reset-password-request';
import { CheckAccountResponse } from '../../Interfaces/Auth/Responses/check-account-response';
import { CheckEmailConfirmationResponse } from '../../Interfaces/Auth/Responses/check-email-confirmation-response';
import { CheckOTPResponse } from '../../Interfaces/Auth/Responses/check-otpresponse';
import { LoginResponse } from '../../Interfaces/Auth/Responses/login-response';
import { RegisterResponse } from '../../Interfaces/Auth/Responses/register-response';
import { ResetPasswordResponse } from '../../Interfaces/Auth/Responses/reset-password-response';
import { RefreshTokenResponse } from '../../Interfaces/RefreshToken/refresh-token-response';
import { SKIP_AUTH } from '../../Interceptors/http-context-tokens';
import { TokenStorageService } from '../token-storage.service';

/**
 * Auth API client.
 *
 * All endpoints live under `${environment.apiUrl}/Auth/...`.
 * Anonymous endpoints (login/register/refresh) explicitly opt out of the bearer
 * interceptor via the `SKIP_AUTH` HTTP context token.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly _http = inject(HttpClient);
  private readonly _tokenStorage = inject(TokenStorageService);

  /** Context used for endpoints that must not carry an Authorization header. */
  private get _anonymousContext(): HttpContext {
    return new HttpContext().set(SKIP_AUTH, true);
  }

  login(request: LoginRequest): Observable<ApplicationResult<LoginResponse>> {
    return this._http
      .post<
        ApplicationResult<LoginResponse>
      >(`${environment.apiUrl}/Auth/Login`, request, { context: this._anonymousContext })
      .pipe(
        tap((result) => {
          if (result?.succeed && result.data?.accessToken) {
            this._tokenStorage.setToken(
              result.data.accessToken,
              result.data.expiresAt,
            );
          }
        }),
      );
  }

  register(
    request: RegisterRequest,
  ): Observable<ApplicationResult<RegisterResponse>> {
    return this._http.post<ApplicationResult<RegisterResponse>>(
      `${environment.apiUrl}/Auth/Register`,
      request,
      { context: this._anonymousContext },
    );
  }

  logOut(): Observable<string> {
    return this._http
      .post<string>(
        `${environment.apiUrl}/Auth/logout`,
        {},
        { withCredentials: true },
      )
      .pipe(tap(() => this._tokenStorage.clear()));
  }

  confirmAccount(
    request: ConfirmAccountRequest,
  ): Observable<ApplicationResult<boolean>> {
    return this._http.post<ApplicationResult<boolean>>(
      `${environment.apiUrl}/Auth/Confirm`,
      request,
    );
  }

  checkAccount(
    request: CheckAccountRequest,
  ): Observable<ApplicationResult<CheckAccountResponse>> {
    return this._http.post<ApplicationResult<CheckAccountResponse>>(
      `${environment.apiUrl}/Auth/CheckAccount`,
      request,
      { context: this._anonymousContext },
    );
  }

  checkEmailConfirmation(
    request: CheckEmailConfirmationRequest,
  ): Observable<ApplicationResult<CheckEmailConfirmationResponse>> {
    return this._http.post<ApplicationResult<CheckEmailConfirmationResponse>>(
      `${environment.apiUrl}/Auth/CheckEmailConfirmation`,
      request,
      { context: this._anonymousContext },
    );
  }

  checkOtp(
    request: CheckOTPRequest,
  ): Observable<ApplicationResult<CheckOTPResponse>> {
    return this._http.post<ApplicationResult<CheckOTPResponse>>(
      `${environment.apiUrl}/Auth/CheckOTP`,
      request,
      { context: this._anonymousContext },
    );
  }

  resetPassword(
    request: ResetPasswordRequest,
  ): Observable<ApplicationResult<ResetPasswordResponse>> {
    return this._http.post<ApplicationResult<ResetPasswordResponse>>(
      `${environment.apiUrl}/Auth/ResetPassword`,
      request,
      { context: this._anonymousContext },
    );
  }

  refreshToken(): Observable<ApplicationResult<RefreshTokenResponse>> {
    return this._http
      .post<ApplicationResult<RefreshTokenResponse>>(
        `${environment.apiUrl}/Auth/refresh-token`,
        {},
        {
          withCredentials: true,
          context: this._anonymousContext,
        },
      )
      .pipe(
        tap((result) => {
          if (result?.data?.accessToken) {
            this._tokenStorage.setToken(
              result.data.accessToken,
              result.data.expiresAt,
            );
          }
        }),
      );
  }

  /** Clears locally stored credentials. */
  clearSession(): void {
    this._tokenStorage.clear();
  }
}
