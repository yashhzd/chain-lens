import { describe, it, expect } from 'vitest';
import { analyzeTimelocks } from '../../src/core/analysis/timelock';
import { ParsedTransaction } from '../../src/core/types';

function makeTx(
  version: number,
  locktime: number,
  sequences: number[]
): ParsedTransaction {
  return {
    version,
    inputs: sequences.map((seq) => ({
      txid: '00'.repeat(32),
      vout: 0,
      sequence: seq,
      script_sig: Buffer.alloc(0),
      witness: [],
    })),
    outputs: [],
    locktime,
    segwit: false,
    raw: Buffer.alloc(0),
    rawNoWitness: Buffer.alloc(0),
  };
}

describe('analyzeTimelocks', () => {
  it('should detect RBF signaling when sequence < 0xFFFFFFFE', () => {
    const result = analyzeTimelocks(makeTx(2, 0, [0xfffffffd]));
    expect(result.rbf_signaling).toBe(true);
  });

  it('should not detect RBF when all sequences are 0xFFFFFFFE or 0xFFFFFFFF', () => {
    const result = analyzeTimelocks(makeTx(2, 0, [0xfffffffe, 0xffffffff]));
    expect(result.rbf_signaling).toBe(false);
  });

  it('should classify locktime_type as none when locktime is 0', () => {
    const result = analyzeTimelocks(makeTx(2, 0, [0xffffffff]));
    expect(result.locktime_type).toBe('none');
    expect(result.locktime_value).toBe(0);
  });

  it('should classify locktime_type as block_height', () => {
    const result = analyzeTimelocks(makeTx(2, 800000, [0xffffffff]));
    expect(result.locktime_type).toBe('block_height');
    expect(result.locktime_value).toBe(800000);
  });

  it('should classify locktime_type as unix_timestamp', () => {
    const result = analyzeTimelocks(makeTx(2, 1700000000, [0xffffffff]));
    expect(result.locktime_type).toBe('unix_timestamp');
    expect(result.locktime_value).toBe(1700000000);
  });

  it('should disable BIP68 for version < 2', () => {
    const result = analyzeTimelocks(makeTx(1, 0, [0x00000001]));
    expect(result.per_input_timelocks[0].enabled).toBe(false);
  });

  it('should disable BIP68 when bit 31 is set', () => {
    const result = analyzeTimelocks(makeTx(2, 0, [0x80000001]));
    expect(result.per_input_timelocks[0].enabled).toBe(false);
  });

  it('should detect block-based relative timelock', () => {
    // sequence = 10 (blocks), no special bits
    const result = analyzeTimelocks(makeTx(2, 0, [0x0000000a]));
    const tl = result.per_input_timelocks[0];
    expect(tl.enabled).toBe(true);
    expect(tl.type).toBe('blocks');
    expect(tl.value).toBe(10);
  });

  it('should detect time-based relative timelock', () => {
    // bit 22 set + 10 in low 16 bits = 10 * 512 = 5120 seconds
    const seq = 0x0040000a;
    const result = analyzeTimelocks(makeTx(2, 0, [seq]));
    const tl = result.per_input_timelocks[0];
    expect(tl.enabled).toBe(true);
    expect(tl.type).toBe('time');
    expect(tl.value).toBe(5120);
  });
});
