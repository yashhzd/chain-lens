import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TransactionReport } from '../../types';
import { ScriptBadge } from './ScriptBadge';
import { SegwitSavings } from './SegwitSavings';
import { TimelockInfo } from './TimelockInfo';
import { JsonViewer } from '../common/JsonViewer';

interface TechnicalDetailsProps {
  tx: TransactionReport;
}

function Section({ title, defaultOpen = false, children }: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-[#1a1a1a] rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-[#111111] hover:bg-[#161616] transition-colors text-left"
      >
        <span className="text-sm font-medium text-[#e5e5e5]">{title}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-[#525252] text-xs"
        >
          {'\u25BC'}
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-[#141414]">{children}</div>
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
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-[#525252] uppercase tracking-wider">{label}</span>
        <button
          onClick={handleCopy}
          className="text-[10px] text-[#525252] hover:text-[#F7931A] transition-colors px-2 py-0.5 rounded bg-[#0a0a0a]"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <div className="p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a] overflow-auto max-h-32">
        <code className="text-[11px] font-mono text-[#F7931A] break-all leading-relaxed">{hex}</code>
      </div>
    </div>
  );
}

export function TechnicalDetails({ tx }: TechnicalDetailsProps) {
  return (
    <div className="space-y-3">
      {/* Transaction IDs */}
      <Section title="Transaction IDs" defaultOpen={true}>
        <div className="space-y-3">
          <div className="space-y-1">
            <span className="text-[10px] text-[#525252] uppercase tracking-wider">TXID</span>
            <p className="text-xs font-mono text-[#F7931A] break-all p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a]">{tx.txid}</p>
          </div>
          {tx.wtxid && (
            <div className="space-y-1">
              <span className="text-[10px] text-[#525252] uppercase tracking-wider">WTXID</span>
              <p className="text-xs font-mono text-[#a3a3a3] break-all p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a]">{tx.wtxid}</p>
            </div>
          )}
        </div>
      </Section>

      {/* Inputs detail */}
      <Section title={`Inputs (${tx.vin.length})`}>
        <div className="space-y-4">
          {tx.vin.map((v, i) => (
            <div key={i} className="space-y-3 p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#525252]">Input #{i}</span>
                <ScriptBadge type={v.script_type} size="md" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#525252]">Previous TXID</span>
                  <p className="font-mono text-[#a3a3a3] break-all mt-0.5">{v.txid}</p>
                </div>
                <div>
                  <span className="text-[#525252]">Vout</span>
                  <p className="font-mono text-[#e5e5e5] mt-0.5">{v.vout}</p>
                </div>
                <div>
                  <span className="text-[#525252]">Sequence</span>
                  <p className="font-mono text-[#e5e5e5] mt-0.5">0x{v.sequence.toString(16).padStart(8, '0')}</p>
                </div>
                <div>
                  <span className="text-[#525252]">Address</span>
                  <p className="font-mono text-[#a3a3a3] break-all mt-0.5">{v.address || 'N/A'}</p>
                </div>
              </div>

              <HexDisplay label="ScriptSig" hex={v.script_sig_hex} />
              {v.script_asm && (
                <div className="space-y-1">
                  <span className="text-[10px] text-[#525252] uppercase tracking-wider">Script ASM</span>
                  <div className="p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a] overflow-auto max-h-24">
                    <code className="text-[11px] font-mono text-[#a3a3a3] break-all">{v.script_asm}</code>
                  </div>
                </div>
              )}
              {v.witness.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] text-[#525252] uppercase tracking-wider">Witness ({v.witness.length} items)</span>
                  {v.witness.map((w, wi) => (
                    <div key={wi} className="p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a] overflow-auto max-h-24">
                      <code className="text-[10px] font-mono text-[#60a5fa] break-all">{w || '(empty)'}</code>
                    </div>
                  ))}
                </div>
              )}
              {v.witness_script_asm && (
                <div className="space-y-1">
                  <span className="text-[10px] text-[#525252] uppercase tracking-wider">Witness Script ASM</span>
                  <div className="p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a] overflow-auto max-h-24">
                    <code className="text-[11px] font-mono text-[#14b8a6] break-all">{v.witness_script_asm}</code>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* Outputs detail */}
      <Section title={`Outputs (${tx.vout.length})`}>
        <div className="space-y-4">
          {tx.vout.map((v) => (
            <div key={v.n} className="space-y-3 p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#525252]">Output #{v.n}</span>
                  <ScriptBadge type={v.script_type} size="md" />
                </div>
                <span className="text-sm font-mono font-semibold text-[#22c55e]">{v.value_sats.toLocaleString()} sats</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#525252]">Address</span>
                  <p className="font-mono text-[#a3a3a3] break-all mt-0.5">{v.address || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[#525252]">Value (sats)</span>
                  <p className="font-mono text-[#e5e5e5] mt-0.5">{v.value_sats.toLocaleString()}</p>
                </div>
              </div>

              <HexDisplay label="ScriptPubKey" hex={v.script_pubkey_hex} />
              {v.script_asm && (
                <div className="space-y-1">
                  <span className="text-[10px] text-[#525252] uppercase tracking-wider">Script ASM</span>
                  <div className="p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a] overflow-auto max-h-24">
                    <code className="text-[11px] font-mono text-[#a3a3a3] break-all">{v.script_asm}</code>
                  </div>
                </div>
              )}
              {v.op_return_data_hex && (
                <>
                  <HexDisplay label="OP_RETURN Data (Hex)" hex={v.op_return_data_hex} />
                  {v.op_return_data_utf8 && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#525252] uppercase tracking-wider">OP_RETURN Data (UTF-8)</span>
                      <p className="text-xs font-mono text-[#e5e5e5] p-2 rounded bg-[#0a0a0a] border border-[#1a1a1a]">{v.op_return_data_utf8}</p>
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
