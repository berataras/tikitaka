import os from 'node:os';
import path from 'node:path';

const DEFAULT_SOCKET = path.join(os.homedir(), 'Library', 'Application Support', 'Tikitaka', 'mcp.sock');

export const socketPath = () => process.env.TIKITAKA_SOCKET || DEFAULT_SOCKET;
