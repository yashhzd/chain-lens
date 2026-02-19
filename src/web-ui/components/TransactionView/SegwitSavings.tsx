import React from 'react';
import { motion } from 'framer-motion';
import { SegwitSavings as SegwitSavingsType } from '../../types';
import { formatWeight, pctString } from '../../utils';
import { Tooltip } from '../common/Tooltip';

interface SegwitSavingsProps {
  savings: SegwitSavingsType;
}

export function SegwitSavings({ savings }: SegwitSavingsProps) {
  const maxWeight = savings.weight_if_legacy;
  const actualPct = maxWeight > 0 ? (savings.weight_actual / maxWeight) * 100 : 100;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Tooltip term="SegWit">
          <span className="text-sm font-semibold text-[#e5e5e5]">SegWit Savings</span>
        </Tooltip>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-[rgba(34,197,94,0.15)] text-[#22c55e] border border-[rgba(34,197,94,0.3)]">
          -{pctString(savings.savings_pct)}
        </span>
      </div>

      <div className="space-y-3">
        {/* Actual weight bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#a3a3a3]">Actual <Tooltip term="Weight">Weight</Tooltip></span>
            <span className="font-mono text-[#22c55e] font-medium">{formatWeight(savings.weight_actual)}</span>
          </div>
          <div className="h-6 rounded-md overflow-hidden bg-[#1a1a1a]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${actualPct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-[#22c55e] to-[#16a34a] rounded-md flex items-center justify-end pr-2"
            >
              {actualPct > 20 && (
                <span className="text-[10px] font-medium text-white">{pctString(actualPct)}</span>
              )}
            </motion.div>
          </div>
        </div>

        {/* Legacy weight bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#a3a3a3]">Legacy Weight (if no SegWit)</span>
            <span className="font-mono text-[#737373] font-medium">{formatWeight(savings.weight_if_legacy)}</span>
          </div>
          <div className="h-6 rounded-md overflow-hidden bg-[#1a1a1a]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
              className="h-full bg-gradient-to-r from-[#525252] to-[#404040] rounded-md flex items-center justify-end pr-2"
            >
              <span className="text-[10px] font-medium text-[#a3a3a3]">100%</span>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Breakdown details */}
      <div className="grid grid-cols-3 gap-3 pt-2">
        <div className="text-center p-2 rounded-lg bg-[#0a0a0a]">
          <p className="text-[10px] text-[#525252] uppercase tracking-wider">Witness</p>
          <p className="text-sm font-mono font-medium text-[#e5e5e5] mt-1">{savings.witness_bytes} B</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-[#0a0a0a]">
          <p className="text-[10px] text-[#525252] uppercase tracking-wider">Non-Witness</p>
          <p className="text-sm font-mono font-medium text-[#e5e5e5] mt-1">{savings.non_witness_bytes} B</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-[#0a0a0a]">
          <p className="text-[10px] text-[#525252] uppercase tracking-wider">Total</p>
          <p className="text-sm font-mono font-medium text-[#e5e5e5] mt-1">{savings.total_bytes} B</p>
        </div>
      </div>
    </div>
  );
}
