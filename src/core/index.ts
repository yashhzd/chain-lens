import { readFileSync } from 'fs';
import {
  FixtureInput,
  ParsedTransaction,
  Prevout,
  TransactionReport,
  ErrorReport,
  BlockReport,
  BlockHeader,
  CoinbaseInfo,
  BlockStats,
  VinReport,
  VoutReport,
} from './types';
import { sha256d } from './encoding/hash';
import { deriveAddress } from './encoding/address';
import { parseTransaction } from './parser/transaction';
import {
  disassembleScript,
  classifyOutput,
  classifyInput,
  parseOpReturnData,
} from './parser/script';
import { matchPrevouts, calculateFees } from './analysis/fees';
import { calculateWeight } from './analysis/weight';
import { analyzeTimelocks } from './analysis/timelock';
import { generateWarnings } from './analysis/warnings';
import {
  iterateBlocks,
  iterateBlockHeaders,
  parseTransactionFromBuffer,
  ParsedBlock,
} from './parser/block';
import { readVarInt } from './parser/varint';
import { iterateUndos } from './parser/undo';
import { computeMerkleRoot } from './analysis/merkle';

function computeTxid(rawNoWitness: Buffer): string {
  const hash = sha256d(rawNoWitness);
  // Reverse for display
  const reversed = Buffer.alloc(hash.length);
  for (let i = 0; i < hash.length; i++) {
    reversed[i] = hash[hash.length - 1 - i];
  }
  return reversed.toString('hex');
}

function computeWtxid(raw: Buffer): string {
  const hash = sha256d(raw);
  const reversed = Buffer.alloc(hash.length);
  for (let i = 0; i < hash.length; i++) {
    reversed[i] = hash[hash.length - 1 - i];
  }
  return reversed.toString('hex');
}

export function analyzeTransaction(
  fixture: FixtureInput
): TransactionReport | ErrorReport {
  try {
    const parsedTx = parseTransaction(fixture.raw_tx);

    // Match prevouts
    const prevoutMap = matchPrevouts(parsedTx, fixture.prevouts);

    // Calculate fees
    const fees = calculateFees(parsedTx, prevoutMap);

    // Calculate weight
    const weightInfo = calculateWeight(parsedTx);

    // Analyze timelocks
    const timelocks = analyzeTimelocks(parsedTx);

    // Compute IDs
    const txid = computeTxid(parsedTx.rawNoWitness);
    const wtxid = parsedTx.segwit ? computeWtxid(parsedTx.raw) : null;

    // Fee rate
    const feeRate =
      Math.round((fees.fee_sats / weightInfo.vbytes) * 100) / 100;

    // Build VinReports
    const vin: VinReport[] = parsedTx.inputs.map((inp, idx) => {
      const key = `${inp.txid}:${inp.vout}`;
      const prevout = prevoutMap.get(key);

      const prevoutScriptPubKey = prevout
        ? Buffer.from(prevout.script_pubkey_hex, 'hex')
        : Buffer.alloc(0);

      const scriptType = prevout
        ? classifyInput(prevoutScriptPubKey, inp.script_sig, inp.witness)
        : 'unknown';

      // For input address: derive from prevout scriptPubKey
      let address: string | null = null;
      if (prevout) {
        address = deriveAddress(prevoutScriptPubKey);
      }

      const vinReport: VinReport = {
        txid: inp.txid,
        vout: inp.vout,
        sequence: inp.sequence,
        script_sig_hex: inp.script_sig.toString('hex'),
        script_asm: disassembleScript(inp.script_sig),
        witness: inp.witness.map((w) => w.toString('hex')),
        script_type: scriptType,
        address,
        prevout: {
          value_sats: prevout ? prevout.value_sats : 0,
          script_pubkey_hex: prevout ? prevout.script_pubkey_hex : '',
        },
        relative_timelock: timelocks.per_input_timelocks[idx],
      };

      // Add witness_script_asm for P2WSH and P2SH-P2WSH
      if (
        (scriptType === 'p2wsh' || scriptType === 'p2sh-p2wsh') &&
        inp.witness.length > 0
      ) {
        const witnessScript = inp.witness[inp.witness.length - 1];
        vinReport.witness_script_asm = disassembleScript(witnessScript);
      }

      return vinReport;
    });

    // Build VoutReports
    const vout: VoutReport[] = parsedTx.outputs.map((out, idx) => {
      const scriptType = classifyOutput(out.script_pubkey);
      const address = deriveAddress(out.script_pubkey);

      const voutReport: VoutReport = {
        n: idx,
        value_sats: Number(out.value),
        script_pubkey_hex: out.script_pubkey.toString('hex'),
        script_asm: disassembleScript(out.script_pubkey),
        script_type: scriptType,
        address,
      };

      if (scriptType === 'op_return') {
        const opReturnData = parseOpReturnData(out.script_pubkey);
        voutReport.op_return_data_hex = opReturnData.hex;
        voutReport.op_return_data_utf8 = opReturnData.utf8;
        voutReport.op_return_protocol = opReturnData.protocol;
      }

      return voutReport;
    });

    // Build partial report for warnings
    const partialReport: Partial<TransactionReport> = {
      fee_sats: fees.fee_sats,
      fee_rate_sat_vb: feeRate,
      rbf_signaling: timelocks.rbf_signaling,
      vout,
    };

    const warnings = generateWarnings(partialReport);

    return {
      ok: true,
      network: fixture.network,
      segwit: parsedTx.segwit,
      txid,
      wtxid,
      version: parsedTx.version,
      locktime: parsedTx.locktime,
      size_bytes: weightInfo.size_bytes,
      weight: weightInfo.weight,
      vbytes: weightInfo.vbytes,
      total_input_sats: fees.total_input_sats,
      total_output_sats: fees.total_output_sats,
      fee_sats: fees.fee_sats,
      fee_rate_sat_vb: feeRate,
      rbf_signaling: timelocks.rbf_signaling,
      locktime_type: timelocks.locktime_type,
      locktime_value: timelocks.locktime_value,
      segwit_savings: weightInfo.segwit_savings,
      vin,
      vout,
      warnings,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: {
        code: 'PARSE_ERROR',
        message,
      },
    };
  }
}

