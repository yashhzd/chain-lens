import { ParsedTransaction, RelativeTimelock } from '../types';

export function analyzeTimelocks(parsedTx: ParsedTransaction): {
  rbf_signaling: boolean;
  locktime_type: string;
  locktime_value: number;
  per_input_timelocks: RelativeTimelock[];
} {
  // RBF: any input with sequence < 0xFFFFFFFE
  const rbf_signaling = parsedTx.inputs.some((inp) => inp.sequence < 0xfffffffe);

  // Locktime analysis
  let locktime_type: string;
  if (parsedTx.locktime === 0) {
    locktime_type = 'none';
  } else if (parsedTx.locktime < 500000000) {
    locktime_type = 'block_height';
  } else {
    locktime_type = 'unix_timestamp';
  }

  // Per-input BIP68 relative timelocks
  const per_input_timelocks: RelativeTimelock[] = parsedTx.inputs.map((inp) => {
    // BIP68 only applies when version >= 2
    if (parsedTx.version < 2) {
      return { enabled: false };
    }

    const seq = inp.sequence;

    // Bit 31 set: disable BIP68
    if (seq & 0x80000000) {
      return { enabled: false };
    }

    // Bit 22 set: time-based
    if (seq & 0x00400000) {
      const value = (seq & 0x0000ffff) * 512;
      return { enabled: true, type: 'time' as const, value };
    }

    // Block-based
    const value = seq & 0x0000ffff;
    return { enabled: true, type: 'blocks' as const, value };
  });

  return {
    rbf_signaling,
    locktime_type,
    locktime_value: parsedTx.locktime,
    per_input_timelocks,
  };
}
