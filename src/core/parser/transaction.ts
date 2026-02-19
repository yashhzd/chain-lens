import { ParsedInput, ParsedOutput, ParsedTransaction } from '../types';
import { readVarInt } from './varint';

function reverseBuffer(buf: Buffer): Buffer {
  const reversed = Buffer.alloc(buf.length);
  for (let i = 0; i < buf.length; i++) {
    reversed[i] = buf[buf.length - 1 - i];
  }
  return reversed;
}

export function parseTransaction(rawHex: string): ParsedTransaction {
  const buf = Buffer.from(rawHex, 'hex');
  let offset = 0;

  // Version (4 bytes LE, signed int32)
  const version = buf.readInt32LE(offset);
  offset += 4;

  // Check for SegWit marker
  let segwit = false;
  if (buf[offset] === 0x00 && buf[offset + 1] === 0x01) {
    segwit = true;
    offset += 2; // skip marker and flag
  }

  // Read input count
  const { value: inputCount, bytesRead: inputCountBytes } = readVarInt(buf, offset);
  offset += inputCountBytes;

  // Parse inputs
  const inputs: ParsedInput[] = [];
  for (let i = 0; i < inputCount; i++) {
    // txid (32 bytes, reverse for display)
    const txidBytes = buf.subarray(offset, offset + 32);
    const txid = reverseBuffer(txidBytes).toString('hex');
    offset += 32;

    // vout (4 bytes LE)
    const vout = buf.readUInt32LE(offset);
    offset += 4;

    // scriptSig (varint length + data)
    const { value: scriptSigLen, bytesRead: ssLenBytes } = readVarInt(buf, offset);
    offset += ssLenBytes;
    const scriptSig = Buffer.from(buf.subarray(offset, offset + scriptSigLen));
    offset += scriptSigLen;

    // sequence (4 bytes LE)
    const sequence = buf.readUInt32LE(offset);
    offset += 4;

    inputs.push({ txid, vout, sequence, script_sig: scriptSig, witness: [] });
  }

  // Read output count
  const { value: outputCount, bytesRead: outputCountBytes } = readVarInt(buf, offset);
  offset += outputCountBytes;

  // Parse outputs
  const outputs: ParsedOutput[] = [];
  for (let i = 0; i < outputCount; i++) {
    // value (8 bytes LE)
    const valueLo = buf.readUInt32LE(offset);
    const valueHi = buf.readUInt32LE(offset + 4);
    const value = BigInt(valueHi) * BigInt(0x100000000) + BigInt(valueLo);
    offset += 8;

    // scriptPubKey (varint length + data)
    const { value: spkLen, bytesRead: spkLenBytes } = readVarInt(buf, offset);
    offset += spkLenBytes;
    const scriptPubKey = Buffer.from(buf.subarray(offset, offset + spkLen));
    offset += spkLen;

    outputs.push({ value, script_pubkey: scriptPubKey });
  }

  // If SegWit, read witness data for each input
  if (segwit) {
    for (let i = 0; i < inputCount; i++) {
      const { value: itemCount, bytesRead: icBytes } = readVarInt(buf, offset);
      offset += icBytes;

      const witnessItems: Buffer[] = [];
      for (let j = 0; j < itemCount; j++) {
        const { value: itemLen, bytesRead: ilBytes } = readVarInt(buf, offset);
        offset += ilBytes;
        const item = Buffer.from(buf.subarray(offset, offset + itemLen));
        offset += itemLen;
        witnessItems.push(item);
      }
      inputs[i].witness = witnessItems;
    }
  }

  // Locktime (4 bytes LE)
  const locktime = buf.readUInt32LE(offset);

  // Build rawNoWitness (legacy serialization): version + inputs + outputs + locktime
  const rawNoWitnessChunks: Buffer[] = [];

  // Version
  const versionBuf = Buffer.alloc(4);
  versionBuf.writeInt32LE(version, 0);
  rawNoWitnessChunks.push(versionBuf);

  // Input count varint + inputs
  rawNoWitnessChunks.push(encodeVarInt(inputCount));
  for (const inp of inputs) {
    // txid in internal byte order (reverse back from display order)
    rawNoWitnessChunks.push(reverseBuffer(Buffer.from(inp.txid, 'hex')));
    const voutBuf = Buffer.alloc(4);
    voutBuf.writeUInt32LE(inp.vout, 0);
    rawNoWitnessChunks.push(voutBuf);
    rawNoWitnessChunks.push(encodeVarInt(inp.script_sig.length));
    rawNoWitnessChunks.push(inp.script_sig);
    const seqBuf = Buffer.alloc(4);
    seqBuf.writeUInt32LE(inp.sequence, 0);
    rawNoWitnessChunks.push(seqBuf);
  }

  // Output count varint + outputs
  rawNoWitnessChunks.push(encodeVarInt(outputCount));
  for (const out of outputs) {
    const valBuf = Buffer.alloc(8);
    const valNum = Number(out.value);
    valBuf.writeUInt32LE(valNum & 0xffffffff, 0);
    valBuf.writeUInt32LE(Math.floor(valNum / 0x100000000), 4);
    rawNoWitnessChunks.push(valBuf);
    rawNoWitnessChunks.push(encodeVarInt(out.script_pubkey.length));
    rawNoWitnessChunks.push(out.script_pubkey);
  }

  // Locktime
  const locktimeBuf = Buffer.alloc(4);
  locktimeBuf.writeUInt32LE(locktime, 0);
  rawNoWitnessChunks.push(locktimeBuf);

  const rawNoWitness = Buffer.concat(rawNoWitnessChunks);

  return {
    version,
    inputs,
    outputs,
    locktime,
    segwit,
    raw: buf,
    rawNoWitness,
  };
}

function encodeVarInt(value: number): Buffer {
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
