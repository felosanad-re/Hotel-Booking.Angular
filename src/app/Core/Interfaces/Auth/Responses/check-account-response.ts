export interface CheckAccountResponse {
  exists: boolean;
  requiresOTP: boolean;
  canResetPassword: boolean;
  token: boolean;
}
