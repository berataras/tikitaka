import { errorCode } from './errors';
import { OFFLINE, UNAUTHORIZED, toUser } from './api-client';
import { fixPattern, isArray, isRecord } from './pattern-core';
import type { IAccountCache, IAccountRepositoryOptions, IAccountState, IAccountUser, TQueuedWrite, TSyncState, TUsernameError } from './account.types';
import type { IPattern } from './pattern.types';
import type { IPatternRepository, IStoredPatterns, TPatternWrite } from './pattern-service.types';

const POLL_MS = 10000;
const RETRY_MS = 5000;

function toCache(raw: unknown): IAccountCache {
  if (!isRecord(raw)) return { user: null, items: [], queue: [] };
  const user = isRecord(raw.user) && typeof raw.user.id === 'string' ? toUser(raw.user) : null;
  const queue: TQueuedWrite[] = [];
  for (const op of isArray(raw.queue) ? raw.queue : []) {
    if (!isRecord(op)) continue;
    if (op.kind === 'remove' && typeof op.id === 'string') queue.push({ kind: 'remove', id: op.id });
    if (op.kind === 'upsert') queue.push({ kind: 'upsert', pattern: fixPattern(op.pattern) });
  }
  return { user, items: isArray(raw.items) ? raw.items.map(fixPattern) : [], queue };
}

const opId = (op: TQueuedWrite) => (op.kind === 'upsert' ? op.pattern.id : op.id);
const same = (a: IPattern[], b: IPattern[]) => JSON.stringify(a) === JSON.stringify(b);

export function createAccountRepository({ client, store, onUnauthorized, pollMs = POLL_MS }: IAccountRepositoryOptions) {
  let cache: IAccountCache = { user: null, items: [], queue: [] };
  let sync: TSyncState = 'online';
  let flushing: Promise<void> | null = null;
  let writes = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let saving: Promise<void> = Promise.resolve();
  const stateListeners = new Set<(state: IAccountState) => void>();
  const remoteListeners = new Set<(items: IPattern[]) => void>();

  const state = (): IAccountState => ({ user: cache.user, sync, pending: cache.queue.length });
  const emit = () => { const s = state(); stateListeners.forEach((fn) => fn(s)); };

  function setSync(next: TSyncState) {
    if (next === sync) return;
    sync = next;
    emit();
  }

  function persist() {
    const snapshot = structuredClone(cache);
    saving = saving.catch(() => {}).then(() => store.write(snapshot));
    return saving;
  }

  function fail(err: unknown) {
    const code = errorCode(err);
    if (code === UNAUTHORIZED) {
      stop();
      onUnauthorized();
      return;
    }
    if (code === OFFLINE) {
      setSync('offline');
      clearTimeout(retry);
      retry = setTimeout(() => { pull().catch(() => {}); }, RETRY_MS);
      return;
    }
    throw err;
  }

  async function send(op: TQueuedWrite) {
    if (op.kind === 'upsert') await client.putPattern(op.pattern);
    else await client.deletePattern(op.id);
  }

  async function drain() {
    while (cache.queue.length) {
      const op = cache.queue[0];
      try {
        await send(op);
      } catch (err) {
        if (errorCode(err) !== 'rejected') throw err;
        console.error('account sync dropped a change', err);
      }
      if (cache.queue[0] === op) cache.queue.shift();
      await persist();
      emit();
    }
    setSync('online');
  }

  function flush() {
    if (!flushing) {
      flushing = drain().finally(() => { flushing = null; });
    }
    return flushing;
  }

  async function pull() {
    try {
      if (cache.queue.length) {
        setSync('syncing');
        await flush();
      }
      const before = writes;
      const remote = await client.listPatterns();
      setSync('online');
      if (before !== writes || cache.queue.length || same(remote, cache.items)) return;
      cache.items = remote;
      await persist();
      remoteListeners.forEach((fn) => fn(remote));
    } catch (err) {
      fail(err);
    }
  }

  async function load(): Promise<IStoredPatterns> {
    cache = toCache(await store.read());
    return { exists: true, items: cache.items };
  }

  function enqueue(op: TQueuedWrite) {
    cache.queue = cache.queue.filter((q) => opId(q) !== opId(op));
    cache.queue.push(op);
  }

  async function write(items: IPattern[], change: TPatternWrite) {
    writes += 1;
    cache.items = items;
    if (change.kind === 'upsert') enqueue({ kind: 'upsert', pattern: change.pattern });
    else if (change.kind === 'remove') enqueue({ kind: 'remove', id: change.id });
    else items.forEach((pattern) => enqueue({ kind: 'upsert', pattern }));
    await persist();
    emit();
    flush().catch(fail);
  }

  function start() {
    stop();
    timer = setInterval(() => { pull().catch(() => {}); }, pollMs);
    return pull();
  }

  function stop() {
    clearInterval(timer);
    clearTimeout(retry);
  }

  async function setUser(user: IAccountUser) {
    cache.user = user;
    await persist();
    emit();
  }

  async function updateUsername(username: string): Promise<TUsernameError | null> {
    try {
      await setUser(await client.updateUsername(username));
      return null;
    } catch (err) {
      const code = errorCode(err);
      if (code === UNAUTHORIZED) fail(err);
      if (code === 'invalid_username') return 'invalid';
      if (code === 'username_taken') return 'taken';
      return code === OFFLINE ? 'offline' : 'failed';
    }
  }

  async function refreshUser() {
    try {
      await setUser(await client.me());
    } catch (err) {
      if (errorCode(err) === UNAUTHORIZED) fail(err);
    }
  }

  const repository: IPatternRepository = { load, write };

  return {
    repository,
    start,
    stop,
    pull,
    setUser,
    updateUsername,
    refreshUser,
    state,
    onState: (fn: (s: IAccountState) => void) => { stateListeners.add(fn); return () => { stateListeners.delete(fn); }; },
    onRemote: (fn: (items: IPattern[]) => void) => { remoteListeners.add(fn); return () => { remoteListeners.delete(fn); }; },
  };
}
