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
      transition={{ type: 'spring', stiffness: 200, damping: 25, delay }}
      className="relative bg-[var(--bg-elevated)] border border-[var(--border-dim)] rounded-xl shadow overflow-hidden"
    >
      {/* 2px gradient top border */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px]"
        style={{
          background: 'linear-gradient(to right, #F7931A, transparent)',
        }}
      />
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
  const maxInputValue = Math.max(...tx.vin.map(v => v.prevout.value_sats), 1);
  const maxOutputValue = Math.max(...tx.vout.map(v => v.value_sats), 1);

  return (
    <div className="space-y-4">
      {/* What happened? */}
      <StoryCard title="What happened?" delay={0}>
        <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{describeTx(tx, btcPrice)}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[
            { label: 'Network', value: tx.network },
            { label: 'Version', value: String(tx.version), mono: true },
            { label: 'Size', value: `${tx.size_bytes} bytes`, mono: true },
            { label: 'vBytes', value: String(tx.vbytes), mono: true, tooltip: 'vbytes' },
          ].map(({ label, value, mono, tooltip }) => (
            <div key={label} className="flex flex-col gap-1 px-3 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-dim)]">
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
          {tx.vin.map((v, i) => {
            const barWidth = (v.prevout.value_sats / maxInputValue) * 100;
            return (
              <div key={i} className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-dim)] hover:border-[var(--border-medium)] transition-colors overflow-hidden">
                <div className="flex items-center justify-between p-3">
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
                {/* Proportional value bar */}
                <div className="h-[2px] w-full bg-[var(--bg-void)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${barWidth}%`,
                      background: 'linear-gradient(to right, #F7931A, #F7931A80)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </StoryCard>

      {/* Who received? */}
      <StoryCard title="Who received?" delay={0.16}>
        <div className="space-y-2.5">
          {tx.vout.map((v) => {
            const barWidth = (v.value_sats / maxOutputValue) * 100;
            return (
              <div key={v.n} className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-dim)] hover:border-[var(--border-medium)] transition-colors overflow-hidden">
                <div className="flex items-center justify-between p-3">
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
                {/* Proportional value bar (green for outputs) */}
                <div className="h-[2px] w-full bg-[var(--bg-void)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${barWidth}%`,
                      background: 'linear-gradient(to right, var(--green), transparent)',
                    }}
                  />
                </div>
              </div>
            );
          })}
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
