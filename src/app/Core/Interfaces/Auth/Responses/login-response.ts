export interface LoginResponse {
  userName: string;
  email: string;
  accessToken: string;
  expiresAt: string;
  roles: string[];
}
