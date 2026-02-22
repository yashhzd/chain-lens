import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BlockReport } from '../../types';
import { formatSats, formatTimestamp, scriptTypeLabel } from '../../utils';
import { TransactionView } from '../TransactionView';

interface BlockViewProps {
  block: BlockReport;
  onBack: () => void;
  btcPrice?: number | null;
}

function StatCard({ label, value, subValue, color = 'var(--text-primary)' }: {
  label: string;
  value: string;
  subValue?: string;
  color?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="stat-card p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-dim)]"
    >
      <p className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider mb-1.5">{label}</p>
      <p className="text-lg font-mono font-bold" style={{ color }}>{value}</p>
      {subValue && <p className="text-[11px] text-[var(--text-ghost)] mt-0.5 font-mono">{subValue}</p>}
    </motion.div>
  );
}

function ScriptDistribution({ summary }: { summary: Record<string, number> }) {
  const entries = Object.entries(summary).sort(([, a], [, b]) => b - a);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  if (total === 0) return null;

  const colors: Record<string, string> = {
    p2pkh: '#60a5fa',
    p2sh: '#a855f7',
    'p2sh-p2wpkh': '#c084fc',
    'p2sh-p2wsh': '#2dd4bf',
    p2wpkh: '#34d399',
    p2wsh: '#2dd4bf',
    p2tr: '#F7931A',
    op_return: '#fb7185',
    unknown: '#58586d',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="premium-card p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-dim)]"
    >
      <h3 className="text-[13px] font-semibold text-[var(--text-primary)] mb-4 font-mono prompt">Script Type Distribution</h3>

      {/* Stacked bar */}
      <div className="h-8 rounded overflow-hidden flex mb-4 bg-[var(--bg-surface)]">
        {entries.map(([type, count]) => {
          const pct = (count / total) * 100;
          return (
            <motion.div
              key={type}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: colors[type] || '#58586d' }}
              title={`${scriptTypeLabel(type)}: ${count} (${pct.toFixed(1)}%)`}
            >
              {pct > 8 && (
                <span className="text-[9px] font-mono font-medium text-white truncate px-1">
                  {scriptTypeLabel(type)}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {entries.map(([type, count]) => (
          <div key={type} className="flex items-center gap-2 text-[12px]">
            <div
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: colors[type] || '#58586d' }}
            />
            <span className="text-[var(--text-secondary)]">{scriptTypeLabel(type)}</span>
            <span className="font-mono text-[var(--text-primary)]">{count}</span>
            <span className="text-[var(--text-ghost)]">({((count / total) * 100).toFixed(1)}%)</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function BlockView({ block, onBack, btcPrice }: BlockViewProps) {
  const [expandedTx, setExpandedTx] = useState<number | null>(null);

  // Only expand if the transaction has full data (vin/vout)
  const expandedTransaction = expandedTx !== null ? block.transactions[expandedTx] : null;
  const hasFullData = expandedTransaction && expandedTransaction.vin && expandedTransaction.vout;

  if (hasFullData) {
    return (
      <TransactionView
        tx={expandedTransaction}
        onBack={() => setExpandedTx(null)}
        btcPrice={btcPrice}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Back */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] hover:text-[var(--btc)] transition-colors group font-mono"
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="group-hover:-translate-x-1 transition-transform">
          <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        back
      </button>

      {/* Block header card */}
      <div className="relative overflow-hidden p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-dim)]">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[var(--btc)] via-[#FFC107] to-transparent rounded-t-xl" />
        <div className="flex items-center gap-2.5 mb-2.5">
          <h2 className="text-base font-bold text-[var(--text-primary)] tracking-tight">Block</h2>
          {block.block_header.merkle_root_valid ? (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--green-dim)] text-[var(--green)] border border-[rgba(52,211,153,0.2)]">
              Merkle Valid
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--red-dim)] text-[var(--red)] border border-[rgba(251,113,133,0.2)]">
              Merkle Invalid
            </span>
          )}
        </div>
        <p className="text-[11px] font-mono text-[var(--btc)] break-all opacity-80">{block.block_header.block_hash}</p>
      </div>

      {/* Block header details */}
      <div className="p-5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-dim)] space-y-3">
        <h3 className="text-[13px] font-semibold text-[var(--text-primary)] font-mono prompt">Block Header</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[12px]">
          <div>
            <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Version</span>
            <p className="font-mono text-[var(--text-primary)] mt-0.5">0x{block.block_header.version.toString(16).padStart(8, '0')}</p>
          </div>
          <div>
            <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Timestamp</span>
            <p className="text-[var(--text-primary)] mt-0.5">{formatTimestamp(block.block_header.timestamp)}</p>
          </div>
          <div>
            <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Bits</span>
            <p className="font-mono text-[var(--text-primary)] mt-0.5">{block.block_header.bits}</p>
          </div>
          <div>
            <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Nonce</span>
            <p className="font-mono text-[var(--text-primary)] mt-0.5">{block.block_header.nonce.toLocaleString()}</p>
          </div>
        </div>
        <div className="space-y-2 pt-1">
          <div>
            <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Previous Block</span>
            <p className="text-[11px] font-mono text-[var(--text-secondary)] break-all mt-0.5">{block.block_header.prev_block_hash}</p>
          </div>
          <div>
            <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Merkle Root</span>
            <p className="text-[11px] font-mono text-[var(--text-secondary)] break-all mt-0.5">{block.block_header.merkle_root}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Transactions" value={block.tx_count.toString()} color="var(--btc)" />
        <StatCard label="Total Fees" value={formatSats(block.block_stats.total_fees_sats, btcPrice)} color="var(--btc)" />
        <StatCard label="Total Weight" value={block.block_stats.total_weight.toLocaleString()} subValue="weight units" />
        <StatCard label="Avg Fee Rate" value={`${block.block_stats.avg_fee_rate_sat_vb.toFixed(2)}`} subValue="sat/vB" color="var(--green)" />
      </div>

      {/* Coinbase */}
      <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-dim)] space-y-3">
        <h3 className="text-[13px] font-semibold text-[var(--text-primary)] font-mono prompt">Coinbase Transaction</h3>
        <div className="grid grid-cols-2 gap-4 text-[12px]">
          <div>
            <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">BIP34 Height</span>
            <p className="font-mono text-[var(--text-primary)] mt-0.5">{block.coinbase.bip34_height.toLocaleString()}</p>
          </div>
          <div>
            <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Reward + Fees</span>
            <p className="font-mono text-[var(--green)] mt-0.5">{formatSats(block.coinbase.total_output_sats, btcPrice)}</p>
          </div>
        </div>
        <div>
          <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Coinbase Script</span>
          <div className="p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] overflow-auto max-h-20 mt-1">
            <code className="text-[10px] font-mono text-[var(--btc)] break-all opacity-80">{block.coinbase.coinbase_script_hex}</code>
          </div>
        </div>
      </div>

      {/* Script distribution */}
      <ScriptDistribution summary={block.block_stats.script_type_summary} />

      {/* Transaction list */}
      <div className="space-y-3">
        <h3 className="text-[13px] font-semibold text-[var(--text-primary)] font-mono prompt">Transactions ({block.transactions.length})</h3>
        <div className="space-y-2">
          {block.transactions.map((txItem, i) => (
            <motion.button
              key={txItem.txid}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.005, y: -1 }}
              transition={{ delay: Math.min(i * 0.02, 0.8) }}
              onClick={() => setExpandedTx(i)}
              className="w-full text-left p-4 rounded-xl border border-[var(--border-dim)] bg-[var(--bg-elevated)] hover:border-[var(--border-medium)] hover:bg-[var(--bg-overlay)] transition-all group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono text-[var(--text-ghost)]">#{i}</span>
                    {txItem.segwit && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[var(--green-dim)] text-[var(--green)]">SW</span>
                    )}
                    {txItem.vin && txItem.vout && (
                      <span className="text-[10px] font-mono text-[var(--text-ghost)]">
                        {txItem.vin.length} in / {txItem.vout.length} out
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate group-hover:text-[var(--btc)] transition-colors">
                    {txItem.txid}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {txItem.total_output_sats != null && (
                    <p className="text-sm font-mono font-medium text-[var(--text-primary)]">{formatSats(txItem.total_output_sats, btcPrice)}</p>
                  )}
                  <p className="text-[10px] font-mono text-[var(--text-ghost)]">fee: {formatSats(txItem.fee_sats, btcPrice)}</p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
