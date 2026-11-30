import { useSyncExternalStore } from 'react';
import { isRecord } from '../../shared/pattern-core';
import type { IAccountState, TSyncState } from '../../shared/account.types';

const api = window.tikitaka.account;
const SYNC_STATES: TSyncState[] = ['online', 'offline', 'syncing'];
const listeners = new Set<() => void>();

function toState(v: unknown): IAccountState {
  if (!isRecord(v)) return { user: null, sync: 'online', pending: 0 };
  const u = v.user;
  const user = isRecord(u) && typeof u.id === 'string'
    ? { id: u.id, name: typeof u.name === 'string' ? u.name : '', email: typeof u.email === 'string' ? u.email : '', image: typeof u.image === 'string' ? u.image : null }
    : null;
  const sync = SYNC_STATES.find((s) => s === v.sync) ?? 'online';
  return { user, sync, pending: typeof v.pending === 'number' ? v.pending : 0 };
}

let state: IAccountState = { user: null, sync: 'online', pending: 0 };
let loaded = false;

function set(next: unknown) {
  state = toState(next);
  loaded = true;
  listeners.forEach((fn) => fn());
}

api.get().then(set).catch((err: unknown) => console.error('account', err));
api.onChange(set);

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const accountStore = {
  get: () => state,
  isLoaded: () => loaded,
  signIn: async () => set(await api.signIn()),
  signOut: async () => set(await api.signOut()),
  deleteAccount: async () => set(await api.deleteAccount()),
};

export const useAccount = () => useSyncExternalStore(subscribe, accountStore.get);
