import { contextBridge, ipcRenderer } from 'electron';
import type { IpcRendererEvent } from 'electron';
import type { ITikitakaApi } from '../shared/ipc.types';

const api: ITikitakaApi = {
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
};

contextBridge.exposeInMainWorld('tikitaka', api);
