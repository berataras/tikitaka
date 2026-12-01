import type { TSignInProvider } from './account.types';
import type { IPattern } from './pattern.types';

export type TAgentStatus = 'connected' | 'outdated' | 'not_connected' | 'not_installed' | 'error';

export interface IAgentInfo {
  id: string;
  name: string;
  file: string;
  status: TAgentStatus;
  error?: string;
}

export interface IPatternsApi {
  load: () => unknown;
  importLegacy: (items: unknown[]) => unknown;
  save: (pattern: IPattern) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  onChange: (fn: (items: unknown) => void) => () => void;
}

export interface IAgentsApi {
  list: () => Promise<unknown>;
  connect: (id: string) => Promise<unknown>;
  disconnect: (id: string) => Promise<unknown>;
  copyConfig: () => Promise<unknown>;
}

export interface IAccountApi {
  get: () => Promise<unknown>;
  signIn: (provider: TSignInProvider) => Promise<unknown>;
  signOut: () => Promise<unknown>;
  deleteAccount: () => Promise<unknown>;
  updateUsername: (username: string) => Promise<unknown>;
  onChange: (fn: (state: unknown) => void) => () => void;
}

export interface ITokensApi {
  mcpUrl: string;
  list: () => Promise<unknown>;
  create: (name: string) => Promise<unknown>;
  revoke: (id: string) => Promise<unknown>;
}

export interface IDesktopApi {
  platform: 'desktop';
  patterns: IPatternsApi;
  agents: IAgentsApi;
  account: IAccountApi;
}

export interface IWebApi {
  platform: 'web';
  patterns: IPatternsApi;
  tokens: ITokensApi;
  account: IAccountApi;
}

export type TTikitakaApi = IDesktopApi | IWebApi;
