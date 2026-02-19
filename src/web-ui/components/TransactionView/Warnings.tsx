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
      <div className="flex items-center gap-3 p-4 rounded-xl bg-[rgba(34,197,94,0.05)] border border-[rgba(34,197,94,0.15)]">
        <span className="text-lg">{'\u2713'}</span>
        <div>
          <p className="text-sm font-medium text-[#22c55e]">No Warnings</p>
          <p className="text-xs text-[#737373] mt-0.5">This transaction has no detected issues.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {warnings.map((w, i) => {
        const meta = warningMeta(w.code);
        return (
          <motion.div
            key={w.code}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-start gap-3 p-4 rounded-xl border"
            style={{ backgroundColor: meta.bgColor, borderColor: `${meta.color}22` }}
          >
            <span
              className="flex items-center justify-center w-8 h-8 rounded-lg text-sm shrink-0 mt-0.5"
              style={{ backgroundColor: `${meta.color}20`, color: meta.color }}
            >
              {meta.icon}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold" style={{ color: meta.color }}>
                {meta.label}
              </p>
              <p className="text-xs text-[#a3a3a3] mt-1 leading-relaxed">
                {meta.description}
              </p>
              <span className="inline-block mt-2 text-[10px] font-mono px-2 py-0.5 rounded bg-[#1a1a1a] text-[#525252]">
                {w.code}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
