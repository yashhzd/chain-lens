import React from 'react';
import { motion } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats, pctString } from '../../utils';
import { Tooltip } from '../common/Tooltip';

interface FeeBreakdownProps {
  tx: TransactionReport;
}

export function FeeBreakdown({ tx }: FeeBreakdownProps) {
  const totalInput = tx.total_input_sats;
  const totalOutput = tx.total_output_sats;
  const fee = tx.fee_sats;

  const outputPct = totalInput > 0 ? (totalOutput / totalInput) * 100 : 0;
  const feePct = totalInput > 0 ? (fee / totalInput) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#737373] mb-1">
        <span>Total Input: <span className="text-[#e5e5e5] font-medium">{formatSats(totalInput)}</span></span>
        <span><Tooltip term="Fee">Fee</Tooltip> Rate: <span className="text-[#F7931A] font-medium">{tx.fee_rate_sat_vb} sat/vB</span></span>
      </div>

      {/* Stacked bar */}
      <div className="relative h-10 rounded-lg overflow-hidden bg-[#1a1a1a]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${outputPct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#22c55e] to-[#16a34a] flex items-center justify-center"
        >
          {outputPct > 15 && (
            <span className="text-[10px] font-medium text-white px-2 truncate">
              Output {pctString(outputPct)}
            </span>
          )}
        </motion.div>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${feePct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
          className="absolute inset-y-0 bg-gradient-to-r from-[#F7931A] to-[#e6830f] flex items-center justify-center"
          style={{ left: `${outputPct}%` }}
        >
          {feePct > 8 && (
            <span className="text-[10px] font-medium text-white px-2 truncate">
              Fee {pctString(feePct)}
            </span>
          )}
        </motion.div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-[#22c55e] to-[#16a34a]" />
          <span className="text-[#a3a3a3]">Outputs</span>
          <span className="font-medium text-[#e5e5e5]">{formatSats(totalOutput)}</span>
          <span className="text-[#525252]">({pctString(outputPct)})</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-[#F7931A] to-[#e6830f]" />
          <span className="text-[#a3a3a3]">Fee</span>
          <span className="font-medium text-[#F7931A]">{formatSats(fee)}</span>
          <span className="text-[#525252]">({pctString(feePct)})</span>
        </div>
      </div>
    </div>
  );
}
