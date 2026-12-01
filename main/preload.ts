import { contextBridge, ipcRenderer } from 'electron';
import type { IpcRendererEvent } from 'electron';
import type { IDesktopApi } from '../shared/ipc.types';

const api: IDesktopApi = {
  platform: 'desktop',
  patterns: {
    load: (): unknown => ipcRenderer.sendSync('patterns:load'),
    importLegacy: (items): unknown => ipcRenderer.sendSync('patterns:import-legacy', items),
    save: (pattern) => ipcRenderer.invoke('patterns:save', pattern),
    remove: (id) => ipcRenderer.invoke('patterns:remove', id),
    onChange: (fn) => {
      const listener = (_event: IpcRendererEvent, items: unknown) => fn(items);
      ipcRenderer.on('patterns:changed', listener);
      return () => { ipcRenderer.removeListener('patterns:changed', listener); };
    },
  },
  agents: {
    list: () => ipcRenderer.invoke('agents:list'),
    connect: (id) => ipcRenderer.invoke('agents:connect', id),
    disconnect: (id) => ipcRenderer.invoke('agents:disconnect', id),
    copyConfig: () => ipcRenderer.invoke('agents:copy-config'),
  },
  account: {
    get: () => ipcRenderer.invoke('account:get'),
    signIn: (provider) => ipcRenderer.invoke('account:sign-in', provider),
    signOut: () => ipcRenderer.invoke('account:sign-out'),
    deleteAccount: () => ipcRenderer.invoke('account:delete'),
    updateUsername: (username) => ipcRenderer.invoke('account:username', username),
    onChange: (fn) => {
      const listener = (_event: IpcRendererEvent, state: unknown) => fn(state);
      ipcRenderer.on('account:changed', listener);
      return () => { ipcRenderer.removeListener('account:changed', listener); };
    },
  },
};

contextBridge.exposeInMainWorld('tikitaka', api);
