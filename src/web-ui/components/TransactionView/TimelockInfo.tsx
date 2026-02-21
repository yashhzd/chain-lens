import React from 'react';
import { TransactionReport } from '../../types';
import { Tooltip } from '../common/Tooltip';

interface TimelockInfoProps {
  tx: TransactionReport;
}

export function TimelockInfo({ tx }: TimelockInfoProps) {
  return (
    <div className="space-y-3">
      {/* RBF Status */}
      <div className="flex items-center justify-between p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">
        <Tooltip term="RBF">
          <span className="text-[13px] text-[var(--text-secondary)]">RBF Status</span>
        </Tooltip>
        {tx.rbf_signaling ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono font-medium bg-[var(--yellow-dim)] text-[var(--yellow)] border border-[rgba(251,191,36,0.2)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--yellow)] animate-pulse" />
            Replaceable
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono font-medium bg-[var(--green-dim)] text-[var(--green)] border border-[rgba(52,211,153,0.2)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
            Final
          </span>
        )}
      </div>

      {/* Locktime */}
      <div className="flex items-center justify-between p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">
        <Tooltip term="Locktime">
          <span className="text-[13px] text-[var(--text-secondary)]">Locktime</span>
        </Tooltip>
        <div className="text-right">
          <span className="text-sm font-mono text-[var(--text-primary)]">{tx.locktime_value}</span>
          <span className="text-[11px] text-[var(--text-ghost)] ml-2 font-mono">
            ({tx.locktime_type === 'none' ? 'disabled' : tx.locktime_type})
          </span>
        </div>
      </div>

      {/* Relative timelocks */}
      {tx.vin.some(v => v.relative_timelock.enabled) && (
        <div className="space-y-2">
          <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-wider">Relative Timelocks</p>
          {tx.vin.map((v, i) => (
            v.relative_timelock.enabled && (
              <div key={i} className="flex items-center justify-between p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">
                <span className="text-[12px] font-mono text-[var(--text-muted)]">Input #{i}</span>
                <div className="text-right">
                  <span className="text-[12px] font-mono text-[var(--text-primary)]">{v.relative_timelock.value}</span>
                  <span className="text-[11px] font-mono text-[var(--text-ghost)] ml-1">
                    {v.relative_timelock.type === 'blocks' ? 'blocks' : 'seconds'}
                  </span>
                </div>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
}
