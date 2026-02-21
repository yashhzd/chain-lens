const OPCODES: Record<number, string> = {
  0x00: 'OP_0',
  0x4f: 'OP_1NEGATE',
  0x51: 'OP_1',
  0x52: 'OP_2',
  0x53: 'OP_3',
  0x54: 'OP_4',
  0x55: 'OP_5',
  0x56: 'OP_6',
  0x57: 'OP_7',
  0x58: 'OP_8',
  0x59: 'OP_9',
  0x5a: 'OP_10',
  0x5b: 'OP_11',
  0x5c: 'OP_12',
  0x5d: 'OP_13',
  0x5e: 'OP_14',
  0x5f: 'OP_15',
  0x60: 'OP_16',
  0x61: 'OP_NOP',
  0x63: 'OP_IF',
  0x64: 'OP_NOTIF',
  0x67: 'OP_ELSE',
  0x68: 'OP_ENDIF',
  0x69: 'OP_VERIFY',
  0x6a: 'OP_RETURN',
  0x6b: 'OP_TOALTSTACK',
  0x6c: 'OP_FROMALTSTACK',
  0x73: 'OP_IFDUP',
  0x74: 'OP_DEPTH',
  0x75: 'OP_DROP',
  0x76: 'OP_DUP',
  0x77: 'OP_NIP',
  0x78: 'OP_OVER',
  0x79: 'OP_PICK',
  0x7a: 'OP_ROLL',
  0x7b: 'OP_ROT',
  0x7c: 'OP_SWAP',
  0x7d: 'OP_TUCK',
  0x6d: 'OP_2DROP',
  0x6e: 'OP_2DUP',
  0x6f: 'OP_3DUP',
  0x70: 'OP_2OVER',
  0x71: 'OP_2ROT',
  0x72: 'OP_2SWAP',
  0x82: 'OP_SIZE',
  0x87: 'OP_EQUAL',
  0x88: 'OP_EQUALVERIFY',
  0x8b: 'OP_1ADD',
  0x8c: 'OP_1SUB',
  0x8f: 'OP_NEGATE',
  0x90: 'OP_ABS',
  0x91: 'OP_NOT',
  0x92: 'OP_0NOTEQUAL',
  0x93: 'OP_ADD',
  0x94: 'OP_SUB',
  0x9a: 'OP_BOOLAND',
  0x9b: 'OP_BOOLOR',
  0x9c: 'OP_NUMEQUAL',
  0x9d: 'OP_NUMEQUALVERIFY',
  0x9e: 'OP_NUMNOTEQUAL',
  0x9f: 'OP_LESSTHAN',
  0xa0: 'OP_GREATERTHAN',
  0xa1: 'OP_LESSTHANOREQUAL',
  0xa2: 'OP_GREATERTHANOREQUAL',
  0xa3: 'OP_MIN',
  0xa4: 'OP_MAX',
  0xa5: 'OP_WITHIN',
  0xa6: 'OP_RIPEMD160',
  0xa7: 'OP_SHA1',
  0xa8: 'OP_SHA256',
  0xa9: 'OP_HASH160',
  0xaa: 'OP_HASH256',
  0xab: 'OP_CODESEPARATOR',
  0xac: 'OP_CHECKSIG',
  0xad: 'OP_CHECKSIGVERIFY',
  0xae: 'OP_CHECKMULTISIG',
  0xaf: 'OP_CHECKMULTISIGVERIFY',
  0xb0: 'OP_NOP1',
  0xb1: 'OP_CHECKLOCKTIMEVERIFY',
  0xb2: 'OP_CHECKSEQUENCEVERIFY',
  0xb3: 'OP_NOP4',
  0xb4: 'OP_NOP5',
  0xb5: 'OP_NOP6',
  0xb6: 'OP_NOP7',
  0xb7: 'OP_NOP8',
  0xb8: 'OP_NOP9',
  0xb9: 'OP_NOP10',
  0xba: 'OP_CHECKSIGADD',
};

