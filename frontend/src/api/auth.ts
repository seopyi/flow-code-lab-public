import type { LoginInput, SignupInput, UserResponse } from '../types/auth';
export class ApiError extends Error {
  constructor(message: string, public status: number, public field?: string) { super(message); }
}
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(`/api/auth/${path}`, { credentials: 'same-origin', ...options }); }
  catch { throw new ApiError('서버에 연결할 수 없습니다. 연결을 확인하고 다시 시도해 주세요.', 0); }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(result?.message || '잠시 후 다시 시도해 주세요.', response.status, result?.field);
  if (!result) throw new ApiError('서버 응답을 확인할 수 없습니다.', 0);
  return result as T;
}
async function post<T>(path: string, body?: unknown): Promise<T> {
  // Fetch on every mutation: authentication rotates both the session ID and CSRF token.
  const csrf = await request<{ token: string; headerName: string }>('csrf');
  return request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token }, body: JSON.stringify(body || {}) });
}
export const authApi = {
  me: () => request<UserResponse>('me'),
  login: (input: LoginInput) => post<UserResponse>('login', input),
  signup: (input: SignupInput) => post<UserResponse>('signup', input),
  logout: () => post<{ ok: boolean }>('logout'),
};
