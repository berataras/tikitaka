import type { IPattern } from './pattern.types';

export type TSyncState = 'online' | 'offline' | 'syncing';

export type TSignInProvider = 'google' | 'apple';

export interface IAccountUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  username: string;
}

export type TUsernameError = 'invalid' | 'taken' | 'offline' | 'failed';

export interface IAccountState {
  user: IAccountUser | null;
  sync: TSyncState;
  pending: number;
}

export type TQueuedWrite = { kind: 'upsert'; pattern: IPattern } | { kind: 'remove'; id: string };

export interface IAccountCache {
  user: IAccountUser | null;
  items: IPattern[];
  queue: TQueuedWrite[];
}

export interface ICacheStore {
  read: () => Promise<unknown>;
  write: (cache: IAccountCache) => Promise<void>;
}

export interface IApiClientOptions {
  baseUrl: string;
  token?: () => string | null;
}

export interface IAgentToken {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface ICreatedToken {
  token: IAgentToken;
  secret: string;
}

export interface IApiClient {
  me: () => Promise<IAccountUser>;
  listPatterns: () => Promise<IPattern[]>;
  putPattern: (pattern: IPattern) => Promise<IPattern>;
  deletePattern: (id: string) => Promise<void>;
  importPatterns: (items: IPattern[]) => Promise<IPattern[]>;
  deleteAccount: () => Promise<void>;
  updateUsername: (username: string) => Promise<IAccountUser>;
  signOut: () => Promise<void>;
  exchangeCode: (code: string) => Promise<string>;
  listTokens: () => Promise<IAgentToken[]>;
  createToken: (name: string) => Promise<ICreatedToken>;
  revokeToken: (id: string) => Promise<void>;
}

export interface IAccountRepositoryOptions {
  client: IApiClient;
  store: ICacheStore;
  onUnauthorized: () => void;
  pollMs?: number;
}
