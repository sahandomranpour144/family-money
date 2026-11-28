import { live } from './calc';
import * as db from './db';
import { DEFAULT_CATEGORIES, DEFAULT_MEMBERS } from './defaults';
import { COLLECTIONS, countRecords, emptyData, merge, newer } from './sync/merge';
import type { Account, Base, Category, Data, Member, Prefs, Txn } from './types';

const defaultPrefs: Prefs = {
  lang: navigator.language.startsWith('fa') ? 'fa' : 'en',
  theme: 'auto',
  myMemberId: 'm1',
  lastAccountId: '',
  setupDone: false,
};

class Store {
  ready = $state(false);
  error = $state('');
  data = $state.raw<Data>(emptyData());
  prefs = $state<Prefs>({ ...defaultPrefs });

  members = $derived(live(this.data.members).sort((a, b) => a.id.localeCompare(b.id)));
  accounts = $derived(
    live(this.data.accounts)
      .filter((a) => !a.archived)
      .sort((a, b) => a.order - b.order),
  );
  categories = $derived(live(this.data.categories).sort((a, b) => a.order - b.order));
  txns = $derived(live(this.data.txns));
  goals = $derived(live(this.data.goals));
  debts = $derived(live(this.data.debts));
  assets = $derived(live(this.data.assets));

  async init() {
    try {
      let data = await db.loadData();
      if (!data.categories.length) await db.put('categories', ...DEFAULT_CATEGORIES);
      if (!data.members.length) await db.put('members', ...DEFAULT_MEMBERS);
      data = await db.loadData();
      const saved = (await db.getAll<Prefs & { id: string }>('prefs')).find((p) => p.id === 'prefs');
      this.data = data;
      this.prefs = { ...defaultPrefs, ...saved };
      this.ready = true;
      // Ask iOS to keep our data.
      void navigator.storage?.persist?.();
    } catch (e) {
      this.error = String(e);
    }
  }

  async setPrefs(change: Partial<Prefs>) {
    Object.assign(this.prefs, change);
    await db.put('prefs', { ...$state.snapshot(this.prefs), id: 'prefs' });
  }

  /** Called after a change made on this phone (not after a merge). */
  onchange: () => void = () => {};

  async save<K extends keyof Data>(key: K, item: Data[K][number]) {
    // Always later than the version being replaced, even if the other phone's clock runs ahead.
    const previous = (this.data[key] as Base[]).find((i) => i.id === item.id);
    const record = { ...item, updatedAt: Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1) };
    await db.put(key, record);
    const list = this.data[key] as Base[];
    const next = list.some((i) => i.id === record.id)
      ? list.map((i) => (i.id === record.id ? record : i))
      : [...list, record];
    this.data = { ...this.data, [key]: next };
    this.onchange();
  }

  /** Brings in records from sync or a backup file. Returns how many were new or newer. */
  async merge(incoming: Data): Promise<number> {
    const changes = newer(this.data, incoming);
    const writes = COLLECTIONS.map((key) => db.put<Base>(key, ...changes[key]));
    await Promise.all(writes);
    // Merge into whatever is current now, in case something was saved meanwhile.
    this.data = merge(this.data, changes);
    return countRecords(changes);
  }

  saveTxn = (t: Txn) => this.save('txns', t);
  saveAccount = (a: Account) => this.save('accounts', a);
  saveCategory = (c: Category) => this.save('categories', c);
  saveMember = (m: Member) => this.save('members', m);
  removeTxn = (t: Txn) => this.save('txns', { ...t, deleted: true });
}

export const store = new Store();
export const newId = () => crypto.randomUUID();
