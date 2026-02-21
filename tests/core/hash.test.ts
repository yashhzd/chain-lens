import { describe, it, expect } from 'vitest';
import { sha256, sha256d, ripemd160, hash160 } from '../../src/core/encoding/hash';

describe('sha256', () => {
  it('should compute SHA-256 of empty data', () => {
    const result = sha256(Buffer.alloc(0));
    expect(result.toString('hex')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
  });

  it('should compute SHA-256 of known input', () => {
    const result = sha256(Buffer.from('hello'));
    expect(result.toString('hex')).toBe(
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
    );
  });
});

describe('sha256d', () => {
  it('should compute double SHA-256', () => {
    const result = sha256d(Buffer.from('hello'));
    const expected = sha256(sha256(Buffer.from('hello')));
    expect(result.toString('hex')).toBe(expected.toString('hex'));
  });
});

describe('ripemd160', () => {
  it('should compute RIPEMD-160 of empty data', () => {
    const result = ripemd160(Buffer.alloc(0));
    expect(result.toString('hex')).toBe('9c1185a5c5e9fc54612808977ee8f548b2258d31');
  });
});

describe('hash160', () => {
  it('should compute RIPEMD-160(SHA-256(data))', () => {
    const data = Buffer.from('hello');
    const expected = ripemd160(sha256(data));
    expect(hash160(data).toString('hex')).toBe(expected.toString('hex'));
  });
});
