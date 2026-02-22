import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface JsonViewerProps {
  data: unknown;
  initialExpanded?: boolean;
  depth?: number;
}

function isObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function JsonNode({ keyName, value, depth }: { keyName?: string; value: unknown; depth: number }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isObj = isObject(value);
  const isArr = Array.isArray(value);
  const isExpandable = isObj || isArr;
  const indent = depth * 16;

  const renderValue = () => {
    if (value === null) return <span className="text-[var(--text-ghost)] italic">null</span>;
    if (typeof value === 'boolean') return <span className="text-[#c084fc]">{String(value)}</span>;
    if (typeof value === 'number') return <span className="text-[var(--green)]">{value}</span>;
    if (typeof value === 'string') {
      const isHex = /^[0-9a-f]+$/i.test(value) && value.length > 16;
      const isTxid = /^[0-9a-f]{64}$/i.test(value);
      if (isTxid || isHex) {
        return <span className="text-[var(--btc)] font-mono text-[11px] break-all opacity-80">&quot;{value}&quot;</span>;
      }
      return <span className="text-[#60a5fa]">&quot;{value}&quot;</span>;
    }
    return <span className="text-[var(--text-primary)]">{String(value)}</span>;
  };

  if (!isExpandable) {
    return (
      <div className="flex items-start gap-1 py-0.5 font-mono text-[11px]" style={{ paddingLeft: indent }}>
        {keyName !== undefined && (
          <span className="text-[var(--text-muted)] shrink-0">&quot;{keyName}&quot;: </span>
        )}
        {renderValue()}
      </div>
    );
  }

  const entries = isArr ? (value as unknown[]) : Object.entries(value as Record<string, unknown>);
  const bracket = isArr ? ['[', ']'] : ['{', '}'];
  const count = entries.length;

  return (
    <div style={{ paddingLeft: indent }}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 py-0.5 font-mono text-[11px] hover:text-[var(--btc)] transition-colors w-full text-left"
      >
        <span className={`text-[10px] transition-transform ${expanded ? 'rotate-90' : ''}`}>
          {'\u25B6'}
        </span>
        {keyName !== undefined && (
          <span className="text-[var(--text-muted)]">&quot;{keyName}&quot;: </span>
        )}
        <span className="text-[var(--text-ghost)]">
          {bracket[0]} {!expanded && `... ${count} items ${bracket[1]}`}
        </span>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            {isArr
              ? (value as unknown[]).map((item, i) => (
                  <JsonNode key={i} value={item} depth={depth + 1} />
                ))
              : Object.entries(value as Record<string, unknown>).map(([k, v]) => (
                  <JsonNode key={k} keyName={k} value={v} depth={depth + 1} />
                ))}
            <div className="font-mono text-[11px] text-[var(--text-ghost)] py-0.5" style={{ paddingLeft: 16 }}>
              {bracket[1]}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function JsonViewer({ data, initialExpanded = true, depth = 0 }: JsonViewerProps) {
  return (
    <div className="bg-[var(--bg-surface)] rounded-xl border border-[var(--border-dim)] p-4 overflow-auto max-h-[600px] backdrop-blur-sm">
      <JsonNode value={data} depth={depth} />
    </div>
  );
}