export function disassembleScript(script: Buffer): string {
  if (script.length === 0) return '';

  const parts: string[] = [];
  let i = 0;

  while (i < script.length) {
    const opcode = script[i];

    if (opcode === 0x00) {
      parts.push('OP_0');
      i++;
    } else if (opcode >= 0x01 && opcode <= 0x4b) {
      // Direct push of N bytes
      const n = opcode;
      const data = script.subarray(i + 1, i + 1 + n);
      parts.push(`OP_PUSHBYTES_${n} ${data.toString('hex')}`);
      i += 1 + n;
    } else if (opcode === 0x4c) {
      // OP_PUSHDATA1
      const len = script[i + 1];
      const data = script.subarray(i + 2, i + 2 + len);
      parts.push(`OP_PUSHDATA1 ${data.toString('hex')}`);
      i += 2 + len;
    } else if (opcode === 0x4d) {
      // OP_PUSHDATA2
      const len = script.readUInt16LE(i + 1);
      const data = script.subarray(i + 3, i + 3 + len);
      parts.push(`OP_PUSHDATA2 ${data.toString('hex')}`);
      i += 3 + len;
    } else if (opcode === 0x4e) {
      // OP_PUSHDATA4
      const len = script.readUInt32LE(i + 1);
      const data = script.subarray(i + 5, i + 5 + len);
      parts.push(`OP_PUSHDATA4 ${data.toString('hex')}`);
      i += 5 + len;
    } else {
      const name = OPCODES[opcode];
      if (name) {
        parts.push(name);
      } else {
        parts.push(`OP_UNKNOWN_0x${opcode.toString(16).padStart(2, '0')}`);
      }
      i++;
    }
  }

  return parts.join(' ');
}

export function classifyOutput(scriptPubKey: Buffer): string {
  const len = scriptPubKey.length;

  // P2PKH: 76 a9 14 <20> 88 ac
  if (
    len === 25 &&
    scriptPubKey[0] === 0x76 &&
    scriptPubKey[1] === 0xa9 &&
    scriptPubKey[2] === 0x14 &&
    scriptPubKey[23] === 0x88 &&
    scriptPubKey[24] === 0xac
  ) {
    return 'p2pkh';
  }

  // P2SH: a9 14 <20> 87
  if (
    len === 23 &&
    scriptPubKey[0] === 0xa9 &&
    scriptPubKey[1] === 0x14 &&
    scriptPubKey[22] === 0x87
  ) {
    return 'p2sh';
  }

  // P2WPKH: 00 14 <20>
  if (len === 22 && scriptPubKey[0] === 0x00 && scriptPubKey[1] === 0x14) {
    return 'p2wpkh';
  }

  // P2WSH: 00 20 <32>
  if (len === 34 && scriptPubKey[0] === 0x00 && scriptPubKey[1] === 0x20) {
    return 'p2wsh';
  }

  // P2TR: 51 20 <32>
  if (len === 34 && scriptPubKey[0] === 0x51 && scriptPubKey[1] === 0x20) {
    return 'p2tr';
  }

  // OP_RETURN
  if (len > 0 && scriptPubKey[0] === 0x6a) {
    return 'op_return';
  }

  return 'unknown';
}

