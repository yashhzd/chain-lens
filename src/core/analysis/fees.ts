import { ParsedTransaction, Prevout } from '../types';

export function matchPrevouts(
  parsedTx: ParsedTransaction,
  prevouts: Prevout[],
  skipValidation = false,
): Map<string, Prevout> {
  const map = new Map<string, Prevout>();

  // Check for duplicate prevouts
  for (const p of prevouts) {
    const key = `${p.txid}:${p.vout}`;
    if (map.has(key)) {
      throw new Error(`Duplicate prevout: ${key}`);
    }
    map.set(key, p);
  }

  // Skip further validation for coinbase transactions (no prevouts expected)
  if (skipValidation) {
    return map;
  }

  // Verify every input has a matching prevout
  for (const inp of parsedTx.inputs) {
    const key = `${inp.txid}:${inp.vout}`;
    if (!map.has(key)) {
      throw new Error(`Missing prevout for input ${key}`);
    }
  }

  // Verify every prevout matches an input (no extraneous prevouts)
  const inputKeys = new Set(
    parsedTx.inputs.map((inp) => `${inp.txid}:${inp.vout}`)
  );
  for (const key of map.keys()) {
    if (!inputKeys.has(key)) {
      throw new Error(`Prevout ${key} does not correspond to any input`);
    }
  }

  return map;
}

export function calculateFees(
  parsedTx: ParsedTransaction,
  prevoutMap: Map<string, Prevout>
): { total_input_sats: number; total_output_sats: number; fee_sats: number } {
  let totalInput = 0;
  for (const inp of parsedTx.inputs) {
    const key = `${inp.txid}:${inp.vout}`;
    const prevout = prevoutMap.get(key);
    if (prevout) {
      totalInput += prevout.value_sats;
    }
  }

  let totalOutput = 0;
  for (const out of parsedTx.outputs) {
    totalOutput += Number(out.value);
  }

  return {
    total_input_sats: totalInput,
    total_output_sats: totalOutput,
    fee_sats: totalInput - totalOutput,
  };
}
