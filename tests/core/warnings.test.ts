import { describe, it, expect } from 'vitest';
import { generateWarnings } from '../../src/core/analysis/warnings';
import { TransactionReport, VoutReport } from '../../src/core/types';

function makeVout(scriptType: string, valueSats: number): VoutReport {
  return {
    n: 0,
    value_sats: valueSats,
    script_pubkey_hex: '',
    script_asm: '',
    script_type: scriptType,
    address: null,
  };
}

describe('generateWarnings', () => {
  it('should emit HIGH_FEE when fee_sats > 1,000,000', () => {
    const warnings = generateWarnings({
      fee_sats: 1_500_000,
      fee_rate_sat_vb: 10,
      rbf_signaling: false,
      vout: [],
    });
    expect(warnings.some((w) => w.code === 'HIGH_FEE')).toBe(true);
  });

  it('should emit HIGH_FEE when fee_rate_sat_vb > 200', () => {
    const warnings = generateWarnings({
      fee_sats: 100,
      fee_rate_sat_vb: 250,
      rbf_signaling: false,
      vout: [],
    });
    expect(warnings.some((w) => w.code === 'HIGH_FEE')).toBe(true);
  });

  it('should not emit HIGH_FEE for normal fees', () => {
    const warnings = generateWarnings({
      fee_sats: 5000,
      fee_rate_sat_vb: 20,
      rbf_signaling: false,
      vout: [],
    });
    expect(warnings.some((w) => w.code === 'HIGH_FEE')).toBe(false);
  });

  it('should emit DUST_OUTPUT for non-OP_RETURN outputs < 546 sats', () => {
    const warnings = generateWarnings({
      fee_sats: 1000,
      fee_rate_sat_vb: 10,
      rbf_signaling: false,
      vout: [makeVout('p2wpkh', 100)],
    });
    expect(warnings.some((w) => w.code === 'DUST_OUTPUT')).toBe(true);
  });

  it('should not emit DUST_OUTPUT for OP_RETURN with 0 sats', () => {
    const warnings = generateWarnings({
      fee_sats: 1000,
      fee_rate_sat_vb: 10,
      rbf_signaling: false,
      vout: [makeVout('op_return', 0)],
    });
    expect(warnings.some((w) => w.code === 'DUST_OUTPUT')).toBe(false);
  });

  it('should emit UNKNOWN_OUTPUT_SCRIPT for unknown script types', () => {
    const warnings = generateWarnings({
      fee_sats: 1000,
      fee_rate_sat_vb: 10,
      rbf_signaling: false,
      vout: [makeVout('unknown', 10000)],
    });
    expect(warnings.some((w) => w.code === 'UNKNOWN_OUTPUT_SCRIPT')).toBe(true);
  });

  it('should emit RBF_SIGNALING when rbf_signaling is true', () => {
    const warnings = generateWarnings({
      fee_sats: 1000,
      fee_rate_sat_vb: 10,
      rbf_signaling: true,
      vout: [],
    });
    expect(warnings.some((w) => w.code === 'RBF_SIGNALING')).toBe(true);
  });

  it('should not emit RBF_SIGNALING when rbf_signaling is false', () => {
    const warnings = generateWarnings({
      fee_sats: 1000,
      fee_rate_sat_vb: 10,
      rbf_signaling: false,
      vout: [],
    });
    expect(warnings.some((w) => w.code === 'RBF_SIGNALING')).toBe(false);
  });
});
