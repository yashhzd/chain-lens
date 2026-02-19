import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BlockReport, TransactionReport } from '../../types';
import { formatSats, formatTimestamp, shortenTxid, scriptTypeLabel } from '../../utils';
import { TransactionView } from '../TransactionView';

interface BlockViewProps {
  block: BlockReport;
  onBack: () => void;
}

function StatCard({ label, value, subValue, color = '#e5e5e5' }: {
  label: string;
  value: string;
  subValue?: string;
  color?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-xl bg-[#141414] border border-[#1a1a1a]"
    >
      <p className="text-[10px] text-[#525252] uppercase tracking-wider mb-1">{label}</p>
      <p className="text-lg font-mono font-bold" style={{ color }}>{value}</p>
      {subValue && <p className="text-xs text-[#525252] mt-0.5">{subValue}</p>}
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
    'p2sh-p2wsh': '#14b8a6',
    p2wpkh: '#22c55e',
    p2wsh: '#2dd4bf',
    p2tr: '#F7931A',
    op_return: '#ef4444',
    unknown: '#525252',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-5 rounded-xl bg-[#141414] border border-[#1a1a1a]"
    >
      <h3 className="text-sm font-semibold text-[#e5e5e5] mb-4">Script Type Distribution</h3>

      {/* Horizontal stacked bar */}
      <div className="h-8 rounded-lg overflow-hidden flex mb-4">
        {entries.map(([type, count]) => {
          const pct = (count / total) * 100;
          return (
            <motion.div
              key={type}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: colors[type] || '#525252' }}
              title={`${scriptTypeLabel(type)}: ${count} (${pct.toFixed(1)}%)`}
            >
              {pct > 8 && (
                <span className="text-[9px] font-medium text-white truncate px-1">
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
          <div key={type} className="flex items-center gap-2 text-xs">
            <div
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: colors[type] || '#525252' }}
            />
            <span className="text-[#a3a3a3]">{scriptTypeLabel(type)}</span>
            <span className="font-mono text-[#e5e5e5]">{count}</span>
            <span className="text-[#525252]">({((count / total) * 100).toFixed(1)}%)</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function BlockView({ block, onBack }: BlockViewProps) {
  const [expandedTx, setExpandedTx] = useState<number | null>(null);

  const expandedTransaction = expandedTx !== null ? block.transactions[expandedTx] : null;

  if (expandedTransaction) {
    return (
      <TransactionView
        tx={expandedTransaction}
        onBack={() => setExpandedTx(null)}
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
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-xs text-[#525252] hover:text-[#F7931A] transition-colors group"
      >
        <span className="group-hover:-translate-x-1 transition-transform">{'\u2190'}</span>
        Back to analyzer
      </button>

      {/* Block header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h2 className="text-lg font-bold text-[#e5e5e5] tracking-tight">Block</h2>
          {block.block_header.merkle_root_valid ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[rgba(34,197,94,0.15)] text-[#22c55e] border border-[rgba(34,197,94,0.3)]">
              Merkle Valid
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[rgba(239,68,68,0.15)] text-[#ef4444] border border-[rgba(239,68,68,0.3)]">
              Merkle Invalid
            </span>
          )}
        </div>
        <p className="text-xs font-mono text-[#F7931A] break-all">{block.block_header.block_hash}</p>
      </div>

      {/* Block header info card */}
      <div className="p-5 rounded-xl bg-[#141414] border border-[#1a1a1a] space-y-3">
        <h3 className="text-sm font-semibold text-[#e5e5e5]">Block Header</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-[#525252]">Version</span>
            <p className="font-mono text-[#e5e5e5] mt-0.5">0x{block.block_header.version.toString(16).padStart(8, '0')}</p>
          </div>
          <div>
            <span className="text-[#525252]">Timestamp</span>
            <p className="text-[#e5e5e5] mt-0.5">{formatTimestamp(block.block_header.timestamp)}</p>
          </div>
          <div>
            <span className="text-[#525252]">Bits</span>
            <p className="font-mono text-[#e5e5e5] mt-0.5">{block.block_header.bits}</p>
          </div>
          <div>
            <span className="text-[#525252]">Nonce</span>
            <p className="font-mono text-[#e5e5e5] mt-0.5">{block.block_header.nonce.toLocaleString()}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <div>
            <span className="text-[10px] text-[#525252] uppercase tracking-wider">Previous Block</span>
            <p className="text-xs font-mono text-[#a3a3a3] break-all mt-0.5">{block.block_header.prev_block_hash}</p>
          </div>
          <div>
            <span className="text-[10px] text-[#525252] uppercase tracking-wider">Merkle Root</span>
            <p className="text-xs font-mono text-[#a3a3a3] break-all mt-0.5">{block.block_header.merkle_root}</p>
          </div>
        </div>
      </div>

      {/* Stats dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Transactions" value={block.tx_count.toString()} color="#F7931A" />
        <StatCard
          label="Total Fees"
          value={formatSats(block.block_stats.total_fees_sats)}
          color="#F7931A"
        />
        <StatCard
          label="Total Weight"
          value={block.block_stats.total_weight.toLocaleString()}
          subValue="weight units"
        />
        <StatCard
          label="Avg Fee Rate"
          value={`${block.block_stats.avg_fee_rate_sat_vb.toFixed(2)}`}
          subValue="sat/vB"
          color="#22c55e"
        />
      </div>

      {/* Coinbase info */}
      <div className="p-5 rounded-xl bg-[#141414] border border-[#1a1a1a] space-y-3">
        <h3 className="text-sm font-semibold text-[#e5e5e5]">Coinbase Transaction</h3>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-[#525252]">BIP34 Height</span>
            <p className="font-mono text-[#e5e5e5] mt-0.5">{block.coinbase.bip34_height.toLocaleString()}</p>
          </div>
          <div>
            <span className="text-[#525252]">Reward + Fees</span>
            <p className="font-mono text-[#22c55e] mt-0.5">{formatSats(block.coinbase.total_output_sats)}</p>
          </div>
        </div>
        <div>
          <span className="text-[10px] text-[#525252] uppercase tracking-wider">Coinbase Script</span>
          <div className="p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a] overflow-auto max-h-20 mt-1">
            <code className="text-[10px] font-mono text-[#F7931A] break-all">{block.coinbase.coinbase_script_hex}</code>
          </div>
        </div>
      </div>

      {/* Script type distribution */}
      <ScriptDistribution summary={block.block_stats.script_type_summary} />

      {/* Transaction list */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#e5e5e5]">Transactions ({block.transactions.length})</h3>
        <div className="space-y-2">
          {block.transactions.map((txItem, i) => (
            <motion.button
              key={txItem.txid}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 1) }}
              onClick={() => setExpandedTx(i)}
              className="w-full text-left p-4 rounded-xl border border-[#1a1a1a] bg-[#141414] hover:border-[#262626] hover:bg-[#161616] transition-all group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] text-[#525252]">#{i}</span>
                    {txItem.segwit && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[rgba(34,197,94,0.1)] text-[#22c55e]">SW</span>
                    )}
                    <span className="text-[10px] text-[#525252]">
                      {txItem.vin.length} in / {txItem.vout.length} out
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[#a3a3a3] truncate group-hover:text-[#F7931A] transition-colors">
                    {txItem.txid}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-medium text-[#e5e5e5]">{formatSats(txItem.total_output_sats)}</p>
                  <p className="text-[10px] text-[#525252]">fee: {txItem.fee_sats} sats</p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
