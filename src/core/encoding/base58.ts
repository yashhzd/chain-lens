import { sha256d } from './hash';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE = BigInt(58);

export function base58CheckEncode(version: number, payload: Buffer): string {
  const versionedPayload = Buffer.alloc(1 + payload.length);
  versionedPayload[0] = version;
  payload.copy(versionedPayload, 1);

  const checksum = sha256d(versionedPayload).subarray(0, 4);

  const full = Buffer.concat([versionedPayload, checksum]);

  // Count leading zero bytes
  let leadingZeros = 0;
  for (let i = 0; i < full.length; i++) {
    if (full[i] === 0) {
      leadingZeros++;
    } else {
      break;
    }
  }

  // Convert to big integer
  let num = BigInt(0);
  for (let i = 0; i < full.length; i++) {
    num = num * BigInt(256) + BigInt(full[i]);
  }

  // Convert to base58
  const chars: string[] = [];
  while (num > BigInt(0)) {
    const remainder = Number(num % BASE);
    chars.unshift(ALPHABET[remainder]);
    num = num / BASE;
  }

  // Add '1' for each leading zero byte
  for (let i = 0; i < leadingZeros; i++) {
    chars.unshift('1');
  }

  return chars.join('');
}
