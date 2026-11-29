import type { TAgentStatus } from '../../shared/ipc.types';

export type TClientStatus = Exclude<TAgentStatus, 'error'>;

export interface IMcpEntry {
  command: string;
  args: string[];
  env?: Record<string, string>;
}

export interface IClientSpec {
  id: string;
  name: string;
  file: string;
  detect: string[];
}

export interface IClientFormat {
  read: (text: string | null) => unknown;
  write: (text: string | null, entry: IMcpEntry | null) => string;
}

export interface IJsonClientSpec extends IClientSpec {
  key?: string;
  toConfig?: (entry: IMcpEntry) => unknown;
}

export interface IAgentClient {
  id: string;
  name: string;
  file: string;
  status: (entry: IMcpEntry) => Promise<TClientStatus>;
  connect: (entry: IMcpEntry) => Promise<void>;
  disconnect: () => Promise<void>;
}
