/** Cleans up pasted values; returns null if something is clearly missing. */
export function cleanConfig(input: { repo: string; token: string; passphrase: string }) {
  const repo = input.repo
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\/+$/, '')
    .replace(/\.git$/, '');
  const token = input.token.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token || input.passphrase.length < 8) return null;
  return { repo, token, passphrase: input.passphrase };
}
