import { describe, expect, it } from 'vitest';
import { exportBackup, readBackup } from '../src/lib/sync/backup';
import { cleanConfig } from '../src/lib/sync/config';
import { createVault, type Vault } from '../src/lib/sync/crypto';
import { split, syncOnce, type Local, type SyncCache } from '../src/lib/sync/engine';
import { githubRemote } from '../src/lib/sync/github';
import { emptyData, merge, parseData, stable } from '../src/lib/sync/merge';
import { Conflict, type Remote } from '../src/lib/sync/remote';
import type { Data, Txn } from '../src/lib/types';

const txn = (id: string, over: Partial<Txn> = {}): Txn => ({
  id,
  type: 'expense',
  amount: 100,
  accountId: 'a',
  memberId: 'm1',
  date: '2026-11-28',
  createdAt: 1,
  updatedAt: 1,
  ...over,
});
const withTxns = (...txns: Txn[]): Data => ({ ...emptyData(), txns });
const ids = (data: Data) => data.txns.map((t) => `${t.id}:${t.amount}${t.deleted ? ':x' : ''}`).sort();

interface Phone {
  data: Data;
  cache: SyncCache;
  vault: Vault;
  local: Local;
  save: (t: Txn) => void;
  sync: (remote: Remote, vault?: Vault) => Promise<void>;
}

function phone(data: Data = emptyData()): Phone {
  const device: Phone = {
    data,
    cache: {} as SyncCache,
    vault: createVault('correct horse battery'),
    local: {
      read: () => device.data,
      apply: async (incoming: Data) => void (device.data = merge(device.data, incoming)),
    },
    save: (t: Txn) => void (device.data = { ...device.data, txns: [...device.data.txns.filter((x) => x.id !== t.id), t] }),
    sync: async (remote: Remote, vault = device.vault) => void (device.cache = await syncOnce(device.local, remote, vault, device.cache)),
  };
  return device;
}

function memoryRemote() {
  const files = new Map<string, { text: string; version: number }>();
  const log = { writes: 0, reads: 0 };
  const remote: Remote = {
    list: async () => [...files].map(([name, f]) => ({ name, version: String(f.version) })),
    read: async (name) => (log.reads++, files.get(name)!.text),
    write: async (name, text, version) => {
      const current = files.get(name);
      if ((current ? String(current.version) : undefined) !== version) throw new Conflict();
      const next = (current?.version ?? 0) + 1;
      files.set(name, { text, version: next });
      log.writes++;
      return String(next);
    },
  };
  return { remote, files, log };
}

describe('merge', () => {
  it('keeps entries from both sides and the newest edit, in either order', () => {
    const a = withTxns(txn('1', { amount: 5, updatedAt: 9 }), txn('2'));
    const b = withTxns(txn('1', { amount: 7, updatedAt: 3 }), txn('3'));
    expect(ids(merge(a, b))).toEqual(['1:5', '2:100', '3:100']);
    expect(ids(merge(b, a))).toEqual(ids(merge(a, b)));
  });

  it('lets a deletion win a tie and settles other ties the same way on both phones', () => {
    const kept = withTxns(txn('1'));
    const gone = withTxns(txn('1', { deleted: true }));
    expect(ids(merge(kept, gone))).toEqual(['1:100:x']);
    expect(ids(merge(gone, kept))).toEqual(['1:100:x']);
    const x = withTxns(txn('1', { amount: 1 }));
    const y = withTxns(txn('1', { amount: 2 }));
    expect(ids(merge(x, y))).toEqual(ids(merge(y, x)));
  });

  it('refuses damaged input', () => {
    expect(() => parseData({ txns: [{ id: '1', updatedAt: 1, amount: 'lots', date: '2026-01-01' }] })).toThrow('bad-file');
    expect(() => parseData({ txns: 'no' })).toThrow('bad-file');
  });
});

describe('encryption', () => {
  it('round trips Persian text and hides it', async () => {
    const data = withTxns(txn('1', { note: 'خرید نان' }));
    const sealed = await exportBackup(data, 'correct horse battery');
    expect(sealed).not.toContain('نان');
    expect(stable(await readBackup(sealed, 'correct horse battery'))).toBe(stable(data));
  });

  it('rejects a wrong passphrase and non-backup files', async () => {
    const sealed = await exportBackup(emptyData(), 'correct horse battery');
    await expect(readBackup(sealed, 'wrong password')).rejects.toThrow('wrong-passphrase');
    await expect(readBackup('hello', 'wrong password')).rejects.toThrow('bad-file');
  });
});

