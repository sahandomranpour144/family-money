import type { Data } from '../types';
import { createVault } from './crypto';
import { parseData, stable } from './merge';

export const exportBackup = (data: Data, passphrase: string) => createVault(passphrase).encrypt(stable(data));

export async function readBackup(text: string, passphrase: string): Promise<Data> {
  const plain = await createVault(passphrase).decrypt(text);
  return parseData(JSON.parse(plain));
}
