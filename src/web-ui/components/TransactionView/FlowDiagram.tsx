import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats, shortenAddress } from '../../utils';
import { ScriptBadge } from './ScriptBadge';

interface FlowDiagramProps {
  tx: TransactionReport;
}

function InputCard({ vin, index }: { vin: TransactionReport['vin'][0]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="relative flex flex-col gap-1.5 p-3 rounded-xl border border-[#1a1a1a] bg-[#141414] hover:border-[#262626] transition-colors min-w-0"
    >
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-[#525252]">IN #{index}</span>
        <ScriptBadge type={vin.script_type} />
      </div>
      <p className="text-xs font-mono text-[#a3a3a3] truncate" title={vin.address || undefined}>
        {vin.address ? shortenAddress(vin.address, 10) : 'N/A'}
      </p>
      <p className="text-sm font-mono font-semibold text-[#e5e5e5]">
        {formatSats(vin.prevout.value_sats)}
      </p>
    </motion.div>
  );
}

function OutputCard({ vout }: { vout: TransactionReport['vout'][0] }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.3 + vout.n * 0.1 }}
      className="relative flex flex-col gap-1.5 p-3 rounded-xl border border-[#1a1a1a] bg-[#141414] hover:border-[#262626] transition-colors min-w-0"
    >
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-[#525252]">OUT #{vout.n}</span>
        <ScriptBadge type={vout.script_type} />
      </div>
      <p className="text-xs font-mono text-[#a3a3a3] truncate" title={vout.address || undefined}>
        {vout.address ? shortenAddress(vout.address, 10) : vout.script_type === 'op_return' ? 'OP_RETURN' : 'N/A'}
      </p>
      <p className="text-sm font-mono font-semibold text-[#22c55e]">
        {formatSats(vout.value_sats)}
      </p>
    </motion.div>
  );
}

export function FlowDiagram({ tx }: FlowDiagramProps) {
  const maxItems = Math.max(tx.vin.length, tx.vout.length + 1); // +1 for fee row
  const svgHeight = maxItems * 80 + 40;

  const inputPositions = useMemo(() => {
    return tx.vin.map((_, i) => {
      const totalHeight = tx.vin.length * 80;
      const startY = (svgHeight - totalHeight) / 2 + 40;
      return startY + i * 80;
    });
  }, [tx.vin.length, svgHeight]);

  const outputPositions = useMemo(() => {
    const totalItems = tx.vout.length + 1; // +1 for fee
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
            {/* Inputs column */}
            <div className="space-y-3 pr-2">
              <p className="text-[10px] font-medium text-[#525252] uppercase tracking-widest mb-3 text-center">Inputs</p>
              {tx.vin.map((v, i) => (
                <InputCard key={i} vin={v} index={i} />
              ))}
            </div>

            {/* SVG arrows column */}
            <div className="flex items-center justify-center" style={{ minHeight: svgHeight }}>
              <svg width="120" height={svgHeight} className="overflow-visible">
                {/* Input -> Output arrows */}
                {inputPositions.map((iy, ii) => (
                  outputPositions.map((oy, oi) => (
                    <motion.path
                      key={`${ii}-${oi}`}
                      d={`M 0 ${iy} C 50 ${iy}, 70 ${oy}, 120 ${oy}`}
                      fill="none"
                      stroke="#F7931A"
                      strokeWidth="1.5"
                      strokeOpacity="0.25"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.8, delay: 0.5 + (ii * outputPositions.length + oi) * 0.05 }}
                    />
                  ))
                ))}
                {/* Input -> Fee arrows */}
                {inputPositions.map((iy, ii) => (
                  <motion.path
                    key={`fee-${ii}`}
                    d={`M 0 ${iy} C 50 ${iy}, 70 ${feeY}, 120 ${feeY}`}
                    fill="none"
                    stroke="#F7931A"
                    strokeWidth="1"
                    strokeOpacity="0.15"
                    strokeDasharray="4 4"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: 0.8 + ii * 0.05 }}
                  />
                ))}
              </svg>
            </div>

            {/* Outputs column */}
            <div className="space-y-3 pl-2">
              <p className="text-[10px] font-medium text-[#525252] uppercase tracking-widest mb-3 text-center">Outputs</p>
              {tx.vout.map((v) => (
                <OutputCard key={v.n} vout={v} />
              ))}
              {/* Fee "output" */}
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.5 + tx.vout.length * 0.1 }}
                className="flex flex-col gap-1.5 p-3 rounded-xl border border-dashed border-[#F7931A33] bg-[rgba(247,147,26,0.05)]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#F7931A80]">MINER FEE</span>
                </div>
                <p className="text-xs text-[#F7931A80]">{tx.fee_rate_sat_vb} sat/vB</p>
                <p className="text-sm font-mono font-semibold text-[#F7931A]">
                  {formatSats(tx.fee_sats)}
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: stacked vertical layout */}
      <div className="md:hidden space-y-4">
        <div>
          <p className="text-[10px] font-medium text-[#525252] uppercase tracking-widest mb-3">Inputs</p>
          <div className="space-y-2">
            {tx.vin.map((v, i) => (
              <InputCard key={i} vin={v} index={i} />
            ))}
          </div>
        </div>

        <div className="flex justify-center py-2">
          <motion.div
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="w-0.5 h-12 bg-gradient-to-b from-[#F7931A] to-[#F7931A44] origin-top"
          />
        </div>

        <div>
          <p className="text-[10px] font-medium text-[#525252] uppercase tracking-widest mb-3">Outputs</p>
          <div className="space-y-2">
            {tx.vout.map((v) => (
              <OutputCard key={v.n} vout={v} />
            ))}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.6 }}
              className="flex flex-col gap-1 p-3 rounded-xl border border-dashed border-[#F7931A33] bg-[rgba(247,147,26,0.05)]"
            >
              <span className="text-[10px] text-[#F7931A80]">MINER FEE</span>
              <span className="text-sm font-mono font-semibold text-[#F7931A]">{formatSats(tx.fee_sats)}</span>
              <span className="text-xs text-[#F7931A80]">{tx.fee_rate_sat_vb} sat/vB</span>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
