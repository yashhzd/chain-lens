import React from 'react';
import { motion } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats, pctString } from '../../utils';
import { Tooltip } from '../common/Tooltip';

interface FeeBreakdownProps {
  tx: TransactionReport;
  btcPrice?: number | null;
}

export function FeeBreakdown({ tx, btcPrice }: FeeBreakdownProps) {
  const totalInput = tx.total_input_sats;
  const totalOutput = tx.total_output_sats;
  const fee = tx.fee_sats;

  const outputPct = totalInput > 0 ? (totalOutput / totalInput) * 100 : 0;
  const feePct = totalInput > 0 ? (fee / totalInput) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
        <span>Total Input: <span className="text-[var(--text-primary)] font-medium font-mono">{formatSats(totalInput, btcPrice)}</span></span>
        <span><Tooltip term="Fee">Fee</Tooltip> Rate: <span className="text-[var(--btc)] font-medium font-mono">{tx.fee_rate_sat_vb} sat/vB</span></span>
      </div>

      {/* Stacked bar */}
      <div className="relative h-10 rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-dim)]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${outputPct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#34d399] to-[#059669] flex items-center justify-center"
        >
          {outputPct > 15 && (
            <span className="text-[10px] font-medium text-white px-2 truncate font-mono">
              Output {pctString(outputPct)}
            </span>
          )}
        </motion.div>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${feePct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
          className="absolute inset-y-0 bg-gradient-to-r from-[#F7931A] to-[#e07c0e] flex items-center justify-center"
          style={{ left: `${outputPct}%` }}
        >
          {feePct > 8 && (
            <span className="text-[10px] font-medium text-white px-2 truncate font-mono">
              Fee {pctString(feePct)}
            </span>
          )}
        </motion.div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-[12px]">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-[#34d399] to-[#059669]" />
          <span className="text-[var(--text-secondary)]">Outputs</span>
          <span className="font-medium font-mono text-[var(--text-primary)]">{formatSats(totalOutput, btcPrice)}</span>
          <span className="text-[var(--text-ghost)]">({pctString(outputPct)})</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-[#F7931A] to-[#e07c0e]" />
          <span className="text-[var(--text-secondary)]">Fee</span>
          <span className="font-medium font-mono text-[var(--btc)]">{formatSats(fee, btcPrice)}</span>
          <span className="text-[var(--text-ghost)]">({pctString(feePct)})</span>
        </div>
      </div>
    </div>
  );
}
