import React from 'react';
import { motion } from 'framer-motion';
import { Warning } from '../../types';
import { warningMeta } from '../../utils';

interface WarningsProps {
  warnings: Warning[];
}

export function Warnings({ warnings }: WarningsProps) {
  if (warnings.length === 0) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-lg bg-[var(--green-dim)] border border-[rgba(52,211,153,0.15)]">
        <div className="w-8 h-8 rounded flex items-center justify-center bg-[rgba(52,211,153,0.15)]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <div>
          <p className="text-sm font-medium text-[var(--green)]">No Warnings</p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">This transaction has no detected issues.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {warnings.map((w, i) => {
        const meta = warningMeta(w.code);
        return (
          <motion.div
            key={w.code}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            className="flex items-start gap-3 p-4 rounded-lg border border-l-2"
            style={{
              backgroundColor: meta.bgColor,
              borderColor: `${meta.color}18`,
              borderLeftColor: meta.color,
            }}
          >
            <span
              className="flex items-center justify-center w-7 h-7 rounded text-sm shrink-0"
              style={{ backgroundColor: `${meta.color}15`, color: meta.color }}
            >
              {meta.icon}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold" style={{ color: meta.color }}>
                {meta.label}
              </p>
              <p className="text-[12px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                {meta.description}
              </p>
              <span className="inline-block mt-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-ghost)] border border-[var(--border-dim)]">
                {w.code}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
