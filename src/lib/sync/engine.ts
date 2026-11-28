import { monthKey } from '../dates';
import type { Base, Data } from '../types';
import type { Vault } from './crypto';
import { COLLECTIONS, emptyData, merge, parseData, stable } from './merge';
import { Conflict, type Remote } from './remote';

/** What we last saw in each remote file: its version and a fingerprint of its content. */
export type SyncCache = Record<string, { version: string; digest: string }>;

export interface Local {
  read(): Data;
  /** Merge records from elsewhere into this phone and persist them. */
  apply(incoming: Data): Promise<void>;
}

const byId = (a: Base, b: Base) => (a.id < b.id ? -1 : 1);

/** One file for people, accounts and categories; one per Jalali month of entries. */
export function split(data: Data): Map<string, string> {
  const files = new Map<string, Data>([['core.json', emptyData()]]);
  const core = files.get('core.json')!;
  core.members = [...data.members].sort(byId);
  core.accounts = [...data.accounts].sort(byId);
  core.categories = [...data.categories].sort(byId);
  for (const t of [...data.txns].sort(byId)) {
    const name = `txns-${monthKey(t.date)}.json`;
    if (!files.has(name)) files.set(name, emptyData());
    files.get(name)!.txns.push(t);
  }
  return new Map([...files].map(([name, content]) => [name, stable(content)]));
}

async function digest(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function once(local: Local, remote: Remote, vault: Vault, cache: SyncCache): Promise<SyncCache> {
  const listed = await remote.list();
  const next: SyncCache = {};

  // Download and decrypt everything that changed before touching anything: a wrong passphrase must write nothing.
  let incoming = emptyData();
  for (const file of listed) {
    const known = cache[file.name];
    if (known?.version === file.version) {
      next[file.name] = known;
      continue;
    }
    const plain = await vault.decrypt(await remote.read(file.name));
    const data = parseData(JSON.parse(plain));
    const gathered = emptyData();
    for (const key of COLLECTIONS) (gathered[key] as Base[]) = [...(incoming[key] as Base[]), ...(data[key] as Base[])];
    incoming = gathered;
    next[file.name] = { version: file.version, digest: await digest(plain) };
  }
  await local.apply(merge(emptyData(), incoming));

  // A phone that is only joining has nothing of its own: upload nothing, so a mistyped passphrase cannot seed the store.
  const mine = local.read();
  if (!mine.accounts.length && !mine.txns.length) return next;

  const wanted = split(mine);
  // A file whose entries all moved to another month must be emptied, not left behind.
  for (const { name } of listed) if (!wanted.has(name)) wanted.set(name, stable(emptyData()));

  const versions = new Map(listed.map((f) => [f.name, f.version]));
  // Month files first, so an entry that changed month is added to its new file before it leaves the old one.
  const names = [...wanted.keys()].sort().reverse();
  for (const name of names) {
    const plain = wanted.get(name)!;
    const fingerprint = await digest(plain);
    if (next[name]?.digest === fingerprint) continue;
    const version = await remote.write(name, await vault.encrypt(plain), versions.get(name));
    next[name] = { version, digest: fingerprint };
  }
  return next;
}

export async function syncOnce(local: Local, remote: Remote, vault: Vault, cache: SyncCache): Promise<SyncCache> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await once(local, remote, vault, cache);
    } catch (e) {
      // The other phone wrote at the same moment: read again and retry.
      if (!(e instanceof Conflict) || attempt >= 3) throw e;
    }
  }
}
