import { describe, it, expect } from 'vitest';
import { matchPrevouts, calculateFees } from '../../src/core/analysis/fees';
import { ParsedTransaction, Prevout } from '../../src/core/types';

function makeParsedTx(inputs: { txid: string; vout: number }[], outputValues: bigint[]): ParsedTransaction {
  return {
    version: 2,
    inputs: inputs.map((inp) => ({
      txid: inp.txid,
      vout: inp.vout,
      sequence: 0xffffffff,
      script_sig: Buffer.alloc(0),
      witness: [],
    })),
    outputs: outputValues.map((v) => ({
      value: v,
      script_pubkey: Buffer.alloc(0),
    })),
    locktime: 0,
    segwit: false,
    raw: Buffer.alloc(0),
    rawNoWitness: Buffer.alloc(0),
  };
}

describe('matchPrevouts', () => {
  it('should map prevouts by txid:vout key', () => {
    const tx = makeParsedTx([{ txid: 'abc', vout: 0 }], []);
    const prevouts: Prevout[] = [
      { txid: 'abc', vout: 0, value_sats: 1000, script_pubkey_hex: '76a914' },
    ];
    const map = matchPrevouts(tx, prevouts);
    expect(map.get('abc:0')).toEqual(prevouts[0]);
  });

  it('should handle multiple prevouts', () => {
    const tx = makeParsedTx([{ txid: 'a', vout: 0 }, { txid: 'b', vout: 1 }], []);
    const prevouts: Prevout[] = [
      { txid: 'b', vout: 1, value_sats: 2000, script_pubkey_hex: '' },
      { txid: 'a', vout: 0, value_sats: 1000, script_pubkey_hex: '' },
    ];
    const map = matchPrevouts(tx, prevouts);
    expect(map.size).toBe(2);
    expect(map.get('a:0')?.value_sats).toBe(1000);
    expect(map.get('b:1')?.value_sats).toBe(2000);
  });
});

describe('calculateFees', () => {
  it('should compute total inputs, outputs, and fee', () => {
    const tx = makeParsedTx(
      [{ txid: 'abc', vout: 0 }],
      [BigInt(700)]
    );
    const prevouts: Prevout[] = [
      { txid: 'abc', vout: 0, value_sats: 1000, script_pubkey_hex: '' },
    ];
    const map = matchPrevouts(tx, prevouts);
    const fees = calculateFees(tx, map);
    expect(fees.total_input_sats).toBe(1000);
    expect(fees.total_output_sats).toBe(700);
    expect(fees.fee_sats).toBe(300);
  });

  it('should handle multiple inputs and outputs', () => {
    const tx = makeParsedTx(
      [{ txid: 'a', vout: 0 }, { txid: 'b', vout: 1 }],
      [BigInt(500), BigInt(300)]
    );
    const prevouts: Prevout[] = [
      { txid: 'a', vout: 0, value_sats: 600, script_pubkey_hex: '' },
      { txid: 'b', vout: 1, value_sats: 400, script_pubkey_hex: '' },
    ];
    const map = matchPrevouts(tx, prevouts);
    const fees = calculateFees(tx, map);
    expect(fees.total_input_sats).toBe(1000);
    expect(fees.total_output_sats).toBe(800);
    expect(fees.fee_sats).toBe(200);
  });
});
