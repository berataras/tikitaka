const os = require('os');
const path = require('path');

const DEFAULT_SOCKET = path.join(os.homedir(), 'Library', 'Application Support', 'Tikitaka', 'mcp.sock');

const socketPath = () => process.env.TIKITAKA_SOCKET || DEFAULT_SOCKET;

module.exports = { socketPath };