function analyzeParsedTransaction(
  parsedTx: ParsedTransaction,
  prevouts: Prevout[],
  network: string,
  isCoinbase = false,
): TransactionReport | ErrorReport {
  try {
    const prevoutMap = matchPrevouts(parsedTx, prevouts, isCoinbase);
    const fees = calculateFees(parsedTx, prevoutMap);
    const weightInfo = calculateWeight(parsedTx);
    const timelocks = analyzeTimelocks(parsedTx);

    // Use pre-computed txidHash if available (block mode), else compute from raw
    let txid: string;
    if (parsedTx.txidHash) {
      const reversed = Buffer.alloc(parsedTx.txidHash.length);
      for (let i = 0; i < parsedTx.txidHash.length; i++) {
        reversed[i] = parsedTx.txidHash[parsedTx.txidHash.length - 1 - i];
      }
      txid = reversed.toString('hex');
    } else {
      txid = computeTxid(parsedTx.rawNoWitness);
    }
    let wtxid: string | null = null;
    if (parsedTx.segwit) {
      if (parsedTx.wtxidHash) {
        const wReversed = Buffer.alloc(parsedTx.wtxidHash.length);
        for (let i = 0; i < parsedTx.wtxidHash.length; i++) {
          wReversed[i] = parsedTx.wtxidHash[parsedTx.wtxidHash.length - 1 - i];
        }
        wtxid = wReversed.toString('hex');
      } else {
        wtxid = computeWtxid(parsedTx.raw);
      }
    }

    const feeRate =
      weightInfo.vbytes > 0
        ? Math.round((fees.fee_sats / weightInfo.vbytes) * 100) / 100
        : 0;

    const vin: VinReport[] = parsedTx.inputs.map((inp, idx) => {
      const key = `${inp.txid}:${inp.vout}`;
      const prevout = prevoutMap.get(key);

      const prevoutScriptPubKey = prevout
        ? Buffer.from(prevout.script_pubkey_hex, 'hex')
        : Buffer.alloc(0);

      const scriptType = prevout
        ? classifyInput(prevoutScriptPubKey, inp.script_sig, inp.witness)
        : 'unknown';

      let address: string | null = null;
      if (prevout) {
        address = deriveAddress(prevoutScriptPubKey);
      }

      const vinReport: VinReport = {
        txid: inp.txid,
        vout: inp.vout,
        sequence: inp.sequence,
        script_sig_hex: inp.script_sig.toString('hex'),
        script_asm: disassembleScript(inp.script_sig),
        witness: inp.witness.map((w) => w.toString('hex')),
        script_type: scriptType,
        address,
        prevout: {
          value_sats: prevout ? prevout.value_sats : 0,
          script_pubkey_hex: prevout ? prevout.script_pubkey_hex : '',
        },
        relative_timelock: timelocks.per_input_timelocks[idx],
      };

      if (
        (scriptType === 'p2wsh' || scriptType === 'p2sh-p2wsh') &&
        inp.witness.length > 0
      ) {
        const witnessScript = inp.witness[inp.witness.length - 1];
        vinReport.witness_script_asm = disassembleScript(witnessScript);
      }

      return vinReport;
    });

    const vout: VoutReport[] = parsedTx.outputs.map((out, idx) => {
      const scriptType = classifyOutput(out.script_pubkey);
      const address = deriveAddress(out.script_pubkey);

      const voutReport: VoutReport = {
        n: idx,
        value_sats: Number(out.value),
        script_pubkey_hex: out.script_pubkey.toString('hex'),
        script_asm: disassembleScript(out.script_pubkey),
        script_type: scriptType,
        address,
      };

      if (scriptType === 'op_return') {
        const opReturnData = parseOpReturnData(out.script_pubkey);
        voutReport.op_return_data_hex = opReturnData.hex;
        voutReport.op_return_data_utf8 = opReturnData.utf8;
        voutReport.op_return_protocol = opReturnData.protocol;
      }

      return voutReport;
    });

    const partialReport: Partial<TransactionReport> = {
      fee_sats: fees.fee_sats,
      fee_rate_sat_vb: feeRate,
      rbf_signaling: timelocks.rbf_signaling,
      vout,
    };

    const warnings = generateWarnings(partialReport);

    return {
      ok: true,
      network,
      segwit: parsedTx.segwit,
      txid,
      wtxid,
      version: parsedTx.version,
      locktime: parsedTx.locktime,
      size_bytes: weightInfo.size_bytes,
      weight: weightInfo.weight,
      vbytes: weightInfo.vbytes,
      total_input_sats: fees.total_input_sats,
      total_output_sats: fees.total_output_sats,
      fee_sats: fees.fee_sats,
      fee_rate_sat_vb: feeRate,
      rbf_signaling: timelocks.rbf_signaling,
      locktime_type: timelocks.locktime_type,
      locktime_value: timelocks.locktime_value,
      segwit_savings: weightInfo.segwit_savings,
      vin,
      vout,
      warnings,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: {
        code: 'PARSE_ERROR',
        message,
      },
    };
  }
}

