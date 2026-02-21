import { describe, it, expect } from 'vitest';
import { deriveAddress } from '../../src/core/encoding/address';

describe('deriveAddress', () => {
  it('should derive P2PKH address from scriptPubKey', () => {
    // OP_DUP OP_HASH160 <20 bytes of 0x02> OP_EQUALVERIFY OP_CHECKSIG
    const script = Buffer.from(
      '76a914' + '02'.repeat(20) + '88ac',
      'hex'
    );
    const address = deriveAddress(script);
    expect(address).not.toBeNull();
    expect(address!.startsWith('1')).toBe(true);
  });

  it('should derive P2SH address from scriptPubKey', () => {
    const script = Buffer.from('a914' + '02'.repeat(20) + '87', 'hex');
    const address = deriveAddress(script);
    expect(address).not.toBeNull();
    expect(address!.startsWith('3')).toBe(true);
  });

  it('should derive P2WPKH bech32 address', () => {
    const script = Buffer.from('0014' + '02'.repeat(20), 'hex');
    const address = deriveAddress(script);
    expect(address).not.toBeNull();
    expect(address!.startsWith('bc1q')).toBe(true);
  });

  it('should derive P2WSH bech32 address', () => {
    const script = Buffer.from('0020' + '02'.repeat(32), 'hex');
    const address = deriveAddress(script);
    expect(address).not.toBeNull();
    expect(address!.startsWith('bc1q')).toBe(true);
  });

  it('should derive P2TR bech32m address', () => {
    const script = Buffer.from('5120' + '02'.repeat(32), 'hex');
    const address = deriveAddress(script);
    expect(address).not.toBeNull();
    expect(address!.startsWith('bc1p')).toBe(true);
  });

  it('should return null for OP_RETURN', () => {
    const script = Buffer.from('6a08deadbeef00112233', 'hex');
    expect(deriveAddress(script)).toBeNull();
  });

  it('should return null for unknown scripts', () => {
    const script = Buffer.from('aabb', 'hex');
    expect(deriveAddress(script)).toBeNull();
  });
});
