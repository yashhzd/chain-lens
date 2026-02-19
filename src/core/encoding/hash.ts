import { createHash } from 'crypto';

export function sha256(data: Buffer): Buffer {
  return createHash('sha256').update(data).digest();
}

export function sha256d(data: Buffer): Buffer {
  return sha256(sha256(data));
}

export function ripemd160(data: Buffer): Buffer {
  return createHash('ripemd160').update(data).digest();
}

export function hash160(data: Buffer): Buffer {
  return ripemd160(sha256(data));
}
