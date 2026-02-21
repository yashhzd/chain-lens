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
  btcPrice?: number | null;
}

function StoryCard({ title, children, delay = 0 }: {
  title: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-lg border border-[var(--border-dim)] bg-[var(--bg-elevated)] overflow-hidden"
    >
      <div className="px-5 py-3 border-b border-[var(--border-dim)] bg-[var(--bg-surface)]">
        <h3 className="text-[13px] font-semibold text-[var(--text-primary)] prompt">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

function describeTx(tx: TransactionReport, btcPrice?: number | null): string {
  const inputCount = tx.vin.length;
  const nonOpReturnOutputs = tx.vout.filter(v => v.script_type !== 'op_return');
  const hasOpReturn = tx.vout.some(v => v.script_type === 'op_return');

  let desc = `This ${tx.segwit ? 'SegWit' : 'legacy'} transaction `;
  desc += `spends ${inputCount} ${inputCount === 1 ? 'input' : 'inputs'} `;
  desc += `to create ${nonOpReturnOutputs.length} ${nonOpReturnOutputs.length === 1 ? 'output' : 'outputs'}`;

  if (hasOpReturn) {
    desc += ` and includes an OP_RETURN data output`;
  }

  desc += `. Total value moved: ${formatSats(tx.total_output_sats, btcPrice)}.`;
  return desc;
}

export function StoryView({ tx, btcPrice }: StoryViewProps) {
  return (
    <div className="space-y-4">
      {/* What happened? */}
      <StoryCard title="What happened?" delay={0}>
        <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{describeTx(tx, btcPrice)}</p>
        <div className="flex flex-wrap gap-3 mt-4">
          {[
            { label: 'Network', value: tx.network },
            { label: 'Version', value: String(tx.version), mono: true },
            { label: 'Size', value: `${tx.size_bytes} bytes`, mono: true },
            { label: 'vBytes', value: String(tx.vbytes), mono: true, tooltip: 'vbytes' },
          ].map(({ label, value, mono, tooltip }) => (
            <div key={label} className="flex items-center gap-2 px-3 py-2 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">
              {tooltip ? (
                <Tooltip term={tooltip}>
                  <span className="text-[10px] text-[var(--text-ghost)] uppercase tracking-wider">{label}</span>
                </Tooltip>
              ) : (
                <span className="text-[10px] text-[var(--text-ghost)] uppercase tracking-wider">{label}</span>
              )}
              <span className={`text-[12px] font-medium text-[var(--text-primary)] ${mono ? 'font-mono' : ''}`}>{value}</span>
            </div>
          ))}
        </div>
      </StoryCard>

      {/* Who sent? */}
      <StoryCard title="Who sent?" delay={0.08}>
        <div className="space-y-2.5">
          {tx.vin.map((v, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] hover:border-[var(--border-medium)] transition-colors">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono text-[var(--text-ghost)]">#{i}</span>
                  <ScriptBadge type={v.script_type} />
                </div>
                <p className="text-[12px] font-mono text-[var(--text-secondary)] truncate" title={v.address || undefined}>
                  {v.address ? shortenAddress(v.address, 14) : 'N/A'}
                </p>
              </div>
              <div className="text-right shrink-0 ml-4">
                <p className="text-sm font-mono font-semibold text-[var(--text-primary)]">
                  {formatSats(v.prevout.value_sats, btcPrice)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </StoryCard>

      {/* Who received? */}
      <StoryCard title="Who received?" delay={0.16}>
        <div className="space-y-2.5">
          {tx.vout.map((v) => (
            <div key={v.n} className="flex items-center justify-between p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] hover:border-[var(--border-medium)] transition-colors">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono text-[var(--text-ghost)]">#{v.n}</span>
                  <ScriptBadge type={v.script_type} />
                  {v.op_return_protocol && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-overlay)] text-[var(--text-muted)] font-mono">
                      {v.op_return_protocol}
                    </span>
                  )}
                </div>
                <p className="text-[12px] font-mono text-[var(--text-secondary)] truncate" title={v.address || undefined}>
                  {v.address ? shortenAddress(v.address, 14) : v.script_type === 'op_return' ? 'Data Output (unspendable)' : 'N/A'}
                </p>
              </div>
              <div className="text-right shrink-0 ml-4">
                <p className="text-sm font-mono font-semibold text-[var(--green)]">
                  {formatSats(v.value_sats, btcPrice)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </StoryCard>

      {/* What did it cost? */}
      <StoryCard title="What did it cost?" delay={0.24}>
        <FeeBreakdown tx={tx} btcPrice={btcPrice} />
      </StoryCard>

      {/* Anything risky? */}
      <StoryCard title="Is anything risky?" delay={0.32}>
        <Warnings warnings={tx.warnings} />
      </StoryCard>
    </div>
  );
}
