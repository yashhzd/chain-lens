import { ParsedTransaction, SegwitSavings } from '../types';

export function calculateWeight(parsedTx: ParsedTransaction): {
  size_bytes: number;
  weight: number;
  vbytes: number;
  segwit_savings: SegwitSavings | null;
} {
  // Use pre-computed sizes if available (block mode), else fall back to raw buffer lengths
  const totalSize = parsedTx.totalSize ?? parsedTx.raw.length;
  const baseSize = parsedTx.baseSize ?? parsedTx.rawNoWitness.length;

  if (parsedTx.segwit) {
    // BIP141: weight = base_size * 3 + total_size
    const weight = baseSize * 3 + totalSize;
    const vbytes = Math.ceil(weight / 4);

    const witnessBytes = totalSize - baseSize;
    const nonWitnessBytes = baseSize;
    const weightIfLegacy = totalSize * 4;
    const savingsPct =
      Math.round(((weightIfLegacy - weight) / weightIfLegacy) * 100 * 100) / 100;

    return {
      size_bytes: totalSize,
      weight,
      vbytes,
      segwit_savings: {
        witness_bytes: witnessBytes,
        non_witness_bytes: nonWitnessBytes,
        total_bytes: totalSize,
        weight_actual: weight,
        weight_if_legacy: weightIfLegacy,
        savings_pct: savingsPct,
      },
    };
  }

  // Non-segwit
  const weight = totalSize * 4;
  return {
    size_bytes: totalSize,
    weight,
    vbytes: totalSize,
    segwit_savings: null,
  };
}
