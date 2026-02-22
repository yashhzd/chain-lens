import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { TransactionReport } from '../../types';
import { formatSats, shortenAddress, scriptTypeColor } from '../../utils';
import { ScriptBadge } from './ScriptBadge';

interface FlowDiagramProps {
  tx: TransactionReport;
  btcPrice?: number | null;
}

interface FlowNodeProps {
  direction: 'input' | 'output';
  index: number;
  label: string;
  address: string | null;
  scriptType: string;
  valueSats: number;
  maxValueSats: number;
  btcPrice?: number | null;
  isHighlighted: boolean;
  isDimmed: boolean;
  onHover: (index: number | null) => void;
  valueColor?: string;
}

function FlowNode({
  direction,
  index,
  label,
  address,
  scriptType,
  valueSats,
  maxValueSats,
  btcPrice,
  isHighlighted,
  isDimmed,
  onHover,
  valueColor,
}: FlowNodeProps) {
  const accentHeight = maxValueSats > 0
    ? Math.max(20, (valueSats / maxValueSats) * 100)
    : 50;

  const colors = scriptTypeColor(scriptType);

  return (
    <motion.div
      initial={{ opacity: 0, x: direction === 'input' ? -30 : 30 }}
      animate={{
        opacity: isDimmed ? 0.3 : 1,
        x: 0,
      }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
      onMouseEnter={() => onHover(index)}
      onMouseLeave={() => onHover(null)}
      className="relative flex flex-col gap-1.5 p-3 rounded-xl glass-card cursor-default transition-all duration-200 min-w-0 overflow-hidden animate-node-breathe"
      style={{
        borderColor: isHighlighted ? `${colors.text}40` : undefined,
        boxShadow: isHighlighted ? `0 0 16px ${colors.text}15` : undefined,
      }}
    >
      {/* Proportional accent bar */}
      <div
        className="absolute left-0 top-0 w-[3px] rounded-full transition-all duration-500"
        style={{
          height: `${accentHeight}%`,
          background: `linear-gradient(to bottom, ${colors.text}, transparent)`,
          top: `${(100 - accentHeight) / 2}%`,
        }}
      />

      <div className="flex items-center gap-2 pl-2">
        <span className="text-[10px] font-mono text-[var(--text-ghost)]">{label}</span>
        <ScriptBadge type={scriptType} />
      </div>
      <p
        className="text-[11px] font-mono text-[var(--text-secondary)] truncate pl-2 max-w-full transition-all duration-300"
        title={address || undefined}
      >
        {address ? shortenAddress(address, 10) : scriptType === 'op_return' ? 'OP_RETURN' : 'N/A'}
      </p>
      <p
        className="text-sm font-mono font-semibold pl-2"
        style={{ color: valueColor || 'var(--text-primary)' }}
      >
        {formatSats(valueSats, btcPrice)}
      </p>
    </motion.div>
  );
}

function FlowSVG({
  inputPositions,
  outputPositions,
  feeY,
  svgHeight,
  tx,
  hoveredInput,
  hoveredOutput,
}: {
  inputPositions: number[];
  outputPositions: number[];
  feeY: number;
  svgHeight: number;
  tx: TransactionReport;
  hoveredInput: number | null;
  hoveredOutput: number | null;
}) {
  const maxValue = useMemo(() => {
    const values = [
      ...tx.vin.map(v => v.prevout.value_sats),
      ...tx.vout.map(v => v.value_sats),
    ];
    return Math.max(...values, 1);
  }, [tx]);

  const svgWidth = 160;

  return (
    <svg width={svgWidth} height={svgHeight} className="overflow-visible">
      <defs>
        {/* Glow filter */}
        <filter id="flow-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="flow-glow-strong" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Gradients */}
        <linearGradient id="flow-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F7931A" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#F7931A" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="fee-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F7931A" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#F7931A" stopOpacity="0.08" />
        </linearGradient>

        {/* Arrow marker */}
        <marker id="flow-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M 0 0 L 6 3 L 0 6 Z" fill="rgba(247, 147, 26, 0.3)" />
        </marker>
      </defs>

      {/* Input -> Output bezier curves with glow */}
      {inputPositions.map((iy, ii) =>
        outputPositions.map((oy, oi) => {
          const isActive = hoveredInput === ii || hoveredOutput === oi;
          const isAnyHover = hoveredInput !== null || hoveredOutput !== null;
          const opacity = isAnyHover ? (isActive ? 0.7 : 0.08) : undefined;
          const avgValue = (tx.vin[ii]?.prevout.value_sats || 0 + (tx.vout[oi]?.value_sats || 0)) / 2;
          const strokeW = Math.max(1, Math.min(3.5, (avgValue / maxValue) * 3.5));
          const pathD = `M 0 ${iy} C ${svgWidth * 0.35} ${iy}, ${svgWidth * 0.65} ${oy}, ${svgWidth} ${oy}`;

          return (
            <g key={`${ii}-${oi}`}>
              {/* Glow layer */}
              <motion.path
                d={pathD}
                fill="none"
                stroke="#F7931A"
                strokeWidth={strokeW + 2}
                strokeOpacity={isActive ? 0.15 : 0.03}
                filter="url(#flow-glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.8, delay: 0.4 + (ii * outputPositions.length + oi) * 0.03 }}
              />
              {/* Main path */}
              <motion.path
                d={pathD}
                fill="none"
                stroke="url(#flow-grad)"
                strokeWidth={strokeW}
                className="animate-flow-pulse"
                style={{ opacity }}
                markerEnd="url(#flow-arrow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.8, delay: 0.4 + (ii * outputPositions.length + oi) * 0.03 }}
              />
              {/* Particle dot */}
              <circle
                r="2"
                fill="#F7931A"
                opacity={isAnyHover && !isActive ? 0.05 : 0.6}
              >
                <animateMotion
                  dur={`${2 + Math.random() * 1.5}s`}
                  repeatCount="indefinite"
                  path={pathD}
                />
              </circle>
            </g>
          );
        }),
      )}

      {/* Input -> Fee bezier curves */}
      {inputPositions.map((iy, ii) => {
        const isActive = hoveredInput === ii;
        const isAnyHover = hoveredInput !== null || hoveredOutput !== null;
        const opacity = isAnyHover ? (isActive ? 0.5 : 0.05) : undefined;
        const pathD = `M 0 ${iy} C ${svgWidth * 0.35} ${iy}, ${svgWidth * 0.65} ${feeY}, ${svgWidth} ${feeY}`;

        return (
          <g key={`fee-${ii}`}>
            <motion.path
              d={pathD}
              fill="none"
              stroke="url(#fee-grad)"
              strokeWidth="1"
              strokeDasharray="4 4"
              className="animate-flow-pulse"
              style={{ opacity }}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.7 + ii * 0.03 }}
            />
            <circle r="1.5" fill="#F7931A" opacity={0.3}>
              <animateMotion
                dur={`${3 + Math.random()}s`}
                repeatCount="indefinite"
                path={pathD}
              />
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

export function FlowDiagram({ tx, btcPrice }: FlowDiagramProps) {
  const [hoveredInput, setHoveredInput] = useState<number | null>(null);
  const [hoveredOutput, setHoveredOutput] = useState<number | null>(null);

  const maxItems = Math.max(tx.vin.length, tx.vout.length + 1);
  const svgHeight = maxItems * 80 + 40;

  const maxInputValue = useMemo(
    () => Math.max(...tx.vin.map(v => v.prevout.value_sats), 1),
    [tx.vin],
  );
  const maxOutputValue = useMemo(
    () => Math.max(...tx.vout.map(v => v.value_sats), tx.fee_sats, 1),
    [tx.vout, tx.fee_sats],
  );

  const inputPositions = useMemo(() => {
    const totalHeight = tx.vin.length * 80;
    const startY = (svgHeight - totalHeight) / 2 + 40;
    return tx.vin.map((_, i) => startY + i * 80);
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

  const isAnyHover = hoveredInput !== null || hoveredOutput !== null;

  return (
    <div className="space-y-6">
      {/* Desktop: side-by-side with SVG */}
      <div className="hidden md:block">
        <div className="relative">
          <div className="grid grid-cols-[1fr_160px_1fr] gap-0 items-start">
            {/* Inputs */}
            <div className="space-y-3 pr-2">
              <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3 text-center">
                Inputs
              </p>
              {tx.vin.map((v, i) => (
                <FlowNode
                  key={i}
                  direction="input"
                  index={i}
                  label={`IN #${i}`}
                  address={v.address}
                  scriptType={v.script_type}
                  valueSats={v.prevout.value_sats}
                  maxValueSats={maxInputValue}
                  btcPrice={btcPrice}
                  isHighlighted={hoveredInput === i}
                  isDimmed={isAnyHover && hoveredInput !== i}
                  onHover={setHoveredInput}
                />
              ))}
            </div>

            {/* SVG flow arrows */}
            <div className="flex items-center justify-center" style={{ minHeight: svgHeight }}>
              <FlowSVG
                inputPositions={inputPositions}
                outputPositions={outputPositions}
                feeY={feeY}
                svgHeight={svgHeight}
                tx={tx}
                hoveredInput={hoveredInput}
                hoveredOutput={hoveredOutput}
              />
            </div>

            {/* Outputs */}
            <div className="space-y-3 pl-2">
              <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3 text-center">
                Outputs
              </p>
              {tx.vout.map((v, i) => (
                <FlowNode
                  key={v.n}
                  direction="output"
                  index={i}
                  label={`OUT #${v.n}`}
                  address={v.address}
                  scriptType={v.script_type}
                  valueSats={v.value_sats}
                  maxValueSats={maxOutputValue}
                  btcPrice={btcPrice}
                  isHighlighted={hoveredOutput === i}
                  isDimmed={isAnyHover && hoveredOutput !== i}
                  onHover={setHoveredOutput}
                  valueColor="var(--green)"
                />
              ))}

              {/* Fee node - distinct dashed style */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{
                  opacity: isAnyHover && hoveredOutput !== tx.vout.length ? 0.3 : 1,
                  x: 0,
                }}
                transition={{ duration: 0.4, delay: 0.5 + tx.vout.length * 0.06 }}
                className="relative flex flex-col gap-1.5 p-3 rounded-xl border border-dashed border-[rgba(247,147,26,0.25)] bg-[var(--btc-dim)] overflow-hidden"
              >
                {/* Shimmer overlay */}
                <div className="absolute inset-0 shimmer pointer-events-none opacity-40" />

                <span className="text-[10px] font-mono text-gradient-btc font-semibold uppercase tracking-wider">
                  Miner Fee
                </span>
                <span className="text-[11px] font-mono text-[var(--btc)] opacity-60">
                  {tx.fee_rate_sat_vb} sat/vB
                </span>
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
          <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3">
            Inputs
          </p>
          <div className="space-y-2">
            {tx.vin.map((v, i) => (
              <FlowNode
                key={i}
                direction="input"
                index={i}
                label={`IN #${i}`}
                address={v.address}
                scriptType={v.script_type}
                valueSats={v.prevout.value_sats}
                maxValueSats={maxInputValue}
                btcPrice={btcPrice}
                isHighlighted={false}
                isDimmed={false}
                onHover={() => {}}
              />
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
          <p className="text-[10px] font-mono font-medium text-[var(--text-ghost)] uppercase tracking-[0.2em] mb-3">
            Outputs
          </p>
          <div className="space-y-2">
            {tx.vout.map((v, i) => (
              <FlowNode
                key={v.n}
                direction="output"
                index={i}
                label={`OUT #${v.n}`}
                address={v.address}
                scriptType={v.script_type}
                valueSats={v.value_sats}
                maxValueSats={maxOutputValue}
                btcPrice={btcPrice}
                isHighlighted={false}
                isDimmed={false}
                onHover={() => {}}
                valueColor="var(--green)"
              />
            ))}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.6 }}
              className="relative flex flex-col gap-1 p-3 rounded-xl border border-dashed border-[rgba(247,147,26,0.25)] bg-[var(--btc-dim)] overflow-hidden"
            >
              <div className="absolute inset-0 shimmer pointer-events-none opacity-40" />
              <span className="text-[10px] font-mono text-gradient-btc font-semibold uppercase tracking-wider">
                Miner Fee
              </span>
              <span className="text-sm font-mono font-semibold text-[var(--btc)]">
                {formatSats(tx.fee_sats, btcPrice)}
              </span>
              <span className="text-[11px] font-mono text-[var(--btc)] opacity-60">
                {tx.fee_rate_sat_vb} sat/vB
              </span>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
