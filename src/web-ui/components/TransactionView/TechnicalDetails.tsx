import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats } from '../../utils';
import { ScriptBadge } from './ScriptBadge';
import { SegwitSavings } from './SegwitSavings';
import { TimelockInfo } from './TimelockInfo';
import { JsonViewer } from '../common/JsonViewer';

interface TechnicalDetailsProps {
  tx: TransactionReport;
  btcPrice?: number | null;
}

function Section({ title, defaultOpen = false, children }: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  // Parse count from titles like "Inputs (3)" or "Witness (5 items)"
  const countMatch = title.match(/\((\d+)(?:\s+\w+)?\)$/);
  const count = countMatch ? countMatch[1] : null;
  const titleBase = count ? title.replace(/\s*\(\d+(?:\s+\w+)?\)$/, '') : title;

  return (
    <div className="bg-[var(--bg-elevated)] border border-[var(--border-dim)] rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] transition-colors text-left group"
      >
        <span className="text-[13px] font-medium text-[var(--text-primary)] font-mono flex items-center">
          {titleBase}
          {count && (
            <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--btc-dim)] text-[var(--btc)]">
              {count}
            </span>
          )}
        </span>
        <div className="w-6 h-6 rounded-full bg-[var(--bg-surface)] border border-[var(--border-dim)] flex items-center justify-center">
          <motion.div
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="text-[var(--text-ghost)] group-hover:text-[var(--text-muted)] transition-colors flex items-center justify-center"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="4 6 8 10 12 6"/>
            </svg>
          </motion.div>
        </div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-[var(--bg-elevated)]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HexDisplay({ label, hex }: { label: string; hex: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(hex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!hex) return null;

  return (
    <div className="border-l-2 border-l-[var(--btc)] pl-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">{label}</span>
          <button
            onClick={handleCopy}
            className="text-[10px] font-mono text-[var(--text-ghost)] hover:text-[var(--btc)] transition-colors px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] overflow-auto max-h-32">
          <code className="text-[11px] font-mono text-[var(--btc)] break-all leading-relaxed opacity-80">{hex}</code>
        </div>
      </div>
    </div>
  );
}

export function TechnicalDetails({ tx, btcPrice }: TechnicalDetailsProps) {
  return (
    <div className="space-y-3">
      {/* Transaction IDs */}
      <Section title="Transaction IDs" defaultOpen={true}>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">TXID</span>
            <p className="text-[11px] font-mono text-[var(--btc)] break-all p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">{tx.txid}</p>
          </div>
          {tx.wtxid && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">WTXID</span>
              <p className="text-[11px] font-mono text-[var(--text-secondary)] break-all p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">{tx.wtxid}</p>
            </div>
          )}
        </div>
      </Section>

      {/* Inputs */}
      <Section title={`Inputs (${tx.vin.length})`}>
        <div className="space-y-4">
          {tx.vin.map((v, i) => (
            <div key={i} className="space-y-3 p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[var(--text-ghost)]">Input #{i}</span>
                <ScriptBadge type={v.script_type} size="md" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div>
                  <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Previous TXID</span>
                  <p className="font-mono text-[var(--text-secondary)] break-all mt-0.5">{v.txid}</p>
                </div>
                <div>
                  <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Vout</span>
                  <p className="font-mono text-[var(--text-primary)] mt-0.5">{v.vout}</p>
                </div>
                <div>
                  <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Sequence</span>
                  <p className="font-mono text-[var(--text-primary)] mt-0.5">0x{v.sequence.toString(16).padStart(8, '0')}</p>
                </div>
                <div>
                  <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Address</span>
                  <p className="font-mono text-[var(--text-secondary)] break-all mt-0.5">{v.address || 'N/A'}</p>
                </div>
              </div>

              <HexDisplay label="ScriptSig" hex={v.script_sig_hex} />
              {v.script_asm && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Script ASM</span>
                  <div className="p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] overflow-auto max-h-24">
                    <code className="text-[11px] font-mono text-[var(--text-secondary)] break-all">{v.script_asm}</code>
                  </div>
                </div>
              )}
              {v.witness.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Witness ({v.witness.length} items)</span>
                  {v.witness.map((w, wi) => (
                    <div key={wi} className="p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] overflow-auto max-h-24">
                      <code className="text-[10px] font-mono text-[#60a5fa] break-all">{w || '(empty)'}</code>
                    </div>
                  ))}
                </div>
              )}
              {v.witness_script_asm && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Witness Script ASM</span>
                  <div className="p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] overflow-auto max-h-24">
                    <code className="text-[11px] font-mono text-[#2dd4bf] break-all">{v.witness_script_asm}</code>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* Outputs */}
      <Section title={`Outputs (${tx.vout.length})`}>
        <div className="space-y-4">
          {tx.vout.map((v) => (
            <div key={v.n} className="space-y-3 p-3 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-[var(--text-ghost)]">Output #{v.n}</span>
                  <ScriptBadge type={v.script_type} size="md" />
                </div>
                <span className="text-sm font-mono font-semibold text-[var(--green)]">{formatSats(v.value_sats, btcPrice)}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div>
                  <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Address</span>
                  <p className="font-mono text-[var(--text-secondary)] break-all mt-0.5">{v.address || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[var(--text-ghost)] text-[10px] font-mono uppercase tracking-wider">Value</span>
                  <p className="font-mono text-[var(--text-primary)] mt-0.5">{formatSats(v.value_sats, btcPrice)}</p>
                </div>
              </div>

              <HexDisplay label="ScriptPubKey" hex={v.script_pubkey_hex} />
              {v.script_asm && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">Script ASM</span>
                  <div className="p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)] overflow-auto max-h-24">
                    <code className="text-[11px] font-mono text-[var(--text-secondary)] break-all">{v.script_asm}</code>
                  </div>
                </div>
              )}
              {v.op_return_data_hex && (
                <>
                  <HexDisplay label="OP_RETURN Data (Hex)" hex={v.op_return_data_hex} />
                  {v.op_return_data_utf8 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono text-[var(--text-ghost)] uppercase tracking-wider">OP_RETURN Data (UTF-8)</span>
                      <p className="text-[12px] font-mono text-[var(--text-primary)] p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-dim)]">{v.op_return_data_utf8}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* SegWit Savings */}
      {tx.segwit_savings && (
        <Section title="SegWit Savings">
          <SegwitSavings savings={tx.segwit_savings} />
        </Section>
      )}

      {/* Timelocks */}
      <Section title="Timelocks & RBF">
        <TimelockInfo tx={tx} />
      </Section>

      {/* Full JSON */}
      <Section title="Full JSON Output">
        <JsonViewer data={tx} />
      </Section>
    </div>
  );
}
