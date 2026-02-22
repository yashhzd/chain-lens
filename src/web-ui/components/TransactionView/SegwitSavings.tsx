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
      <div className="flex items-center gap-3 mb-2">
        <Tooltip term="SegWit">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">SegWit Savings</span>
        </Tooltip>
        <span className="inline-flex items-center px-2 py-0.5 rounded-xl text-[11px] font-mono font-bold bg-[var(--green-dim)] text-[var(--green)] border border-[rgba(52,211,153,0.2)]">
          -{pctString(savings.savings_pct)}
        </span>
      </div>

      <div className="space-y-3">
        {/* Actual weight */}
        <div>
          <div className="flex items-center justify-between text-[12px] mb-1.5">
            <span className="text-[var(--text-secondary)]">Actual <Tooltip term="Weight">Weight</Tooltip></span>
            <span className="font-mono text-[var(--green)] font-medium">{formatWeight(savings.weight_actual)}</span>
          </div>
          <div className="h-6 rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-dim)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${actualPct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-[#34d399] to-[#059669] rounded-xl flex items-center justify-end pr-2 shadow-[0_0_8px_rgba(52,211,153,0.2)]"
            >
              {actualPct > 20 && (
                <span className="text-[10px] font-mono font-medium text-white">{pctString(actualPct)}</span>
              )}
            </motion.div>
          </div>
        </div>

        {/* Legacy weight */}
        <div>
          <div className="flex items-center justify-between text-[12px] mb-1.5">
            <span className="text-[var(--text-secondary)]">Legacy Weight (if no SegWit)</span>
            <span className="font-mono text-[var(--text-muted)] font-medium">{formatWeight(savings.weight_if_legacy)}</span>
          </div>
          <div className="h-6 rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-dim)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
              className="h-full bg-gradient-to-r from-[#58586d] to-[#404050] rounded-xl flex items-center justify-end pr-2"
            >
              <span className="text-[10px] font-mono font-medium text-[var(--text-secondary)]">100%</span>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Breakdown */}
      <div className="grid grid-cols-3 gap-3 pt-2">
        {[
          { label: 'Witness', value: `${savings.witness_bytes} B` },
          { label: 'Non-Witness', value: `${savings.non_witness_bytes} B` },
          { label: 'Total', value: `${savings.total_bytes} B` },
        ].map(({ label, value }) => (
          <div key={label} className="text-center p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-dim)]">
            <p className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">{label}</p>
            <p className="text-sm font-mono font-medium text-[var(--text-primary)] mt-1">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
