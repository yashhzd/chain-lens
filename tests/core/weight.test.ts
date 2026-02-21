import { describe, it, expect } from 'vitest';
import { calculateWeight } from '../../src/core/analysis/weight';
import { ParsedTransaction } from '../../src/core/types';

function makeTx(totalSize: number, baseSize: number, segwit: boolean): ParsedTransaction {
  return {
    version: 2,
    inputs: [],
    outputs: [],
    locktime: 0,
    segwit,
    raw: Buffer.alloc(totalSize),
    rawNoWitness: Buffer.alloc(baseSize),
  };
}

describe('calculateWeight', () => {
  it('should calculate weight for non-segwit transaction', () => {
    const tx = makeTx(200, 200, false);
    const result = calculateWeight(tx);
    expect(result.size_bytes).toBe(200);
    expect(result.weight).toBe(800); // 200 * 4
    expect(result.vbytes).toBe(200);
    expect(result.segwit_savings).toBeNull();
  });

  it('should calculate weight for segwit transaction', () => {
    const tx = makeTx(250, 180, true);
    const result = calculateWeight(tx);
    expect(result.size_bytes).toBe(250);
    // weight = 180 * 3 + 250 = 790
    expect(result.weight).toBe(790);
    // vbytes = ceil(790 / 4) = 198
    expect(result.vbytes).toBe(198);
    expect(result.segwit_savings).not.toBeNull();
  });

  it('should compute correct segwit savings fields', () => {
    const tx = makeTx(250, 180, true);
    const result = calculateWeight(tx);
    const s = result.segwit_savings!;

    expect(s.witness_bytes).toBe(70); // 250 - 180
    expect(s.non_witness_bytes).toBe(180);
    expect(s.total_bytes).toBe(250);
    expect(s.weight_actual).toBe(790);
    expect(s.weight_if_legacy).toBe(1000); // 250 * 4
    expect(s.savings_pct).toBe(21); // ((1000 - 790) / 1000) * 100 = 21.0
  });

  it('should use pre-computed sizes when available', () => {
    const tx: ParsedTransaction = {
      version: 2,
      inputs: [],
      outputs: [],
      locktime: 0,
      segwit: false,
      raw: Buffer.alloc(100),
      rawNoWitness: Buffer.alloc(100),
      totalSize: 300,
      baseSize: 200,
    };
    const result = calculateWeight(tx);
    expect(result.size_bytes).toBe(300);
    expect(result.weight).toBe(1200); // 300 * 4 (non-segwit)
  });
});
