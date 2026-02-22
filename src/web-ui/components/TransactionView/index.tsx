import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TransactionReport } from '../../types';
import { shortenTxid, formatSats } from '../../utils';
import { StoryView } from './StoryView';
import { FlowDiagram } from './FlowDiagram';
import { TechnicalDetails } from './TechnicalDetails';
import { ScriptBadge } from './ScriptBadge';

interface TransactionViewProps {
  tx: TransactionReport;
  onBack: () => void;
  compact?: boolean;
  btcPrice?: number | null;
}

type Tab = 'story' | 'flow' | 'technical';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'story',
    label: 'Story',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
      </svg>
    ),
  },
  {
    id: 'flow',
    label: 'Flow',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
      </svg>
    ),
  },
  {
    id: 'technical',
    label: 'Technical',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
      </svg>
    ),
  },
];

export function TransactionView({ tx, onBack, compact = false, btcPrice }: TransactionViewProps) {
  const [activeTab, setActiveTab] = useState<Tab>('story');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="space-y-4">
        {!compact && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] hover:text-[var(--btc)] transition-colors group font-mono"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="group-hover:-translate-x-1 transition-transform">
              <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            back
          </button>
        )}

        {/* TX info header - premium-card styling */}
        <div className="relative p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-dim)] overflow-hidden">
          {/* Top gradient accent */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[var(--btc)] via-[#FFC107] to-transparent rounded-t-xl" />

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-2.5">
                <h2 className="text-base font-bold text-[var(--text-primary)] tracking-tight">
                  Transaction
                </h2>
                {tx.segwit && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--green-dim)] text-[var(--green)] border border-[rgba(52,211,153,0.2)]">
                    SegWit
                  </span>
                )}
                {tx.rbf_signaling && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--yellow-dim)] text-[var(--yellow)] border border-[rgba(251,191,36,0.2)]">
                    RBF
                  </span>
                )}
                {tx.warnings.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--red-dim)] text-[var(--red)] border border-[rgba(251,113,133,0.2)]">
                    {tx.warnings.length} warning{tx.warnings.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-[var(--btc)] break-all leading-relaxed opacity-80">{tx.txid}</p>
            </div>

            {/* Stat cards for Fee and Value */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="stat-card rounded-xl px-4 py-3 text-right">
                <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1">Fee</p>
                <p className="text-sm font-mono font-bold text-[var(--btc)]">{formatSats(tx.fee_sats, btcPrice)}</p>
              </div>
              <div className="stat-card rounded-xl px-4 py-3 text-right">
                <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1">Value</p>
                <p className="text-sm font-mono font-bold text-[var(--green)]">{formatSats(tx.total_output_sats, btcPrice)}</p>
              </div>
            </div>
          </div>

          {/* Script types flow */}
          <div className="flex flex-wrap items-center gap-1.5 mt-4 pt-3 border-t border-[var(--border-dim)]">
            {tx.vin.map((v, i) => (
              <ScriptBadge key={`in-${i}`} type={v.script_type} />
            ))}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mx-1 text-[var(--text-ghost)]">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {tx.vout.map((v) => (
              <ScriptBadge key={`out-${v.n}`} type={v.script_type} />
            ))}
          </div>
        </div>
      </div>

      {/* Tab bar - pill/segment style */}
      <div className="inline-flex rounded-full p-1 glass border border-[var(--border-dim)]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex items-center gap-2 rounded-full px-5 py-2 text-[13px] font-medium transition-colors
              ${activeTab === tab.id
                ? 'text-[var(--btc)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
          >
            {activeTab === tab.id && (
              <motion.div
                layoutId="tx-tab-pill"
                className="tab-pill-active-bg absolute inset-0 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
                transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
              />
            )}
            <span className="relative z-10 opacity-70">{tab.icon}</span>
            <span className="relative z-10 hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'story' && <StoryView tx={tx} btcPrice={btcPrice} />}
          {activeTab === 'flow' && <FlowDiagram tx={tx} btcPrice={btcPrice} />}
          {activeTab === 'technical' && <TechnicalDetails tx={tx} btcPrice={btcPrice} />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
