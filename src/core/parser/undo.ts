import { xorDecode } from './xor';
import { readVarInt } from './varint';

export interface UndoPrevout {
  height: number;
  isCoinbase: boolean;
  value_sats: number;
  script_pubkey: Buffer;
}

export interface BlockUndo {
  txUndos: UndoPrevout[][];
}

// Bitcoin Core custom varint (different from CompactSize)
// Used for height/coinbase, amount, and nSize fields
function readBitcoinCoreVarInt(
  buf: Buffer,
  offset: number,
): { value: number; bytesRead: number } {
  let n = 0;
  let bytesRead = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const chData = buf[offset + bytesRead];
    bytesRead++;

    if (n > Number.MAX_SAFE_INTEGER / 128) {
      throw new Error('Undo varint overflow');
    }
    n = n * 128 + (chData & 0x7f);

    if ((chData & 0x80) !== 0) {
      if (n > Number.MAX_SAFE_INTEGER / 128 - 1) {
        throw new Error('Undo varint overflow');
      }
      n++;
    } else {
      return { value: n, bytesRead };
    }
  }
}

function decompressAmount(x: number): number {
  if (x === 0) return 0;
  x--;
  let e = x % 10;
  x = Math.floor(x / 10);
  let n: number;
  if (e < 9) {
    const d = (x % 9) + 1;
    x = Math.floor(x / 9);
    n = x * 10 + d;
  } else {
    n = x + 1;
  }
  while (e > 0) {
    n *= 10;
    e--;
  }
  return n;
}

function decompressScript(
  buf: Buffer,
  offset: number,
): { script: Buffer; bytesRead: number } {
  // nSize uses Bitcoin Core varint
  const { value: nSize, bytesRead: nSizeBytes } = readBitcoinCoreVarInt(
    buf,
    offset,
  );
  const currentOffset = offset + nSizeBytes;

  if (nSize === 0) {
    // P2PKH template
    const hash = buf.subarray(currentOffset, currentOffset + 20);
    const script = Buffer.alloc(25);
    script[0] = 0x76; // OP_DUP
    script[1] = 0xa9; // OP_HASH160
    script[2] = 0x14; // PUSHBYTES_20
    hash.copy(script, 3);
    script[23] = 0x88; // OP_EQUALVERIFY
    script[24] = 0xac; // OP_CHECKSIG
    return { script, bytesRead: nSizeBytes + 20 };
  }

  if (nSize === 1) {
    // P2SH template
    const hash = buf.subarray(currentOffset, currentOffset + 20);
    const script = Buffer.alloc(23);
    script[0] = 0xa9; // OP_HASH160
    script[1] = 0x14; // PUSHBYTES_20
    hash.copy(script, 2);
    script[22] = 0x87; // OP_EQUAL
    return { script, bytesRead: nSizeBytes + 20 };
  }

  if (nSize === 2 || nSize === 3) {
    // Compressed pubkey
    const xCoord = buf.subarray(currentOffset, currentOffset + 32);
    const prefix = nSize === 2 ? 0x02 : 0x03;
    const script = Buffer.alloc(35);
    script[0] = 0x21; // PUSHBYTES_33
    script[1] = prefix;
    xCoord.copy(script, 2);
    script[34] = 0xac; // OP_CHECKSIG
    return { script, bytesRead: nSizeBytes + 32 };
  }

  if (nSize === 4 || nSize === 5) {
    // Uncompressed pubkey (stored as compressed)
    const xCoord = buf.subarray(currentOffset, currentOffset + 32);
    const prefix = nSize === 4 ? 0x02 : 0x03;
    const script = Buffer.alloc(35);
    script[0] = 0x21; // PUSHBYTES_33
    script[1] = prefix;
    xCoord.copy(script, 2);
    script[34] = 0xac; // OP_CHECKSIG
    return { script, bytesRead: nSizeBytes + 32 };
  }

  // nSize >= 6: raw script of length (nSize - 6)
  const scriptLen = nSize - 6;
  const script = Buffer.from(buf.subarray(currentOffset, currentOffset + scriptLen));
  return { script, bytesRead: nSizeBytes + scriptLen };
}

// Generator that yields one block's undo data at a time
// Rev files have the same wrapper format as blk files: magic(4) + size(4) + data
export function* iterateUndos(
  revData: Buffer,
  xorKey: Buffer,
): Generator<BlockUndo> {
  const decoded = xorDecode(revData, xorKey);
  let offset = 0;

  while (offset + 8 <= decoded.length) {
    // Check for all-zeros padding at EOF
    let allZero = true;
    for (let i = offset; i < decoded.length; i++) {
      if (decoded[i] !== 0) {
        allZero = false;
        break;
      }
    }
    if (allZero) break;

    // Read magic bytes (4)
    const magic = decoded.readUInt32LE(offset);
    if (magic !== 0xd9b4bef9) {
      throw new Error(
        `Invalid undo magic bytes at offset ${offset}: 0x${magic.toString(16).padStart(8, '0')}`,
      );
    }
    offset += 4;

    // Read undo block size (4)
    const undoSize = decoded.readUInt32LE(offset);
    offset += 4;

    const undoEnd = offset + undoSize;

    // Number of non-coinbase transaction undos - uses CompactSize (standard varint)
    const { value: txUndoCount, bytesRead: txUndoCountBytes } =
      readVarInt(decoded, offset);
    offset += txUndoCountBytes;

    const txUndos: UndoPrevout[][] = [];

    for (let t = 0; t < txUndoCount; t++) {
      // Number of prevouts for this tx - uses CompactSize
      const { value: prevoutCount, bytesRead: prevoutCountBytes } =
        readVarInt(decoded, offset);
      offset += prevoutCountBytes;

      const prevouts: UndoPrevout[] = [];

      for (let p = 0; p < prevoutCount; p++) {
        // Height + coinbase flag: Bitcoin Core varint, encoded as (height << 1) | coinbase
        const { value: heightCode, bytesRead: heightCodeBytes } =
          readBitcoinCoreVarInt(decoded, offset);
        offset += heightCodeBytes;

        const isCoinbase = (heightCode & 1) !== 0;
        const height = heightCode >>> 1;

        // Legacy version field: present when height > 0 (always 0 in modern writes)
        if (height > 0) {
          const { bytesRead: versionBytes } =
            readBitcoinCoreVarInt(decoded, offset);
          offset += versionBytes;
        }

        // Compressed amount: Bitcoin Core varint
        const { value: compressedAmount, bytesRead: amountBytes } =
          readBitcoinCoreVarInt(decoded, offset);
        offset += amountBytes;

        const value_sats = decompressAmount(compressedAmount);

        // Compressed script
        const { script, bytesRead: scriptBytes } = decompressScript(
          decoded,
          offset,
        );
        offset += scriptBytes;

        prevouts.push({
          height,
          isCoinbase,
          value_sats,
          script_pubkey: script,
        });
      }

      txUndos.push(prevouts);
    }

    // Skip to end of this undo block (in case we didn't consume all bytes)
    offset = undoEnd;

    // Skip 32-byte checksum (SHA256d of block_hash + undo_data) appended by Bitcoin Core
    offset += 32;

    yield { txUndos };
  }
}

// Keep non-generator version for compatibility
export function parseUndoFile(
  revData: Buffer,
  xorKey: Buffer,
  blockCount: number,
): BlockUndo[] {
  const results: BlockUndo[] = [];
  let count = 0;
  for (const undo of iterateUndos(revData, xorKey)) {
    results.push(undo);
    count++;
    if (count >= blockCount) break;
  }
  return results;
}
