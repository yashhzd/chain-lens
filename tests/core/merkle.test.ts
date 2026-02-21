import { describe, it, expect } from 'vitest';
import { computeMerkleRoot } from '../../src/core/analysis/merkle';
import { sha256d } from '../../src/core/encoding/hash';

describe('computeMerkleRoot', () => {
  it('should return zeroed buffer for empty txids', () => {
    const result = computeMerkleRoot([]);
    expect(result.toString('hex')).toBe('00'.repeat(32));
  });

  it('should return the single txid hash for one transaction', () => {
    const txid = sha256d(Buffer.from('tx1'));
    const result = computeMerkleRoot([txid]);
    expect(result.toString('hex')).toBe(txid.toString('hex'));
  });

  it('should compute merkle root for two transactions', () => {
    const tx1 = sha256d(Buffer.from('tx1'));
    const tx2 = sha256d(Buffer.from('tx2'));
    const expected = sha256d(Buffer.concat([tx1, tx2]));
    const result = computeMerkleRoot([tx1, tx2]);
    expect(result.toString('hex')).toBe(expected.toString('hex'));
  });

  it('should duplicate the last hash when odd number of leaves', () => {
    const tx1 = sha256d(Buffer.from('tx1'));
    const tx2 = sha256d(Buffer.from('tx2'));
    const tx3 = sha256d(Buffer.from('tx3'));

    // Level 1: hash(tx1+tx2), hash(tx3+tx3)
    const pair1 = sha256d(Buffer.concat([tx1, tx2]));
    const pair2 = sha256d(Buffer.concat([tx3, tx3]));
    // Level 2: hash(pair1+pair2)
    const expected = sha256d(Buffer.concat([pair1, pair2]));

    const result = computeMerkleRoot([tx1, tx2, tx3]);
    expect(result.toString('hex')).toBe(expected.toString('hex'));
  });
});
