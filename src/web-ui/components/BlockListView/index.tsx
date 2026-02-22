import React from 'react';
import { motion } from 'framer-motion';
import { BlockSummary } from '../../types';
import { formatTimestamp } from '../../utils';

interface BlockListViewProps {
  blocks: BlockSummary[];
  onSelectBlock: (index: number) => void;
  onBack: () => void;
  loading?: number | null;
}

export function BlockListView({
  blocks,
  onSelectBlock,
  onBack,
  loading,
}: BlockListViewProps) {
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
        <svg
          width="12"
          height="12"
          viewBox="0 0 16 16"
          fill="none"
          className="group-hover:-translate-x-1 transition-transform"
        >
          <path
            d="M10 3L5 8l5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        back
      </button>

      {/* Header */}
      <div className="relative overflow-hidden p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-dim)]">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[var(--btc)] via-[#FFC107] to-transparent rounded-t-xl" />
        <h2 className="text-base font-bold text-[var(--text-primary)] tracking-tight">
          Blocks Found
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">
          {blocks.length} blocks sorted by height &middot; click to view details
        </p>
      </div>

      {/* Block list */}
      <div className="space-y-2">
        {blocks.map((block, i) => {
          const isLoading = loading === block.index;
          return (
            <motion.button
              key={block.block_hash}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.005, y: -1 }}
              transition={{ delay: Math.min(i * 0.02, 0.8) }}
              onClick={() => !loading && onSelectBlock(block.index)}
              disabled={loading != null}
              className={`w-full text-left p-4 rounded-xl border border-[var(--border-dim)] border-l-2 border-l-[var(--btc)] bg-[var(--bg-elevated)] hover:border-[var(--border-medium)] hover:bg-[var(--bg-overlay)] transition-all group disabled:opacity-60 disabled:cursor-wait${isLoading ? ' shimmer' : ''}`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono text-[var(--text-ghost)]">
                      #{block.index}
                    </span>
                    <span className="text-[11px] font-mono font-medium text-[var(--btc)]">
                      Height {block.height.toLocaleString()}
                    </span>
                    {isLoading && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[var(--btc-dim)] text-[var(--btc)] animate-pulse">
                        loading...
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate group-hover:text-[var(--btc)] transition-colors">
                    {block.block_hash}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-medium text-[var(--text-primary)]">
                    {block.tx_count.toLocaleString()} txs
                  </p>
                  <p className="text-[10px] font-mono text-[var(--text-ghost)]">
                    {formatTimestamp(block.timestamp)}
                  </p>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
