import React from 'react';
import { TransactionReport } from '../../types';
import { Tooltip } from '../common/Tooltip';

interface TimelockInfoProps {
  tx: TransactionReport;
}

export function TimelockInfo({ tx }: TimelockInfoProps) {
  return (
    <div className="space-y-4">
      {/* RBF Status */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
        <div className="flex items-center gap-2">
          <Tooltip term="RBF">
            <span className="text-sm text-[#a3a3a3]">RBF Status</span>
          </Tooltip>
        </div>
        {tx.rbf_signaling ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[rgba(234,179,8,0.15)] text-[#eab308] border border-[rgba(234,179,8,0.3)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#eab308] animate-pulse" />
            Replaceable
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[rgba(34,197,94,0.15)] text-[#22c55e] border border-[rgba(34,197,94,0.3)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            Final
          </span>
        )}
      </div>

      {/* Locktime */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
        <Tooltip term="Locktime">
          <span className="text-sm text-[#a3a3a3]">Locktime</span>
        </Tooltip>
        <div className="text-right">
          <span className="text-sm font-mono text-[#e5e5e5]">{tx.locktime_value}</span>
          <span className="text-xs text-[#525252] ml-2">
            ({tx.locktime_type === 'none' ? 'disabled' : tx.locktime_type})
          </span>
        </div>
      </div>

      {/* Per-input relative timelocks */}
      {tx.vin.some(v => v.relative_timelock.enabled) && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#737373] uppercase tracking-wider">Relative Timelocks</p>
          {tx.vin.map((v, i) => (
            v.relative_timelock.enabled && (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
                <span className="text-xs text-[#737373]">Input #{i}</span>
                <div className="text-right">
                  <span className="text-xs font-mono text-[#e5e5e5]">{v.relative_timelock.value}</span>
                  <span className="text-xs text-[#525252] ml-1">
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
