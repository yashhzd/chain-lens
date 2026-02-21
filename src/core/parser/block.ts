import { xorDecode } from './xor';
import { readVarInt } from './varint';
import { sha256d } from '../encoding/hash';
import { ParsedTransaction, ParsedInput, ParsedOutput } from '../types';

export interface ParsedBlock {
  header: {
    version: number;
    prevBlockHash: string;
    merkleRoot: string;
    timestamp: number;
    bits: string;
    nonce: number;
  };
  headerRaw: Buffer;
  transactions: ParsedTransaction[];
}

export function parseTransactionFromBuffer(
  buf: Buffer,
  startOffset: number,
): { tx: ParsedTransaction; bytesConsumed: number } {
  let offset = startOffset;
  const txStart = offset;

  const version = buf.readInt32LE(offset);
  offset += 4;

  let segwit = false;
  if (buf[offset] === 0x00 && buf[offset + 1] === 0x01) {
    segwit = true;
    offset += 2;
  }

  const { value: inputCount, bytesRead: inputCountBytes } = readVarInt(buf, offset);
  offset += inputCountBytes;

  const inputs: ParsedInput[] = [];
  for (let i = 0; i < inputCount; i++) {
    const txidBytes = buf.subarray(offset, offset + 32);
    const txid = Buffer.from(txidBytes).reverse().toString('hex');
    offset += 32;

    const vout = buf.readUInt32LE(offset);
    offset += 4;

    const { value: scriptSigLen, bytesRead: scriptSigLenBytes } = readVarInt(buf, offset);
    offset += scriptSigLenBytes;
    const script_sig = Buffer.from(buf.subarray(offset, offset + scriptSigLen));
    offset += scriptSigLen;

    const sequence = buf.readUInt32LE(offset);
    offset += 4;

    inputs.push({ txid, vout, sequence, script_sig, witness: [] });
  }

  const { value: outputCount, bytesRead: outputCountBytes } = readVarInt(buf, offset);
  offset += outputCountBytes;

  const outputs: ParsedOutput[] = [];
  for (let i = 0; i < outputCount; i++) {
    const lo = buf.readUInt32LE(offset);
    const hi = buf.readUInt32LE(offset + 4);
    const value = BigInt(hi) * BigInt(0x100000000) + BigInt(lo);
    offset += 8;

    const { value: scriptPubKeyLen, bytesRead: scriptPubKeyLenBytes } = readVarInt(buf, offset);
    offset += scriptPubKeyLenBytes;
    const script_pubkey = Buffer.from(buf.subarray(offset, offset + scriptPubKeyLen));
    offset += scriptPubKeyLen;

    outputs.push({ value, script_pubkey });
  }

  if (segwit) {
    for (let i = 0; i < inputCount; i++) {
      const { value: witnessCount, bytesRead: witnessCountBytes } = readVarInt(buf, offset);
      offset += witnessCountBytes;

      const witnessItems: Buffer[] = [];
      for (let j = 0; j < witnessCount; j++) {
        const { value: itemLen, bytesRead: itemLenBytes } = readVarInt(buf, offset);
        offset += itemLenBytes;
        const item = Buffer.from(buf.subarray(offset, offset + itemLen));
        offset += itemLen;
        witnessItems.push(item);
      }
      inputs[i].witness = witnessItems;
    }
  }

  const locktime = buf.readUInt32LE(offset);
  offset += 4;

  const bytesConsumed = offset - startOffset;
  const totalSize = bytesConsumed;

  // Compute hashes and sizes without storing large raw buffers
  let txidHash: Buffer;
  let wtxidHash: Buffer | undefined;
  let baseSize: number;

  if (segwit) {
    // wtxid from full serialization
    wtxidHash = sha256d(buf.subarray(txStart, offset));

    // Build non-witness serialization for txid
    const parts: Buffer[] = [];
    const versionBuf = Buffer.alloc(4);
    versionBuf.writeInt32LE(version);
    parts.push(versionBuf);

    parts.push(encodeVarIntBuf(inputCount));
    for (const inp of inputs) {
      const txidBuf = Buffer.from(inp.txid, 'hex');
      parts.push(Buffer.from(txidBuf).reverse());
      const voutBuf = Buffer.alloc(4);
      voutBuf.writeUInt32LE(inp.vout);
      parts.push(voutBuf);
      parts.push(encodeVarIntBuf(inp.script_sig.length));
      parts.push(inp.script_sig);
      const seqBuf = Buffer.alloc(4);
      seqBuf.writeUInt32LE(inp.sequence);
      parts.push(seqBuf);
    }

    parts.push(encodeVarIntBuf(outputCount));
    for (const out of outputs) {
      const valueBuf = Buffer.alloc(8);
      valueBuf.writeUInt32LE(Number(out.value & BigInt(0xffffffff)));
      valueBuf.writeUInt32LE(Number(out.value >> BigInt(32)), 4);
      parts.push(valueBuf);
      parts.push(encodeVarIntBuf(out.script_pubkey.length));
      parts.push(out.script_pubkey);
    }

    const locktimeBuf = Buffer.alloc(4);
    locktimeBuf.writeUInt32LE(locktime);
    parts.push(locktimeBuf);

    const rawNoWitness = Buffer.concat(parts);
    baseSize = rawNoWitness.length;
    txidHash = sha256d(rawNoWitness);
  } else {
    baseSize = totalSize;
    txidHash = sha256d(buf.subarray(txStart, offset));
  }

  const emptyBuf = Buffer.alloc(0);
  const tx: ParsedTransaction = {
    version,
    inputs,
    outputs,
    locktime,
    segwit,
    raw: emptyBuf,
    rawNoWitness: emptyBuf,
    txidHash,
    wtxidHash,
    totalSize,
    baseSize,
  };

  return { tx, bytesConsumed };
}

