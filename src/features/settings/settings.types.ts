import type { TKey } from '../../i18n/i18n.types';

export type TAgentId = 'claude-code' | 'codex' | 'cursor' | 'vscode' | 'gemini-cli' | 'claude-desktop';

export interface IAgentGuide {
  id: TAgentId;
  name: string;
  where: TKey;
  snippet: (url: string, token: string) => string;
}
