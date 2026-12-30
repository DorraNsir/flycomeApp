import {
  type Account,
  type ApiErrorBody,
  type Boutique,
  type FieldErrors,
  type LoginRequest,
  type LoginResponse,
  PATENTE_FIELD,
  type Registration,
} from '@flycome/shared';
import { File } from 'expo-file-system';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const TIMEOUT_MS = 20_000;

/** A failed request. `message` can be shown to the user. `status` is 0 without a response. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
  }
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError('Connexion impossible. Vérifiez votre réseau et réessayez.', 0);
  } finally {
    clearTimeout(timer);
  }
  if (response.ok) return response;

  if (response.status === 413) throw new ApiError('La photo est trop lourde (5 Mo maximum)', 413);
  const body: Partial<ApiErrorBody> =
    response.status < 500 ? await response.json().catch(() => ({})) : {};
  throw new ApiError(
    body.message ?? 'Une erreur est survenue. Réessayez dans un instant.',
    response.status,
    body.fieldErrors,
  );
}

const withToken = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Calls the routes that need a logged-in account. Get it from `useSession`. */
export interface ApiClient {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
  /** Source of an <Image> that needs the session. */
  image: (path: string) => { uri: string; headers: Record<string, string> };
}

export function createApiClient(token: string, onUnauthorized: () => void): ApiClient {
  async function send<T>(path: string, init?: RequestInit): Promise<T> {
    try {
      const response = await request(path, {
        ...init,
        headers: { ...withToken(token), 'Content-Type': 'application/json' },
      });
      return await response.json();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) onUnauthorized();
      throw error;
    }
  }
  return {
    get: (path) => send(path),
    post: (path, body = {}) => send(path, { method: 'POST', body: JSON.stringify(body) }),
    put: (path, body) => send(path, { method: 'PUT', body: JSON.stringify(body) }),
    image: (path) => ({ uri: `${API_URL}${path}`, headers: withToken(token) }),
  };
}

export async function fetchBoutiques(): Promise<Boutique[]> {
  return (await request('/boutiques')).json();
}

export async function register(data: Registration, patenteUri: string | null): Promise<void> {
  const form = new FormData();
  for (const [field, value] of Object.entries(data)) form.append(field, value);
  if (patenteUri) form.append(PATENTE_FIELD, new File(patenteUri));
  await request('/auth/register', { method: 'POST', body: form });
}

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  return response.json();
}

export async function fetchAccount(token: string): Promise<Account> {
  return (await request('/auth/me', { headers: withToken(token) })).json();
}

export async function logout(token: string): Promise<void> {
  await request('/auth/logout', { method: 'POST', headers: withToken(token) });
}
