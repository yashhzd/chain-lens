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
}

type Tab = 'story' | 'flow' | 'technical';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'story', label: 'Story', icon: '\uD83D\uDCD6' },
  { id: 'flow', label: 'Flow Diagram', icon: '\u21C4' },
  { id: 'technical', label: 'Technical', icon: '\u2699' },
];

export function TransactionView({ tx, onBack, compact = false }: TransactionViewProps) {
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
            className="flex items-center gap-2 text-xs text-[#525252] hover:text-[#F7931A] transition-colors group"
          >
            <span className="group-hover:-translate-x-1 transition-transform">{'\u2190'}</span>
            Back to analyzer
          </button>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-lg font-bold text-[#e5e5e5] tracking-tight">
                Transaction
              </h2>
              {tx.segwit && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[rgba(34,197,94,0.15)] text-[#22c55e] border border-[rgba(34,197,94,0.3)]">
                  SegWit
                </span>
              )}
              {tx.rbf_signaling && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[rgba(234,179,8,0.15)] text-[#eab308] border border-[rgba(234,179,8,0.3)]">
                  RBF
                </span>
              )}
              {tx.warnings.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[rgba(239,68,68,0.15)] text-[#ef4444] border border-[rgba(239,68,68,0.3)]">
                  {tx.warnings.length} warning{tx.warnings.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-[#F7931A] break-all">{tx.txid}</p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <p className="text-[10px] text-[#525252] uppercase tracking-wider">Fee</p>
              <p className="text-sm font-mono font-semibold text-[#F7931A]">{formatSats(tx.fee_sats)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-[#525252] uppercase tracking-wider">Value</p>
              <p className="text-sm font-mono font-semibold text-[#22c55e]">{formatSats(tx.total_output_sats)}</p>
            </div>
          </div>
        </div>

        {/* Summary stats row */}
        <div className="flex flex-wrap gap-2">
          {tx.vin.map((v, i) => (
            <ScriptBadge key={`in-${i}`} type={v.script_type} />
          ))}
          <span className="text-[#525252] text-xs self-center">{'\u2192'}</span>
          {tx.vout.map((v) => (
            <ScriptBadge key={`out-${v.n}`} type={v.script_type} />
          ))}
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 rounded-xl bg-[#111111] border border-[#1a1a1a]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors
              ${activeTab === tab.id
                ? 'text-[#e5e5e5]'
                : 'text-[#525252] hover:text-[#737373]'
              }`}
          >
            {activeTab === tab.id && (
              <motion.div
                layoutId="active-tab"
                className="absolute inset-0 rounded-lg bg-[#1a1a1a] border border-[#262626]"
                transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
              />
            )}
            <span className="relative z-10">{tab.icon}</span>
            <span className="relative z-10 hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'story' && <StoryView tx={tx} />}
          {activeTab === 'flow' && <FlowDiagram tx={tx} />}
          {activeTab === 'technical' && <TechnicalDetails tx={tx} />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
