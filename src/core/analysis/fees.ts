import { ParsedTransaction, Prevout } from '../types';

export function matchPrevouts(
  parsedTx: ParsedTransaction,
  prevouts: Prevout[]
): Map<string, Prevout> {
  const map = new Map<string, Prevout>();
  for (const p of prevouts) {
    const key = `${p.txid}:${p.vout}`;
    map.set(key, p);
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