describe('sync', () => {
  it('splits entries into one file per Jalali month', () => {
    const files = split(withTxns(txn('1', { date: '2026-11-21' }), txn('2', { date: '2026-11-22' })));
    expect([...files.keys()]).toEqual(['core.json', 'txns-1405-08.json', 'txns-1405-09.json']);
  });

  it('brings two phones to the same books, including edits, deletions and month moves', async () => {
    const { remote, log } = memoryRemote();
    const a = phone(withTxns(txn('a1')));
    const b = phone(withTxns(txn('b1')));
    await a.sync(remote);
    await b.sync(remote);
    await a.sync(remote);
    expect(ids(a.data)).toEqual(['a1:100', 'b1:100']);
    expect(ids(b.data)).toEqual(ids(a.data));

    a.save(txn('a1', { amount: 250, date: '2026-10-01', updatedAt: 5 }));
    b.save(txn('b1', { deleted: true, updatedAt: 6 }));
    await a.sync(remote);
    await b.sync(remote);
    await a.sync(remote);
    expect(ids(a.data)).toEqual(['a1:250', 'b1:100:x']);
    expect(ids(b.data)).toEqual(ids(a.data));

    // A third phone joining sees exactly one copy of everything.
    const c = phone();
    await c.sync(remote);
    expect(ids(c.data)).toEqual(ids(a.data));

    // Nothing changed: nothing is downloaded or uploaded.
    const before = { ...log };
    await a.sync(remote);
    await a.sync(remote);
    expect(log).toEqual(before);
  });

  it('retries when the other phone writes at the same moment', async () => {
    const { remote } = memoryRemote();
    const a = phone(withTxns(txn('a1')));
    const b = phone(withTxns(txn('b1')));
    let interrupted = false;
    await a.sync({
      ...remote,
      write: async (name, text, version) => {
        if (!interrupted) {
          interrupted = true;
          await b.sync(remote);
        }
        return remote.write(name, text, version);
      },
    });
    expect(ids(a.data)).toEqual(['a1:100', 'b1:100']);
    const c = phone();
    await c.sync(remote);
    expect(ids(c.data)).toEqual(['a1:100', 'b1:100']);
  });

  it('uploads nothing from a phone with no books of its own', async () => {
    const { remote, log } = memoryRemote();
    await phone().sync(remote);
    expect(log.writes).toBe(0);
  });

  it('writes nothing when the passphrase is wrong', async () => {
    const { remote, log } = memoryRemote();
    await phone(withTxns(txn('a1'))).sync(remote);
    const writes = log.writes;
    const b = phone(withTxns(txn('b1')));
    await expect(b.sync(remote, createVault('something else'))).rejects.toThrow('wrong-passphrase');
    expect(log.writes).toBe(writes);
    expect(ids(b.data)).toEqual(['b1:100']);
  });
});

describe('GitHub connection', () => {
  const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
  const fake = (handler: (url: string, init: RequestInit) => Response) =>
    githubRemote('me/books', 'token', (async (url: string, init: RequestInit) => handler(url, init)) as typeof fetch);

  it('refuses a public repository', async () => {
    await expect(fake(() => reply(200, { private: false })).list()).rejects.toThrow('public-repo');
  });

  it('treats a missing data folder as empty and reports a bad token', async () => {
    const empty = fake((url) => (url.endsWith('/me/books') ? reply(200, { private: true }) : reply(404)));
    expect(await empty.list()).toEqual([]);
    await expect(fake(() => reply(401)).list()).rejects.toThrow('bad-token');
  });

  it('uploads base64 with the replaced version and flags conflicts', async () => {
    let sent: { content: string; sha: string } | undefined;
    const remote = fake((_, init) => ((sent = JSON.parse(String(init.body))), reply(200, { content: { sha: 'new' } })));
    expect(await remote.write('core.json', 'سلام', 'old')).toBe('new');
    expect(new TextDecoder().decode(Uint8Array.from(atob(sent!.content), (c) => c.charCodeAt(0)))).toBe('سلام');
    expect(sent!.sha).toBe('old');
    await expect(fake(() => reply(409)).write('core.json', 'x')).rejects.toBeInstanceOf(Conflict);
  });

  it('says offline when the network fails', async () => {
    const down = githubRemote('me/books', 'token', (async () => Promise.reject(new TypeError('x'))) as typeof fetch);
    await expect(down.list()).rejects.toThrow('offline');
  });

  it('accepts a pasted repository address', () => {
    expect(cleanConfig({ repo: ' https://github.com/me/books.git ', token: ' t ', passphrase: '12345678' })?.repo).toBe('me/books');
    expect(cleanConfig({ repo: 'books', token: 't', passphrase: '12345678' })).toBeNull();
    expect(cleanConfig({ repo: 'me/books', token: 't', passphrase: 'short' })).toBeNull();
  });
});
