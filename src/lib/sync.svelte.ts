import * as db from './db';
import { store } from './store.svelte';
import { createVault, type Vault } from './sync/crypto';
import { syncOnce, type SyncCache } from './sync/engine';
import { githubRemote } from './sync/github';

export interface SyncConfig {
  repo: string;
  token: string;
  passphrase: string;
}

interface Saved extends SyncConfig {
  id: 'sync';
  cache: SyncCache;
  lastSynced: number;
}

class Sync {
  config = $state.raw<SyncConfig | null>(null);
  busy = $state(false);
  lastSynced = $state(0);
  /** Error code from the last attempt, '' when it worked. */
  error = $state('');

  private cache: SyncCache = {};
  private vault: Vault | null = null;
  private again = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;

  async init() {
    const saved = (await db.getAll<Saved>('prefs')).find((p) => p.id === 'sync');
    if (saved) {
      this.use(saved);
      this.cache = saved.cache;
      this.lastSynced = saved.lastSynced;
      void this.run();
    }
    store.onchange = () => this.soon();
    addEventListener('online', () => void this.run());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.run();
    });
  }

  private use({ repo, token, passphrase }: SyncConfig) {
    this.config = { repo, token, passphrase };
    this.vault = createVault(passphrase);
  }

  private persist() {
    return db.put<Saved>('prefs', { ...this.config!, id: 'sync', cache: this.cache, lastSynced: this.lastSynced });
  }

  async connect(config: SyncConfig) {
    await this.running;
    this.use(config);
    this.cache = {};
    this.lastSynced = 0;
    await this.persist();
    await this.run();
  }

  async disconnect() {
    clearTimeout(this.timer);
    await this.running;
    this.config = this.vault = null;
    this.cache = {};
    this.error = '';
    this.lastSynced = 0;
    await db.remove('prefs', 'sync');
  }

  soon() {
    if (!this.config) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), 3000);
  }

  run(): Promise<void> {
    if (!this.config) return Promise.resolve();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    return (this.running = this.cycle().finally(() => (this.running = null)));
  }

  private async cycle() {
    this.busy = true;
    try {
      do {
        this.again = false;
        const { repo, token } = this.config!;
        this.cache = await syncOnce(
          { read: () => store.data, apply: (incoming) => store.merge(incoming).then(() => undefined) },
          githubRemote(repo, token),
          this.vault!,
          this.cache,
        );
        this.lastSynced = Date.now();
        await this.persist();
      } while (this.again);
      this.error = '';
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    } finally {
      this.busy = false;
    }
  }
}

export const sync = new Sync();
