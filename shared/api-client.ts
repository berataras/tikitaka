import { CodedError } from './errors';
import { fixPattern, isArray, isRecord } from './pattern-core';
import type { IAccountUser, IAgentToken, IApiClient, IApiClientOptions } from './account.types';
import type { IPattern } from './pattern.types';

export const OFFLINE = 'offline';
export const UNAUTHORIZED = 'unauthorized';

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function toUser(v: unknown): IAccountUser {
  if (!isRecord(v) || typeof v.id !== 'string') throw new CodedError('bad_response', 'Invalid user.');
  return { id: v.id, name: str(v.name), email: str(v.email), image: typeof v.image === 'string' ? v.image : null, username: str(v.username) };
}

function toToken(v: unknown): IAgentToken {
  if (!isRecord(v) || typeof v.id !== 'string') throw new CodedError('bad_response', 'Invalid token.');
  return { id: v.id, name: str(v.name), createdAt: str(v.createdAt), lastUsedAt: typeof v.lastUsedAt === 'string' ? v.lastUsedAt : null };
}

const toPatterns = (v: unknown) => (isRecord(v) && isArray(v.items) ? v.items.map(fixPattern) : []);

export function createApiClient({ baseUrl, token }: IApiClientOptions): IApiClient {
  async function request(method: string, path: string, body?: unknown): Promise<unknown> {
    const headers: Record<string, string> = {};
    const bearer = token ? token() : null;
    if (bearer) headers.authorization = `Bearer ${bearer}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: bearer ? 'omit' : 'include',
      });
    } catch (err) {
      throw new CodedError(OFFLINE, err instanceof Error ? err.message : 'Network error.');
    }
    if (res.status === 401) throw new CodedError(UNAUTHORIZED, 'Not signed in.');
    const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      const message = isRecord(data) && typeof data.error === 'string' ? data.error : `Request failed (${res.status}).`;
      const code = isRecord(data) && typeof data.code === 'string' ? data.code : 'rejected';
      throw new CodedError(res.status >= 500 ? OFFLINE : code, message);
    }
    return data;
  }

  return {
    me: async () => toUser(await request('GET', '/api/me')),
    listPatterns: async () => toPatterns(await request('GET', '/api/patterns')),
    putPattern: async (pattern: IPattern) => fixPattern(await request('PUT', `/api/patterns/${encodeURIComponent(pattern.id)}`, pattern)),
    deletePattern: async (id: string) => { await request('DELETE', `/api/patterns/${encodeURIComponent(id)}`); },
    importPatterns: async (items: IPattern[]) => toPatterns(await request('POST', '/api/patterns/import', { items })),
    deleteAccount: async () => { await request('DELETE', '/api/account'); },
    updateUsername: async (username: string) => toUser(await request('PATCH', '/api/me', { username })),
    signOut: async () => { await request('POST', '/api/session/sign-out'); },
    exchangeCode: async (code: string) => {
      const data = await request('POST', '/api/desktop/token', { code });
      if (!isRecord(data) || typeof data.token !== 'string') throw new CodedError('bad_response', 'Invalid token response.');
      return data.token;
    },
    listTokens: async () => {
      const data = await request('GET', '/api/tokens');
      return isRecord(data) && isArray(data.items) ? data.items.map(toToken) : [];
    },
    createToken: async (name: string) => {
      const data = await request('POST', '/api/tokens', { name });
      if (!isRecord(data) || typeof data.secret !== 'string') throw new CodedError('bad_response', 'Invalid token response.');
      return { token: toToken(data.token), secret: data.secret };
    },
    revokeToken: async (id: string) => { await request('DELETE', `/api/tokens/${encodeURIComponent(id)}`); },
  };
}
