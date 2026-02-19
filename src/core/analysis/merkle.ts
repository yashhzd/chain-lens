import { sha256d } from '../encoding/hash';

export function computeMerkleRoot(txids: Buffer[]): Buffer {
  if (txids.length === 0) return Buffer.alloc(32);

  let level: Buffer[] = txids.map(t => Buffer.from(t) as Buffer);

  while (level.length > 1) {
    const next: Buffer[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = i + 1 < level.length ? level[i + 1] : level[i];
      next.push(sha256d(Buffer.concat([left, right])));
    }
    level = next;
  }

  return level[0];
}
