import { useSyncExternalStore } from 'react';
import { isRecord } from '../../shared/pattern-core';
import { toUser } from '../../shared/api-client';
import type { IAccountState, TSignInProvider, TSyncState, TUsernameError } from '../../shared/account.types';

const api = window.tikitaka.account;
const SYNC_STATES: TSyncState[] = ['online', 'offline', 'syncing'];
const USERNAME_ERRORS: TUsernameError[] = ['invalid', 'taken', 'offline', 'failed'];
const listeners = new Set<() => void>();

function toState(v: unknown): IAccountState {
  if (!isRecord(v)) return { user: null, sync: 'online', pending: 0 };
  const u = v.user;
  const user = isRecord(u) && typeof u.id === 'string' ? toUser(u) : null;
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
  signIn: async (provider: TSignInProvider) => set(await api.signIn(provider)),
  signOut: async () => set(await api.signOut()),
  deleteAccount: async () => set(await api.deleteAccount()),
  updateUsername: async (username: string): Promise<TUsernameError | null> => {
    const result = await api.updateUsername(username);
    return USERNAME_ERRORS.find((e) => e === result) ?? null;
  },
};

export const useAccount = () => useSyncExternalStore(subscribe, accountStore.get);
export const useAccountLoaded = () => useSyncExternalStore(subscribe, accountStore.isLoaded);
