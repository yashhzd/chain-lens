import { base58CheckEncode } from './base58';
import { bech32Encode } from './bech32';

export function deriveAddress(scriptPubKey: Buffer): string | null {
  const len = scriptPubKey.length;

  // P2PKH: OP_DUP OP_HASH160 OP_PUSHBYTES_20 <20 bytes> OP_EQUALVERIFY OP_CHECKSIG
  // 76 a9 14 <20> 88 ac
  if (
    len === 25 &&
    scriptPubKey[0] === 0x76 &&
    scriptPubKey[1] === 0xa9 &&
    scriptPubKey[2] === 0x14 &&
    scriptPubKey[23] === 0x88 &&
    scriptPubKey[24] === 0xac
  ) {
    const hash = scriptPubKey.subarray(3, 23);
    return base58CheckEncode(0x00, hash);
  }

  // P2SH: OP_HASH160 OP_PUSHBYTES_20 <20 bytes> OP_EQUAL
  // a9 14 <20> 87
  if (
    len === 23 &&
    scriptPubKey[0] === 0xa9 &&
    scriptPubKey[1] === 0x14 &&
    scriptPubKey[22] === 0x87
  ) {
    const hash = scriptPubKey.subarray(2, 22);
    return base58CheckEncode(0x05, hash);
  }

  // P2WPKH: OP_0 OP_PUSHBYTES_20 <20 bytes>
  // 00 14 <20>
  if (len === 22 && scriptPubKey[0] === 0x00 && scriptPubKey[1] === 0x14) {
    const hash = scriptPubKey.subarray(2, 22);
    return bech32Encode('bc', 0, hash);
  }

  // P2WSH: OP_0 OP_PUSHBYTES_32 <32 bytes>
  // 00 20 <32>
  if (len === 34 && scriptPubKey[0] === 0x00 && scriptPubKey[1] === 0x20) {
    const hash = scriptPubKey.subarray(2, 34);
    return bech32Encode('bc', 0, hash);
  }

  // P2TR: OP_1 OP_PUSHBYTES_32 <32 bytes>
  // 51 20 <32>
  if (len === 34 && scriptPubKey[0] === 0x51 && scriptPubKey[1] === 0x20) {
    const pubkey = scriptPubKey.subarray(2, 34);
    return bech32Encode('bc', 1, pubkey);
  }

  return null;
}