export function classifyInput(
  prevoutScriptPubKey: Buffer,
  scriptSig: Buffer,
  witness: Buffer[]
): string {
  const pLen = prevoutScriptPubKey.length;

  // P2PKH prevout
  if (
    pLen === 25 &&
    prevoutScriptPubKey[0] === 0x76 &&
    prevoutScriptPubKey[1] === 0xa9 &&
    prevoutScriptPubKey[2] === 0x14 &&
    prevoutScriptPubKey[23] === 0x88 &&
    prevoutScriptPubKey[24] === 0xac
  ) {
    return 'p2pkh';
  }

  // P2SH prevout
  if (
    pLen === 23 &&
    prevoutScriptPubKey[0] === 0xa9 &&
    prevoutScriptPubKey[1] === 0x14 &&
    prevoutScriptPubKey[22] === 0x87
  ) {
    if (witness.length > 0) {
      // Check if scriptSig is a push of 0x0014{20} (P2SH-P2WPKH)
      if (
        scriptSig.length === 23 &&
        scriptSig[0] === 0x16 &&
        scriptSig[1] === 0x00 &&
        scriptSig[2] === 0x14
      ) {
        return 'p2sh-p2wpkh';
      }
      // Check if scriptSig is a push of 0x0020{32} (P2SH-P2WSH)
      if (
        scriptSig.length === 35 &&
        scriptSig[0] === 0x22 &&
        scriptSig[1] === 0x00 &&
        scriptSig[2] === 0x20
      ) {
        return 'p2sh-p2wsh';
      }
    }
    return 'unknown';
  }

  // P2WPKH prevout
  if (pLen === 22 && prevoutScriptPubKey[0] === 0x00 && prevoutScriptPubKey[1] === 0x14) {
    return 'p2wpkh';
  }

  // P2WSH prevout
  if (pLen === 34 && prevoutScriptPubKey[0] === 0x00 && prevoutScriptPubKey[1] === 0x20) {
    return 'p2wsh';
  }

  // P2TR prevout
  if (pLen === 34 && prevoutScriptPubKey[0] === 0x51 && prevoutScriptPubKey[1] === 0x20) {
    // Determine witness items, accounting for annex
    let effectiveWitness = witness;
    if (
      witness.length >= 2 &&
      witness[witness.length - 1].length > 0 &&
      witness[witness.length - 1][0] === 0x50
    ) {
      // Last item is annex, exclude it
      effectiveWitness = witness.slice(0, -1);
    }

    // Key-path: exactly 1 witness item (64-byte or 65-byte Schnorr signature)
    if (
      effectiveWitness.length === 1 &&
      (effectiveWitness[0].length === 64 || effectiveWitness[0].length === 65)
    ) {
      return 'p2tr_keypath';
    }
    return 'p2tr_scriptpath';
  }

  return 'unknown';
}

export function parseOpReturnData(scriptPubKey: Buffer): {
  hex: string;
  utf8: string | null;
  protocol: string;
} {
  // Skip OP_RETURN byte (0x6a)
  let i = 1;
  const dataChunks: Buffer[] = [];

  while (i < scriptPubKey.length) {
    const opcode = scriptPubKey[i];

    if (opcode === 0x00) {
      // OP_0: pushes empty byte array
      dataChunks.push(Buffer.alloc(0));
      i++;
    } else if (opcode >= 0x01 && opcode <= 0x4b) {
      // Direct push of N bytes
      const n = opcode;
      const chunk = scriptPubKey.subarray(i + 1, i + 1 + n);
      dataChunks.push(chunk);
      i += 1 + n;
    } else if (opcode === 0x4c) {
      // OP_PUSHDATA1
      const len = scriptPubKey[i + 1];
      const chunk = scriptPubKey.subarray(i + 2, i + 2 + len);
      dataChunks.push(chunk);
      i += 2 + len;
    } else if (opcode === 0x4d) {
      // OP_PUSHDATA2
      const len = scriptPubKey.readUInt16LE(i + 1);
      const chunk = scriptPubKey.subarray(i + 3, i + 3 + len);
      dataChunks.push(chunk);
      i += 3 + len;
    } else if (opcode === 0x4e) {
      // OP_PUSHDATA4
      const len = scriptPubKey.readUInt32LE(i + 1);
      const chunk = scriptPubKey.subarray(i + 5, i + 5 + len);
      dataChunks.push(chunk);
      i += 5 + len;
    } else {
      // Non-push opcode, skip
      i++;
    }
  }

  const concatenated = Buffer.concat(dataChunks);
  const hex = concatenated.toString('hex');

  // Attempt UTF-8 decode
  let utf8: string | null = null;
  try {
    const decoded = concatenated.toString('utf8');
    // Validate: check for replacement characters that indicate invalid UTF-8
    if (!decoded.includes('\ufffd') && concatenated.length > 0) {
      // Also verify by re-encoding
      const reEncoded = Buffer.from(decoded, 'utf8');
      if (reEncoded.equals(concatenated)) {
        utf8 = decoded;
      }
    }
  } catch {
    utf8 = null;
  }

  // Detect protocol
  let protocol = 'unknown';
  if (hex.startsWith('6f6d6e69')) {
    protocol = 'omni';
  } else if (hex.startsWith('0109f91102')) {
    protocol = 'opentimestamps';
  }

  return { hex, utf8, protocol };
}
