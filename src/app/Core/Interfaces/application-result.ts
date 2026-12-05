export interface ApplicationResult<T> {
  succeed: boolean;
  message?: string;
  data: T;
}
