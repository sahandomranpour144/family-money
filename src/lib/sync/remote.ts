/** The only thing sync needs from a store. Replace the implementation to move away from GitHub. */
export interface Remote {
  /** Current files with a version tag that changes whenever the content does. */
  list(): Promise<{ name: string; version: string }[]>;
  read(name: string): Promise<string>;
  /** Pass the version being replaced (none for a new file). Throws Conflict if it moved. Returns the new version. */
  write(name: string, text: string, version?: string): Promise<string>;
}

export class Conflict extends Error {
  constructor() {
    super('conflict');
  }
}
