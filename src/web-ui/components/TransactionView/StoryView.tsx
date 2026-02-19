import React from 'react';
import { motion } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats, shortenAddress, scriptTypeLabel } from '../../utils';
import { ScriptBadge } from './ScriptBadge';
import { FeeBreakdown } from './FeeBreakdown';
import { Warnings } from './Warnings';
import { Tooltip } from '../common/Tooltip';

interface StoryViewProps {
  tx: TransactionReport;
}

function StoryCard({ title, icon, children, delay = 0 }: {
  title: string;
  icon: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-xl border border-[#1a1a1a] bg-[#141414] overflow-hidden"
    >
      <div className="px-5 py-3 border-b border-[#1a1a1a] bg-[#111111]">
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <h3 className="text-sm font-semibold text-[#e5e5e5]">{title}</h3>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

function describeTx(tx: TransactionReport): string {
  const inputCount = tx.vin.length;
  const outputCount = tx.vout.length;
  const nonOpReturnOutputs = tx.vout.filter(v => v.script_type !== 'op_return');
  const hasOpReturn = tx.vout.some(v => v.script_type === 'op_return');

  let desc = `This ${tx.segwit ? 'SegWit' : 'legacy'} transaction `;
  desc += `spends ${inputCount} ${inputCount === 1 ? 'input' : 'inputs'} `;
  desc += `to create ${nonOpReturnOutputs.length} ${nonOpReturnOutputs.length === 1 ? 'output' : 'outputs'}`;

  if (hasOpReturn) {
    desc += ` and includes an OP_RETURN data output`;
  }

  desc += `. Total value moved: ${formatSats(tx.total_output_sats)}.`;
  return desc;
}

export function StoryView({ tx }: StoryViewProps) {
  return (
    <div className="space-y-4">
      {/* What happened? */}
      <StoryCard title="What happened?" icon={'\uD83D\uDCD6'} delay={0}>
        <p className="text-sm text-[#a3a3a3] leading-relaxed">{describeTx(tx)}</p>
        <div className="flex flex-wrap gap-4 mt-4">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0a0a0a]">
            <span className="text-[10px] text-[#525252] uppercase tracking-wider">Network</span>
            <span className="text-xs font-medium text-[#e5e5e5]">{tx.network}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0a0a0a]">
            <span className="text-[10px] text-[#525252] uppercase tracking-wider">Version</span>
            <span className="text-xs font-mono text-[#e5e5e5]">{tx.version}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0a0a0a]">
            <span className="text-[10px] text-[#525252] uppercase tracking-wider">Size</span>
            <span className="text-xs font-mono text-[#e5e5e5]">{tx.size_bytes} bytes</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0a0a0a]">
            <Tooltip term="vbytes">
              <span className="text-[10px] text-[#525252] uppercase tracking-wider">vBytes</span>
            </Tooltip>
            <span className="text-xs font-mono text-[#e5e5e5]">{tx.vbytes}</span>
          </div>
        </div>
      </StoryCard>

      {/* Who sent? */}
      <StoryCard title="Who sent?" icon={'\uD83D\uDCE4'} delay={0.1}>
        <div className="space-y-3">
          {tx.vin.map((v, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a] hover:border-[#262626] transition-colors">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] text-[#525252]">#{i}</span>
                  <ScriptBadge type={v.script_type} />
                </div>
                <p className="text-xs font-mono text-[#a3a3a3] truncate" title={v.address || undefined}>
                  {v.address ? shortenAddress(v.address, 14) : 'N/A'}
                </p>
              </div>
              <div className="text-right shrink-0 ml-4">
                <p className="text-sm font-mono font-semibold text-[#e5e5e5]">
                  {formatSats(v.prevout.value_sats)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </StoryCard>

      {/* Who received? */}
      <StoryCard title="Who received?" icon={'\uD83D\uDCE5'} delay={0.2}>
        <div className="space-y-3">
          {tx.vout.map((v) => (
            <div key={v.n} className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a] hover:border-[#262626] transition-colors">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] text-[#525252]">#{v.n}</span>
                  <ScriptBadge type={v.script_type} />
                  {v.op_return_protocol && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1a1a1a] text-[#737373]">
                      {v.op_return_protocol}
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-[#a3a3a3] truncate" title={v.address || undefined}>
                  {v.address ? shortenAddress(v.address, 14) : v.script_type === 'op_return' ? 'Data Output (unspendable)' : 'N/A'}
                </p>
              </div>
              <div className="text-right shrink-0 ml-4">
                <p className="text-sm font-mono font-semibold text-[#22c55e]">
                  {formatSats(v.value_sats)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </StoryCard>

      {/* What did it cost? */}
      <StoryCard title="What did it cost?" icon={'\u26A1'} delay={0.3}>
        <FeeBreakdown tx={tx} />
      </StoryCard>

      {/* Anything risky? */}
      <StoryCard title="Is anything risky?" icon={'\uD83D\uDEE1'} delay={0.4}>
        <Warnings warnings={tx.warnings} />
      </StoryCard>
    </div>
  );
}