function decodeBip34Height(scriptSig: Buffer): number {
  if (scriptSig.length === 0) return 0;
  const pushLen = scriptSig[0];
  if (pushLen === 0 || pushLen > scriptSig.length - 1) return 0;
  let height = 0;
  for (let i = 0; i < pushLen; i++) {
    height += scriptSig[1 + i] * Math.pow(256, i);
  }
  return height;
}

function isCoinbaseInput(txid: string, vout: number): boolean {
  return (
    txid === '0000000000000000000000000000000000000000000000000000000000000000' &&
    vout === 0xffffffff
  );
}

// Generator that yields one block report at a time for memory-efficient processing
export function* analyzeBlockStreaming(
  blkPath: string,
  revPath: string,
  xorPath: string,
): Generator<BlockReport | ErrorReport> {
  const blkData = readFileSync(blkPath);
  const revData = readFileSync(revPath);
  const xorKey = readFileSync(xorPath);

  // Collect all blocks and sort by BIP34 height.
  // Rev/undo files store undo data in chain-connection order (by height),
  // but blk files may store blocks in network-receipt order.
  const allBlocks: { block: ParsedBlock; height: number }[] = [];
  for (const block of iterateBlocks(blkData, Buffer.from(xorKey))) {
    const coinbaseScriptSig = block.transactions[0]?.inputs[0]?.script_sig;
    const height = coinbaseScriptSig ? decodeBip34Height(coinbaseScriptSig) : 0;
    allBlocks.push({ block, height });
  }
  allBlocks.sort((a, b) => a.height - b.height);

  const undoGen = iterateUndos(revData, xorKey);

  let b = 0;

  for (const { block } of allBlocks) {
    const undoResult = undoGen.next();
    const undo = undoResult.value;

    try {
      const blockHashRaw = sha256d(block.headerRaw);
      const blockHash = Buffer.from(blockHashRaw).reverse().toString('hex');

      const txids: Buffer[] = block.transactions.map((tx) =>
        tx.txidHash ? Buffer.from(tx.txidHash) : sha256d(tx.rawNoWitness),
      );
      const computedMerkle = computeMerkleRoot(txids);
      const computedMerkleHex = Buffer.from(computedMerkle)
        .reverse()
        .toString('hex');
      const merkleValid = computedMerkleHex === block.header.merkleRoot;

      if (!merkleValid) {
        yield {
          ok: false,
          error: {
            code: 'MERKLE_ROOT_MISMATCH',
            message: `Computed merkle root ${computedMerkleHex} does not match header ${block.header.merkleRoot}`,
          },
        };
        b++;
        continue;
      }

      const coinbaseTx = block.transactions[0];
      const coinbaseInput = coinbaseTx.inputs[0];

      if (!isCoinbaseInput(coinbaseInput.txid, coinbaseInput.vout)) {
        yield {
          ok: false,
          error: {
            code: 'INVALID_COINBASE',
            message: 'First transaction is not a valid coinbase',
          },
        };
        b++;
        continue;
      }

      const bip34Height = decodeBip34Height(coinbaseInput.script_sig);
      let coinbaseTotalOutput = 0;
      for (const out of coinbaseTx.outputs) {
        coinbaseTotalOutput += Number(out.value);
      }

      const coinbaseInfo: CoinbaseInfo = {
        bip34_height: bip34Height,
        coinbase_script_hex: coinbaseInput.script_sig.toString('hex'),
        total_output_sats: coinbaseTotalOutput,
      };

      // Lightweight block-mode analysis: only compute fields needed for
      // block output (txid, version, fee_sats, weight, script types).
      // Skips address derivation, script disassembly, timelocks, and
      // warnings to minimize CLI processing time.
      const txLightData: Array<{
        txid: string;
        version: number;
        fee_sats: number;
        weight: number;
        vbytes: number;
        outputScriptTypes: string[];
      }> = [];
      let undoTxIdx = 0;

      for (let t = 0; t < block.transactions.length; t++) {
        const tx = block.transactions[t];
        const isCoinbaseTx = t === 0;

        let prevouts: Prevout[] = [];

        if (!isCoinbaseTx && undo) {
          const txUndo = undo.txUndos[undoTxIdx];
          undoTxIdx++;

          if (!txUndo) {
            throw new Error(
              `Missing undo data for transaction ${t} in block ${b}`,
            );
          }

          prevouts = tx.inputs.map((inp, inpIdx) => {
            const undoPrevout = txUndo[inpIdx];
            if (!undoPrevout) {
              throw new Error(
                `Missing undo prevout for input ${inpIdx} of tx ${t}`,
              );
            }
            return {
              txid: inp.txid,
              vout: inp.vout,
              value_sats: undoPrevout.value_sats,
              script_pubkey_hex: undoPrevout.script_pubkey.toString('hex'),
            };
          });
        }

        let txid: string;
        if (tx.txidHash) {
          const reversed = Buffer.alloc(tx.txidHash.length);
          for (let i = 0; i < tx.txidHash.length; i++) {
            reversed[i] = tx.txidHash[tx.txidHash.length - 1 - i];
          }
          txid = reversed.toString('hex');
        } else {
          txid = computeTxid(tx.rawNoWitness);
        }

        const prevoutMap = matchPrevouts(tx, prevouts, isCoinbaseTx);
        const fees = calculateFees(tx, prevoutMap);
        const weightInfo = calculateWeight(tx);
        const outputScriptTypes = tx.outputs.map(out =>
          classifyOutput(out.script_pubkey),
        );

        txLightData.push({
          txid,
          version: tx.version,
          fee_sats: fees.fee_sats,
          weight: weightInfo.weight,
          vbytes: weightInfo.vbytes,
          outputScriptTypes,
        });
      }

      let totalFees = 0;
      let totalWeight = 0;
      let totalNonCoinbaseVbytes = 0;
      const scriptTypeSummary: Record<string, number> = {};

      for (let t = 0; t < txLightData.length; t++) {
        const txLight = txLightData[t];
        totalWeight += txLight.weight;

        if (t > 0) {
          totalFees += txLight.fee_sats;
          totalNonCoinbaseVbytes += txLight.vbytes;
        }

        for (const st of txLight.outputScriptTypes) {
          scriptTypeSummary[st] = (scriptTypeSummary[st] || 0) + 1;
        }
      }

      const avgFeeRate =
        totalNonCoinbaseVbytes > 0
          ? Math.round((totalFees / totalNonCoinbaseVbytes) * 100) / 100
          : 0;

      const blockStats: BlockStats = {
        total_fees_sats: totalFees,
        total_weight: totalWeight,
        avg_fee_rate_sat_vb: avgFeeRate,
        script_type_summary: scriptTypeSummary,
      };

      const blockHeader: BlockHeader = {
        version: block.header.version,
        prev_block_hash: block.header.prevBlockHash,
        merkle_root: block.header.merkleRoot,
        merkle_root_valid: merkleValid,
        timestamp: block.header.timestamp,
        bits: block.header.bits,
        nonce: block.header.nonce,
        block_hash: blockHash,
      };

      yield {
        ok: true,
        mode: 'block',
        block_header: blockHeader,
        tx_count: block.transactions.length,
        coinbase: coinbaseInfo,
        transactions: txLightData.map(txL => ({
          txid: txL.txid,
          version: txL.version,
          fee_sats: txL.fee_sats,
        })) as unknown as TransactionReport[],
        block_stats: blockStats,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      yield {
        ok: false,
        error: {
          code: 'BLOCK_PARSE_ERROR',
          message,
        },
      };
    }

    b++;
  }
}

// Non-streaming wrapper for web API compatibility
export function analyzeBlock(
  blkPath: string,
  revPath: string,
  xorPath: string,
): (BlockReport | ErrorReport)[] {
  try {
    return [...analyzeBlockStreaming(blkPath, revPath, xorPath)];
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return [
      {
        ok: false,
        error: {
          code: 'BLOCK_FILE_ERROR',
          message,
        },
      },
    ];
  }
}

// ---- Two-phase block analysis for web UI ----

export interface BlockSummary {
  index: number;
  block_hash: string;
  height: number;
  tx_count: number;
  timestamp: number;
}

// Lightweight scan: parse headers only, skip transaction data.
// Uses ~1000x less memory than full block parsing.
export function scanBlockSummaries(
  blkPath: string,
  xorPath: string,
): BlockSummary[] {
  const blkData = readFileSync(blkPath);
  const xorKey = readFileSync(xorPath);

  const summaries: BlockSummary[] = [];
  let idx = 0;

  for (const info of iterateBlockHeaders(blkData, xorKey)) {
    const blockHashRaw = sha256d(info.headerRaw);
    const blockHash = Buffer.from(blockHashRaw).reverse().toString('hex');
    const height = decodeBip34Height(info.coinbaseScriptSig);

    summaries.push({
      index: idx,
      block_hash: blockHash,
      height,
      tx_count: info.txCount,
      timestamp: info.timestamp,
    });
    idx++;
  }

  // Sort by height (matches undo file order)
  summaries.sort((a, b) => a.height - b.height);
  summaries.forEach((s, i) => (s.index = i));

  return summaries;
}

// Full analysis of a single block by sorted index.
// Only parses the target block's transactions, keeping memory usage low.
export function analyzeSingleBlock(
  blkPath: string,
  revPath: string,
  xorPath: string,
  blockIndex: number,
): BlockReport | ErrorReport {
  try {
    const blkData = readFileSync(blkPath);
    const xorKey = readFileSync(xorPath);

    // First pass: scan headers to determine height order and find target block
    const headerInfos: Array<{
      height: number;
      blockDataStart: number;
      blockDataEnd: number;
      headerRaw: Buffer;
      version: number;
      prevBlockHash: string;
      merkleRoot: string;
      timestamp: number;
      bits: string;
      nonce: number;
      txCount: number;
    }> = [];

    for (const info of iterateBlockHeaders(blkData, xorKey)) {
      const height = decodeBip34Height(info.coinbaseScriptSig);
      headerInfos.push({
        height,
        blockDataStart: info.blockDataStart,
        blockDataEnd: info.blockDataEnd,
        headerRaw: info.headerRaw,
        version: info.version,
        prevBlockHash: info.prevBlockHash,
        merkleRoot: info.merkleRoot,
        timestamp: info.timestamp,
        bits: info.bits,
        nonce: info.nonce,
        txCount: info.txCount,
      });
    }

    // Sort by height to match undo file order
    headerInfos.sort((a, b) => a.height - b.height);

    if (blockIndex < 0 || blockIndex >= headerInfos.length) {
      return {
        ok: false,
        error: {
          code: 'BLOCK_NOT_FOUND',
          message: `Block index ${blockIndex} out of range (0-${headerInfos.length - 1})`,
        },
      };
    }

    const target = headerInfos[blockIndex];

    // blkData is already xor-decoded by iterateBlockHeaders (in-place)
    // Parse the target block's transactions from the decoded buffer
    let offset = target.blockDataStart + 80; // skip header
    const { bytesRead: txCountBytes } = readVarInt(blkData, offset);
    offset += txCountBytes;

    const transactions: ParsedTransaction[] = [];
    for (let i = 0; i < target.txCount; i++) {
      const { tx, bytesConsumed } = parseTransactionFromBuffer(blkData, offset);
      transactions.push(tx);
      offset += bytesConsumed;
    }

    const block: ParsedBlock = {
      header: {
        version: target.version,
        prevBlockHash: target.prevBlockHash,
        merkleRoot: target.merkleRoot,
        timestamp: target.timestamp,
        bits: target.bits,
        nonce: target.nonce,
      },
      headerRaw: target.headerRaw,
      transactions,
    };

    // Compute block hash and validate merkle root
    const blockHashRaw = sha256d(block.headerRaw);
    const blockHash = Buffer.from(blockHashRaw).reverse().toString('hex');

    const txids: Buffer[] = block.transactions.map((tx) =>
      tx.txidHash ? Buffer.from(tx.txidHash) : sha256d(tx.rawNoWitness),
    );
    const computedMerkle = computeMerkleRoot(txids);
    const computedMerkleHex = Buffer.from(computedMerkle)
      .reverse()
      .toString('hex');
    const merkleValid = computedMerkleHex === block.header.merkleRoot;

    if (!merkleValid) {
      return {
        ok: false,
        error: {
          code: 'MERKLE_ROOT_MISMATCH',
          message: `Computed merkle root ${computedMerkleHex} does not match header ${block.header.merkleRoot}`,
        },
      };
    }

    // Validate coinbase
    const coinbaseTx = block.transactions[0];
    const coinbaseInput = coinbaseTx.inputs[0];
    if (!isCoinbaseInput(coinbaseInput.txid, coinbaseInput.vout)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_COINBASE',
          message: 'First transaction is not a valid coinbase',
        },
      };
    }

    const bip34Height = decodeBip34Height(coinbaseInput.script_sig);
    let coinbaseTotalOutput = 0;
    for (const out of coinbaseTx.outputs) {
      coinbaseTotalOutput += Number(out.value);
    }

    const coinbaseInfo: CoinbaseInfo = {
      bip34_height: bip34Height,
      coinbase_script_hex: coinbaseInput.script_sig.toString('hex'),
      total_output_sats: coinbaseTotalOutput,
    };

    // Get undo data for this block
    const revData = readFileSync(revPath);
    const undoGen = iterateUndos(revData, xorKey);

    // Skip to the target undo entry (undos are in height order = sorted order)
    let undo = undoGen.next().value;
    for (let i = 1; i <= blockIndex; i++) {
      const result = undoGen.next();
      if (result.done) {
        return {
          ok: false,
          error: {
            code: 'UNDO_NOT_FOUND',
            message: `Missing undo data for block at index ${blockIndex}`,
          },
        };
      }
      undo = result.value;
    }

    // Full transaction analysis with prevout data
    const txReports: TransactionReport[] = [];
    let undoTxIdx = 0;

    for (let t = 0; t < block.transactions.length; t++) {
      const tx = block.transactions[t];
      const isCoinbaseTx = t === 0;

      let prevouts: Prevout[] = [];

      if (!isCoinbaseTx && undo) {
        const txUndo = undo.txUndos[undoTxIdx];
        undoTxIdx++;

        if (txUndo) {
          prevouts = tx.inputs.map((inp, inpIdx) => {
            const undoPrevout = txUndo[inpIdx];
            if (!undoPrevout) {
              throw new Error(
                `Missing undo prevout for input ${inpIdx} of tx ${t}`,
              );
            }
            return {
              txid: inp.txid,
              vout: inp.vout,
              value_sats: undoPrevout.value_sats,
              script_pubkey_hex: undoPrevout.script_pubkey.toString('hex'),
            };
          });
        }
      }

      const result = analyzeParsedTransaction(
        tx,
        prevouts,
        'mainnet',
        isCoinbaseTx,
      );

      if (result.ok) {
        txReports.push(result);
      } else {
        // If individual tx fails, include minimal info
        txReports.push({
          ok: true,
          network: 'mainnet',
          segwit: tx.segwit,
          txid: result.error?.message || 'unknown',
          wtxid: null,
          version: tx.version,
          locktime: tx.locktime,
          size_bytes: 0,
          weight: 0,
          vbytes: 0,
          total_input_sats: 0,
          total_output_sats: 0,
          fee_sats: 0,
          fee_rate_sat_vb: 0,
          rbf_signaling: false,
          locktime_type: 'none',
          locktime_value: 0,
          segwit_savings: null,
          vin: [],
          vout: [],
          warnings: [],
        } as TransactionReport);
      }
    }

    // Compute block stats
    let totalFees = 0;
    let totalWeight = 0;
    let totalNonCoinbaseVbytes = 0;
    const scriptTypeSummary: Record<string, number> = {};

    for (let t = 0; t < txReports.length; t++) {
      const txR = txReports[t];
      totalWeight += txR.weight;

      if (t > 0) {
        totalFees += txR.fee_sats;
        totalNonCoinbaseVbytes += txR.vbytes;
      }

      for (const vout of txR.vout) {
        scriptTypeSummary[vout.script_type] =
          (scriptTypeSummary[vout.script_type] || 0) + 1;
      }
    }

    const avgFeeRate =
      totalNonCoinbaseVbytes > 0
        ? Math.round((totalFees / totalNonCoinbaseVbytes) * 100) / 100
        : 0;

    const blockHeader: BlockHeader = {
      version: block.header.version,
      prev_block_hash: block.header.prevBlockHash,
      merkle_root: block.header.merkleRoot,
      merkle_root_valid: merkleValid,
      timestamp: block.header.timestamp,
      bits: block.header.bits,
      nonce: block.header.nonce,
      block_hash: blockHash,
    };

    return {
      ok: true,
      mode: 'block',
      block_header: blockHeader,
      tx_count: block.transactions.length,
      coinbase: coinbaseInfo,
      transactions: txReports,
      block_stats: {
        total_fees_sats: totalFees,
        total_weight: totalWeight,
        avg_fee_rate_sat_vb: avgFeeRate,
        script_type_summary: scriptTypeSummary,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: {
        code: 'BLOCK_ANALYSIS_ERROR',
        message,
      },
    };
  }
}
