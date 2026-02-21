import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats, shortenAddress } from '../../utils';
import { ScriptBadge } from './ScriptBadge';

interface FlowDiagramProps {
  tx: TransactionReport;
  btcPrice?: number | null;
}

function InputCard({ vin, index, btcPrice }: { vin: TransactionReport['vin'][0]; index: number; btcPrice?: number | null }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      className="relative flex flex-col gap-1.5 p-3 rounded-lg border border-[var(--border-dim)] bg-[var(--bg-elevated)] hover:border-[var(--border-medium)] transition-colors min-w-0"
    >
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-mono text-[var(--text-ghost)]">IN #{index}</span>
        <ScriptBadge type={vin.script_type} />
      </div>
      <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate" title={vin.address || undefined}>
        {vin.address ? shortenAddress(vin.address, 10) : 'N/A'}
      </p>
      <p className="text-sm font-mono font-semibold text-[var(--text-primary)]">
        {formatSats(vin.prevout.value_sats, btcPrice)}
      </p>
    </motion.div>
  );
}

function OutputCard({ vout, btcPrice }: { vout: TransactionReport['vout'][0]; btcPrice?: number | null }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.3 + vout.n * 0.08 }}
      className="relative flex flex-col gap-1.5 p-3 rounded-lg border border-[var(--border-dim)] bg-[var(--bg-elevated)] hover:border-[var(--border-medium)] transition-colors min-w-0"
    >
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-mono text-[var(--text-ghost)]">OUT #{vout.n}</span>
        <ScriptBadge type={vout.script_type} />
      </div>
      <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate" title={vout.address || undefined}>
        {vout.address ? shortenAddress(vout.address, 10) : vout.script_type === 'op_return' ? 'OP_RETURN' : 'N/A'}
      </p>
      <p className="text-sm font-mono font-semibold text-[var(--green)]">
        {formatSats(vout.value_sats, btcPrice)}
      </p>
    </motion.div>
  );
}

export function FlowDiagram({ tx, btcPrice }: FlowDiagramProps) {
  const maxItems = Math.max(tx.vin.length, tx.vout.length + 1);
  const svgHeight = maxItems * 80 + 40;

  const inputPositions = useMemo(() => {
    return tx.vin.map((_, i) => {
      const totalHeight = tx.vin.length * 80;
      const startY = (svgHeight - totalHeight) / 2 + 40;
      return startY + i * 80;
    });
  }, [tx.vin.length, svgHeight]);

  const outputPositions = useMemo(() => {
    const totalItems = tx.vout.length + 1;
    const totalHeight = totalItems * 80;
    const startY = (svgHeight - totalHeight) / 2 + 40;
    return tx.vout.map((_, i) => startY + i * 80);
  }, [tx.vout.length, svgHeight]);

  const feeY = useMemo(() => {
    const totalItems = tx.vout.length + 1;
    const totalHeight = totalItems * 80;
    const startY = (svgHeight - totalHeight) / 2 + 40;
    return startY + tx.vout.length * 80;
  }, [tx.vout.length, svgHeight]);

  return (
    <div className="space-y-6">
      {/* Desktop: side-by-side with SVG arrows */}
      <div className="hidden md:block">
        <div className="relative">
          <div className="grid grid-cols-[1fr_120px_1fr] gap-0 items-start">
            {/* Inputs */}
            <div className="space-y-3 pr-2">
              <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3 text-center">Inputs</p>
              {tx.vin.map((v, i) => (
                <InputCard key={i} vin={v} index={i} btcPrice={btcPrice} />
              ))}
            </div>

            {/* SVG arrows */}
            <div className="flex items-center justify-center" style={{ minHeight: svgHeight }}>
              <svg width="120" height={svgHeight} className="overflow-visible">
                <defs>
                  <linearGradient id="flow-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F7931A" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#F7931A" stopOpacity="0.15" />
                  </linearGradient>
                  <linearGradient id="fee-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F7931A" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#F7931A" stopOpacity="0.08" />
                  </linearGradient>
                </defs>
                {/* Input -> Output */}
                {inputPositions.map((iy, ii) => (
                  outputPositions.map((oy, oi) => (
                    <motion.path
                      key={`${ii}-${oi}`}
                      d={`M 0 ${iy} C 50 ${iy}, 70 ${oy}, 120 ${oy}`}
                      fill="none"
                      stroke="url(#flow-gradient)"
                      strokeWidth="1.5"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.8, delay: 0.5 + (ii * outputPositions.length + oi) * 0.04 }}
                    />
                  ))
                ))}
                {/* Input -> Fee */}
                {inputPositions.map((iy, ii) => (
                  <motion.path
                    key={`fee-${ii}`}
                    d={`M 0 ${iy} C 50 ${iy}, 70 ${feeY}, 120 ${feeY}`}
                    fill="none"
                    stroke="url(#fee-gradient)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: 0.8 + ii * 0.04 }}
                  />
                ))}
              </svg>
            </div>

            {/* Outputs */}
            <div className="space-y-3 pl-2">
              <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3 text-center">Outputs</p>
              {tx.vout.map((v) => (
                <OutputCard key={v.n} vout={v} btcPrice={btcPrice} />
              ))}
              {/* Fee output */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.5 + tx.vout.length * 0.08 }}
                className="flex flex-col gap-1.5 p-3 rounded-lg border border-dashed border-[rgba(247,147,26,0.2)] bg-[var(--btc-dim)]"
              >
                <span className="text-[10px] font-mono text-[var(--btc)] opacity-60 uppercase tracking-wider">Miner Fee</span>
                <span className="text-[11px] font-mono text-[var(--btc)] opacity-60">{tx.fee_rate_sat_vb} sat/vB</span>
                <span className="text-sm font-mono font-semibold text-[var(--btc)]">
                  {formatSats(tx.fee_sats, btcPrice)}
                </span>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: stacked */}
      <div className="md:hidden space-y-4">
        <div>
          <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3">Inputs</p>
          <div className="space-y-2">
            {tx.vin.map((v, i) => (
              <InputCard key={i} vin={v} index={i} btcPrice={btcPrice} />
            ))}
          </div>
        </div>

        <div className="flex justify-center py-2">
          <motion.div
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="w-0.5 h-12 bg-gradient-to-b from-[var(--btc)] to-transparent origin-top"
          />
        </div>

        <div>
          <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3">Outputs</p>
          <div className="space-y-2">
            {tx.vout.map((v) => (
              <OutputCard key={v.n} vout={v} btcPrice={btcPrice} />
            ))}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.6 }}
              className="flex flex-col gap-1 p-3 rounded-lg border border-dashed border-[rgba(247,147,26,0.2)] bg-[var(--btc-dim)]"
            >
              <span className="text-[10px] font-mono text-[var(--btc)] opacity-60 uppercase tracking-wider">Miner Fee</span>
              <span className="text-sm font-mono font-semibold text-[var(--btc)]">{formatSats(tx.fee_sats, btcPrice)}</span>
              <span className="text-[11px] font-mono text-[var(--btc)] opacity-60">{tx.fee_rate_sat_vb} sat/vB</span>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
