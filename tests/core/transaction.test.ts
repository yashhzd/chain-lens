import { describe, it, expect } from 'vitest';
import { parseTransaction } from '../../src/core/parser/transaction';

describe('parseTransaction', () => {
  // A minimal legacy tx: version(4) + 1 input + 1 output + locktime(4)
  // Input: 32-byte txid + 4-byte vout + varint(0) scriptSig + 4-byte sequence
  // Output: 8-byte value + varint scriptPubKey
  it('should parse a simple legacy transaction', () => {
    // Build a simple legacy tx manually
    const parts: Buffer[] = [];

    // Version 2
    const ver = Buffer.alloc(4);
    ver.writeInt32LE(2, 0);
    parts.push(ver);

    // 1 input
    parts.push(Buffer.from([0x01]));

    // txid (32 bytes)
    const txid = Buffer.from('11'.repeat(32), 'hex');
    parts.push(txid);

    // vout = 0
    const vout = Buffer.alloc(4);
    vout.writeUInt32LE(0, 0);
    parts.push(vout);

    // Empty scriptSig
    parts.push(Buffer.from([0x00]));

    // Sequence = 0xFFFFFFFF
    const seq = Buffer.alloc(4);
    seq.writeUInt32LE(0xffffffff, 0);
    parts.push(seq);

    // 1 output
    parts.push(Buffer.from([0x01]));

    // Value = 1000 sats
    const val = Buffer.alloc(8);
    val.writeUInt32LE(1000, 0);
    val.writeUInt32LE(0, 4);
    parts.push(val);

    // P2PKH scriptPubKey (25 bytes)
    const spk = Buffer.from('76a914' + '01'.repeat(20) + '88ac', 'hex');
    parts.push(Buffer.from([spk.length]));
    parts.push(spk);

    // Locktime = 0
    const lt = Buffer.alloc(4);
    lt.writeUInt32LE(0, 0);
    parts.push(lt);

    const rawHex = Buffer.concat(parts).toString('hex');
    const parsed = parseTransaction(rawHex);

    expect(parsed.version).toBe(2);
    expect(parsed.segwit).toBe(false);
    expect(parsed.inputs).toHaveLength(1);
    expect(parsed.outputs).toHaveLength(1);
    expect(parsed.locktime).toBe(0);
    expect(parsed.inputs[0].txid).toBe('11'.repeat(32));
    expect(parsed.inputs[0].vout).toBe(0);
    expect(parsed.inputs[0].sequence).toBe(0xffffffff);
    expect(Number(parsed.outputs[0].value)).toBe(1000);
    expect(parsed.outputs[0].script_pubkey.toString('hex')).toBe(spk.toString('hex'));
  });

  it('should parse a segwit transaction', () => {
    const parts: Buffer[] = [];

    // Version 2
    const ver = Buffer.alloc(4);
    ver.writeInt32LE(2, 0);
    parts.push(ver);

    // Segwit marker + flag
    parts.push(Buffer.from([0x00, 0x01]));

    // 1 input
    parts.push(Buffer.from([0x01]));

    const txid = Buffer.from('aa'.repeat(32), 'hex');
    parts.push(txid);

    const vout = Buffer.alloc(4);
    vout.writeUInt32LE(0, 0);
    parts.push(vout);

    // Empty scriptSig
    parts.push(Buffer.from([0x00]));

    const seq = Buffer.alloc(4);
    seq.writeUInt32LE(0xfffffffd, 0);
    parts.push(seq);

    // 1 output, value = 500
    parts.push(Buffer.from([0x01]));
    const val = Buffer.alloc(8);
    val.writeUInt32LE(500, 0);
    val.writeUInt32LE(0, 4);
    parts.push(val);

    const spk = Buffer.from('0014' + '02'.repeat(20), 'hex');
    parts.push(Buffer.from([spk.length]));
    parts.push(spk);

    // Witness for input 0: 2 items
    parts.push(Buffer.from([0x02]));
    // Item 1: 72 bytes (simulated signature)
    const sig = Buffer.alloc(72, 0xab);
    parts.push(Buffer.from([sig.length]));
    parts.push(sig);
    // Item 2: 33 bytes (simulated pubkey)
    const pk = Buffer.alloc(33, 0xcd);
    parts.push(Buffer.from([pk.length]));
    parts.push(pk);

    // Locktime
    const lt = Buffer.alloc(4);
    lt.writeUInt32LE(800000, 0);
    parts.push(lt);

    const rawHex = Buffer.concat(parts).toString('hex');
    const parsed = parseTransaction(rawHex);

    expect(parsed.version).toBe(2);
    expect(parsed.segwit).toBe(true);
    expect(parsed.inputs).toHaveLength(1);
    expect(parsed.outputs).toHaveLength(1);
    expect(parsed.locktime).toBe(800000);
    expect(parsed.inputs[0].witness).toHaveLength(2);
    expect(parsed.inputs[0].witness[0].length).toBe(72);
    expect(parsed.inputs[0].witness[1].length).toBe(33);
    expect(parsed.inputs[0].sequence).toBe(0xfffffffd);
  });

  it('should build correct rawNoWitness for txid computation', () => {
    // For a non-segwit tx, raw and rawNoWitness should be equal
    const parts: Buffer[] = [];
    const ver = Buffer.alloc(4);
    ver.writeInt32LE(1, 0);
    parts.push(ver);
    parts.push(Buffer.from([0x01]));
    parts.push(Buffer.from('22'.repeat(32), 'hex'));
    const vout = Buffer.alloc(4);
    vout.writeUInt32LE(0, 0);
    parts.push(vout);
    parts.push(Buffer.from([0x00]));
    const seq = Buffer.alloc(4);
    seq.writeUInt32LE(0xffffffff, 0);
    parts.push(seq);
    parts.push(Buffer.from([0x01]));
    const val = Buffer.alloc(8);
    val.writeUInt32LE(100, 0);
    val.writeUInt32LE(0, 4);
    parts.push(val);
    parts.push(Buffer.from([0x01, 0xaa]));
    const lt = Buffer.alloc(4);
    lt.writeUInt32LE(0, 0);
    parts.push(lt);

    const raw = Buffer.concat(parts);
    const parsed = parseTransaction(raw.toString('hex'));
    // rawNoWitness should match raw for legacy tx
    expect(parsed.rawNoWitness.toString('hex')).toBe(raw.toString('hex'));
  });
});
