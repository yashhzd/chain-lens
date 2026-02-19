import { TransactionReport, Warning } from '../types';

export function generateWarnings(report: Partial<TransactionReport>): Warning[] {
  const warnings: Warning[] = [];

  // HIGH_FEE
  if (
    (report.fee_sats !== undefined && report.fee_sats > 1000000) ||
    (report.fee_rate_sat_vb !== undefined && report.fee_rate_sat_vb > 200)
  ) {
    warnings.push({ code: 'HIGH_FEE' });
  }

  // DUST_OUTPUT
  if (report.vout) {
    for (const vout of report.vout) {
      if (vout.script_type !== 'op_return' && vout.value_sats < 546) {
        warnings.push({ code: 'DUST_OUTPUT' });
        break;
      }
    }
  }

  // UNKNOWN_OUTPUT_SCRIPT
  if (report.vout) {
    for (const vout of report.vout) {
      if (vout.script_type === 'unknown') {
        warnings.push({ code: 'UNKNOWN_OUTPUT_SCRIPT' });
        break;
      }
    }
  }

  // RBF_SIGNALING
  if (report.rbf_signaling) {
    warnings.push({ code: 'RBF_SIGNALING' });
  }

  return warnings;
}
