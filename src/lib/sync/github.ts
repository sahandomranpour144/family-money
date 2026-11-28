import { toBase64 } from './crypto';
import { Conflict, type Remote } from './remote';

/** Stores files under data/ in a private GitHub repository. */
export function githubRemote(repo: string, token: string, request: typeof fetch = fetch): Remote {
  const root = `https://api.github.com/repos/${repo}`;
  let checked = false;

  async function call(path: string, init: RequestInit = {}, accept = 'application/vnd.github+json'): Promise<Response> {
    let response: Response;
    try {
      response = await request(root + path, {
        ...init,
        cache: 'no-store',
        headers: { Accept: accept, Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new Error('offline');
    }
    if (response.status === 401) throw new Error('bad-token');
    if (response.status === 403 || response.status === 429) throw new Error('refused');
    return response;
  }

  /** Refuse a public repository: even encrypted books should not be on show. */
  async function check() {
    if (checked) return;
    const response = await call('');
    if (response.status === 404) throw new Error('no-repo');
    if (!response.ok) throw new Error('server');
    if (!(await response.json()).private) throw new Error('public-repo');
    checked = true;
  }

  return {
    async list() {
      await check();
      const response = await call('/contents/data');
      if (response.status === 404) return [];
      if (!response.ok) throw new Error('server');
      const files: { name: string; sha: string; type: string }[] = await response.json();
      return files.filter((f) => f.type === 'file').map((f) => ({ name: f.name, version: f.sha }));
    },

    async read(name) {
      const response = await call(`/contents/data/${name}`, {}, 'application/vnd.github.raw+json');
      if (!response.ok) throw new Error('server');
      return response.text();
    },

    async write(name, text, version) {
      const response = await call(`/contents/data/${name}`, {
        method: 'PUT',
        body: JSON.stringify({ message: 'sync', content: toBase64(new TextEncoder().encode(text)), sha: version }),
      });
      // 409: branch moved. 422: the file exists or its sha is stale.
      if (response.status === 409 || response.status === 422) throw new Conflict();
      if (response.status === 404) throw new Error('no-write');
      if (!response.ok) throw new Error('server');
      return (await response.json()).content.sha;
    },
  };
}
