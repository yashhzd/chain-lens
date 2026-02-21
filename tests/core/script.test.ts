import { describe, it, expect } from 'vitest';
import {
  disassembleScript,
  classifyOutput,
  classifyInput,
  parseOpReturnData,
} from '../../src/core/parser/script';

describe('disassembleScript', () => {
  it('should return empty string for empty script', () => {
    expect(disassembleScript(Buffer.alloc(0))).toBe('');
  });

  it('should disassemble a P2PKH scriptPubKey', () => {
    // OP_DUP OP_HASH160 <20 bytes> OP_EQUALVERIFY OP_CHECKSIG
    const script = Buffer.from(
      '76a914' + '01'.repeat(20) + '88ac',
      'hex'
    );
    const asm = disassembleScript(script);
    expect(asm).toContain('OP_DUP');
    expect(asm).toContain('OP_HASH160');
    expect(asm).toContain('OP_PUSHBYTES_20');
    expect(asm).toContain('OP_EQUALVERIFY');
    expect(asm).toContain('OP_CHECKSIG');
  });

  it('should disassemble OP_0', () => {
    const script = Buffer.from([0x00]);
    expect(disassembleScript(script)).toBe('OP_0');
  });

  it('should disassemble OP_RETURN with data push', () => {
    const script = Buffer.from('6a08736f622d32303236', 'hex');
    const asm = disassembleScript(script);
    expect(asm).toContain('OP_RETURN');
    expect(asm).toContain('OP_PUSHBYTES_8');
    expect(asm).toContain('736f622d32303236');
  });

  it('should handle OP_PUSHDATA1', () => {
    const data = Buffer.alloc(80, 0xaa);
    const script = Buffer.concat([
      Buffer.from([0x4c, 80]),
      data,
    ]);
    const asm = disassembleScript(script);
    expect(asm).toContain('OP_PUSHDATA1');
  });

  it('should render unknown opcodes', () => {
    const script = Buffer.from([0xff]);
    const asm = disassembleScript(script);
    expect(asm).toContain('OP_UNKNOWN');
  });
});

describe('classifyOutput', () => {
  it('should classify P2PKH', () => {
    const script = Buffer.from('76a914' + '01'.repeat(20) + '88ac', 'hex');
    expect(classifyOutput(script)).toBe('p2pkh');
  });

  it('should classify P2SH', () => {
    const script = Buffer.from('a914' + '01'.repeat(20) + '87', 'hex');
    expect(classifyOutput(script)).toBe('p2sh');
  });

  it('should classify P2WPKH', () => {
    const script = Buffer.from('0014' + '01'.repeat(20), 'hex');
    expect(classifyOutput(script)).toBe('p2wpkh');
  });

  it('should classify P2WSH', () => {
    const script = Buffer.from('0020' + '01'.repeat(32), 'hex');
    expect(classifyOutput(script)).toBe('p2wsh');
  });

  it('should classify P2TR', () => {
    const script = Buffer.from('5120' + '01'.repeat(32), 'hex');
    expect(classifyOutput(script)).toBe('p2tr');
  });

  it('should classify OP_RETURN', () => {
    const script = Buffer.from('6a08deadbeef00112233', 'hex');
    expect(classifyOutput(script)).toBe('op_return');
  });

  it('should classify unknown scripts', () => {
    const script = Buffer.from('aa', 'hex');
    expect(classifyOutput(script)).toBe('unknown');
  });
});

describe('classifyInput', () => {
  it('should classify P2PKH input from prevout', () => {
    const prevout = Buffer.from('76a914' + '01'.repeat(20) + '88ac', 'hex');
    expect(classifyInput(prevout, Buffer.alloc(1), [])).toBe('p2pkh');
  });

  it('should classify P2WPKH input from prevout', () => {
    const prevout = Buffer.from('0014' + '01'.repeat(20), 'hex');
    expect(classifyInput(prevout, Buffer.alloc(0), [Buffer.alloc(72), Buffer.alloc(33)])).toBe('p2wpkh');
  });

  it('should classify P2TR keypath spend', () => {
    const prevout = Buffer.from('5120' + '01'.repeat(32), 'hex');
    const witness = [Buffer.alloc(64)]; // 64-byte Schnorr signature
    expect(classifyInput(prevout, Buffer.alloc(0), witness)).toBe('p2tr_keypath');
  });

  it('should classify P2TR scriptpath spend', () => {
    const prevout = Buffer.from('5120' + '01'.repeat(32), 'hex');
    const witness = [Buffer.alloc(32), Buffer.alloc(33), Buffer.alloc(65)]; // Multiple items
    expect(classifyInput(prevout, Buffer.alloc(0), witness)).toBe('p2tr_scriptpath');
  });

  it('should classify P2SH-P2WPKH input', () => {
    const prevout = Buffer.from('a914' + '01'.repeat(20) + '87', 'hex');
    // scriptSig: push of 0x0014{20}
    const scriptSig = Buffer.from('160014' + '01'.repeat(20), 'hex');
    const witness = [Buffer.alloc(72), Buffer.alloc(33)];
    expect(classifyInput(prevout, scriptSig, witness)).toBe('p2sh-p2wpkh');
  });

  it('should classify P2SH-P2WSH input', () => {
    const prevout = Buffer.from('a914' + '01'.repeat(20) + '87', 'hex');
    // scriptSig: push of 0x0020{32}
    const scriptSig = Buffer.from('220020' + '01'.repeat(32), 'hex');
    const witness = [Buffer.alloc(0), Buffer.alloc(72), Buffer.alloc(100)];
    expect(classifyInput(prevout, scriptSig, witness)).toBe('p2sh-p2wsh');
  });

  it('should return unknown for unrecognized prevout', () => {
    const prevout = Buffer.from('deadbeef', 'hex');
    expect(classifyInput(prevout, Buffer.alloc(0), [])).toBe('unknown');
  });
});

describe('parseOpReturnData', () => {
  it('should parse simple OP_RETURN data', () => {
    const script = Buffer.from('6a08736f622d32303236', 'hex');
    const result = parseOpReturnData(script);
    expect(result.hex).toBe('736f622d32303236');
    expect(result.utf8).toBe('sob-2026');
    expect(result.protocol).toBe('unknown');
  });

  it('should detect Omni protocol', () => {
    const script = Buffer.from('6a146f6d6e6900000000000000010000000005f5e100', 'hex');
    const result = parseOpReturnData(script);
    expect(result.protocol).toBe('omni');
  });

  it('should detect OpenTimestamps protocol', () => {
    const script = Buffer.from('6a050109f91102', 'hex');
    const result = parseOpReturnData(script);
    expect(result.protocol).toBe('opentimestamps');
  });

  it('should return null utf8 for non-UTF8 data', () => {
    const script = Buffer.from('6a04' + 'c0c1feff', 'hex');
    const result = parseOpReturnData(script);
    expect(result.utf8).toBeNull();
  });

  it('should handle OP_RETURN with multiple pushes', () => {
    // OP_RETURN <push 2 bytes "ab"> <push 2 bytes "cd">
    const script = Buffer.from('6a02616202636400', 'hex');
    const result = parseOpReturnData(script);
    expect(result.hex).toContain('6162');
    expect(result.hex).toContain('6364');
  });

  it('should handle bare OP_RETURN', () => {
    const script = Buffer.from('6a', 'hex');
    const result = parseOpReturnData(script);
    expect(result.hex).toBe('');
  });
});
