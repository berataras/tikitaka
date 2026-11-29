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

export interface ITikitakaApi {
  patterns: IPatternsApi;
  agents: IAgentsApi;
}