function encodeVarIntBuf(value: number): Buffer {
  if (value < 0xfd) {
    const buf = Buffer.alloc(1);
    buf[0] = value;
    return buf;
  }
  if (value <= 0xffff) {
    const buf = Buffer.alloc(3);
    buf[0] = 0xfd;
    buf.writeUInt16LE(value, 1);
    return buf;
  }
  if (value <= 0xffffffff) {
    const buf = Buffer.alloc(5);
    buf[0] = 0xfe;
    buf.writeUInt32LE(value, 1);
    return buf;
  }
  const buf = Buffer.alloc(9);
  buf[0] = 0xff;
  buf.writeUInt32LE(value & 0xffffffff, 1);
  buf.writeUInt32LE(Math.floor(value / 0x100000000), 5);
  return buf;
}

// Generator that yields one block at a time for memory-efficient processing
export function* iterateBlocks(
  blkData: Buffer,
  xorKey: Buffer,
): Generator<ParsedBlock> {
  const decoded = xorDecode(blkData, xorKey);
  let offset = 0;

  while (offset + 8 <= decoded.length) {
    let allZero = true;
    for (let i = offset; i < decoded.length; i++) {
      if (decoded[i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;

    const magic = decoded.readUInt32LE(offset);
    if (magic !== 0xd9b4bef9) {
      throw new Error(
        `Invalid magic bytes at offset ${offset}: 0x${magic.toString(16).padStart(8, '0')}`,
      );
    }
    offset += 4;

    const blockSize = decoded.readUInt32LE(offset);
    offset += 4;
    const blockEnd = offset + blockSize;

    const headerRaw = Buffer.from(decoded.subarray(offset, offset + 80));

    const version = decoded.readInt32LE(offset);
    offset += 4;

    const prevBlockHash = Buffer.from(decoded.subarray(offset, offset + 32))
      .reverse()
      .toString('hex');
    offset += 32;

    const merkleRoot = Buffer.from(decoded.subarray(offset, offset + 32))
      .reverse()
      .toString('hex');
    offset += 32;

    const timestamp = decoded.readUInt32LE(offset);
    offset += 4;

    const bitsRaw = decoded.readUInt32LE(offset);
    const bits = bitsRaw.toString(16).padStart(8, '0');
    offset += 4;

    const nonce = decoded.readUInt32LE(offset);
    offset += 4;

    const { value: txCount, bytesRead: txCountBytes } = readVarInt(decoded, offset);
    offset += txCountBytes;

    const transactions: ParsedTransaction[] = [];
    for (let i = 0; i < txCount; i++) {
      const { tx, bytesConsumed } = parseTransactionFromBuffer(decoded, offset);
      transactions.push(tx);
      offset += bytesConsumed;
    }

    if (offset !== blockEnd) {
      offset = blockEnd;
    }

    yield {
      header: { version, prevBlockHash, merkleRoot, timestamp, bits, nonce },
      headerRaw,
      transactions,
    };
  }
}

// Keep non-generator version for compatibility (counts blocks)
export function parseBlockFile(
  blkData: Buffer,
  xorKey: Buffer,
): ParsedBlock[] {
  return [...iterateBlocks(blkData, xorKey)];
}

export interface BlockHeaderInfo {
  version: number;
  prevBlockHash: string;
  merkleRoot: string;
  timestamp: number;
  bits: string;
  nonce: number;
  headerRaw: Buffer;
  txCount: number;
  coinbaseScriptSig: Buffer;
  blockDataStart: number;
  blockDataEnd: number;
}

// Lightweight generator that only parses block headers + coinbase scriptSig.
// Skips full transaction parsing by jumping to blockEnd, using ~1000x less memory.
export function* iterateBlockHeaders(
  blkData: Buffer,
  xorKey: Buffer,
): Generator<BlockHeaderInfo> {
  const decoded = xorDecode(blkData, xorKey);
  let offset = 0;

  while (offset + 8 <= decoded.length) {
    let allZero = true;
    for (let i = offset; i < decoded.length; i++) {
      if (decoded[i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;

    const magic = decoded.readUInt32LE(offset);
    if (magic !== 0xd9b4bef9) {
      throw new Error(
        `Invalid magic bytes at offset ${offset}: 0x${magic.toString(16).padStart(8, '0')}`,
      );
    }
    offset += 4;

    const blockSize = decoded.readUInt32LE(offset);
    offset += 4;
    const blockDataStart = offset;
    const blockEnd = offset + blockSize;

    // Parse 80-byte header
    const headerRaw = Buffer.from(decoded.subarray(offset, offset + 80));
    const version = decoded.readInt32LE(offset);
    offset += 4;
    const prevBlockHash = Buffer.from(decoded.subarray(offset, offset + 32))
      .reverse()
      .toString('hex');
    offset += 32;
    const merkleRoot = Buffer.from(decoded.subarray(offset, offset + 32))
      .reverse()
      .toString('hex');
    offset += 32;
    const timestamp = decoded.readUInt32LE(offset);
    offset += 4;
    const bitsRaw = decoded.readUInt32LE(offset);
    const bits = bitsRaw.toString(16).padStart(8, '0');
    offset += 4;
    const nonce = decoded.readUInt32LE(offset);
    offset += 4;

    const { value: txCount, bytesRead: txCountBytes } = readVarInt(
      decoded,
      offset,
    );
    offset += txCountBytes;

    // Parse minimal coinbase to extract BIP34 height from scriptSig
    let coinbaseScriptSig = Buffer.alloc(0);
    try {
      let cbOff = offset;
      // Skip version (4 bytes)
      cbOff += 4;
      // Check segwit marker
      if (
        cbOff + 2 <= blockEnd &&
        decoded[cbOff] === 0x00 &&
        decoded[cbOff + 1] === 0x01
      ) {
        cbOff += 2;
      }
      // Input count (varint)
      const { bytesRead: icBytes } = readVarInt(decoded, cbOff);
      cbOff += icBytes;
      // Skip prev txid (32) + prev vout (4)
      cbOff += 36;
      // ScriptSig length
      const { value: ssLen, bytesRead: ssLenBytes } = readVarInt(
        decoded,
        cbOff,
      );
      cbOff += ssLenBytes;
      // Read scriptSig (BIP34 height is in first few bytes)
      const ssReadLen = Math.min(ssLen, 100);
      coinbaseScriptSig = Buffer.from(
        decoded.subarray(cbOff, cbOff + ssReadLen),
      );
    } catch {
      // If coinbase parsing fails, height will default to 0
    }

    // Skip to end of block without parsing transactions
    offset = blockEnd;

    yield {
      version,
      prevBlockHash,
      merkleRoot,
      timestamp,
      bits,
      nonce,
      headerRaw,
      txCount,
      coinbaseScriptSig,
      blockDataStart,
      blockDataEnd: blockEnd,
    };
  }
}
