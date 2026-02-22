import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TransactionReport,
  BlockReport,
  BlockSummary,
  ErrorReport,
} from './types';
import { TransactionView } from './components/TransactionView';
import { BlockView } from './components/BlockView';
import { BlockListView } from './components/BlockListView';
import { fetchBtcPrice } from './utils';

type Mode = 'transaction' | 'block';
type BlockFiles = { blk: string; rev: string; xor: string };
type ViewState =
  | { type: 'input' }
  | { type: 'loading' }
  | { type: 'tx-result'; data: TransactionReport }
  | { type: 'block-list'; blocks: BlockSummary[]; files: BlockFiles }
  | { type: 'block-result'; data: BlockReport; files: BlockFiles; blocks: BlockSummary[] }
  | { type: 'error'; message: string };

const SAMPLE_FIXTURE = `{
  "network": "mainnet",
  "raw_tx": "0100000001...",
  "prevouts": [
    {
      "txid": "abc123...",
      "vout": 0,
      "value_sats": 50000,
      "script_pubkey_hex": "76a914..."
    }
  ]
}`;

function BitcoinLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="16" cy="16" r="16" fill="#F7931A" />
      <path
        d="M22.5 14.2c.3-2-1.2-3.1-3.3-3.8l.7-2.7-1.6-.4-.6 2.6c-.4-.1-.9-.2-1.3-.3l.7-2.6-1.7-.4-.7 2.7c-.4-.1-.7-.2-1-.3l-2.3-.6-.4 1.7s1.2.3 1.2.3c.7.2.8.6.8 1l-.8 3.2c0 .1.1.1.1.1l-.1 0-1.2 4.7c-.1.2-.3.6-.8.4 0 0-1.2-.3-1.2-.3l-.8 1.9 2.2.5c.4.1.8.2 1.2.3l-.7 2.8 1.6.4.7-2.7c.4.1.9.2 1.3.3l-.7 2.7 1.7.4.7-2.8c2.8.5 4.9.3 5.8-2.2.7-2 0-3.2-1.5-3.9 1.1-.3 1.9-1 2.1-2.5zm-3.7 5.2c-.5 2-3.9.9-5 .7l.9-3.6c1.1.3 4.7.8 4.1 2.9zm.5-5.3c-.5 1.8-3.3.9-4.2.7l.8-3.3c.9.2 3.9.7 3.4 2.6z"
        fill="white"
      />
    </svg>
  );
}

function FloatingOrbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden>
      <div
        className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full animate-orb-drift"
        style={{
          background: 'radial-gradient(circle, rgba(247, 147, 26, 0.06) 0%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
      <div
        className="absolute -bottom-32 -left-32 w-[380px] h-[380px] rounded-full animate-orb-drift"
        style={{
          background: 'radial-gradient(circle, rgba(34, 211, 238, 0.03) 0%, transparent 70%)',
          filter: 'blur(50px)',
          animationDelay: '-4s',
        }}
      />
      <div
        className="absolute top-1/3 left-1/2 w-[280px] h-[280px] rounded-full animate-orb-drift"
        style={{
          background: 'radial-gradient(circle, rgba(247, 147, 26, 0.03) 0%, transparent 70%)',
          filter: 'blur(60px)',
          animationDelay: '-8s',
        }}
      />
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>('transaction');
  const [view, setView] = useState<ViewState>({ type: 'input' });
  const [inputText, setInputText] = useState('');
  const [blockFiles, setBlockFiles] = useState<BlockFiles>({
    blk: '',
    rev: '',
    xor: '',
  });
  const [loadingBlockIndex, setLoadingBlockIndex] = useState<number | null>(
    null,
  );
  const [btcPrice, setBtcPrice] = useState<number | null>(null);

  useEffect(() => {
    fetchBtcPrice().then(setBtcPrice);
  }, []);

  const analyzeTransaction = useCallback(async () => {
    if (!inputText.trim()) return;
    setView({ type: 'loading' });

    try {
      let fixtureData: unknown;
      try {
        fixtureData = JSON.parse(inputText);
      } catch {
        setView({
          type: 'error',
          message: 'Invalid JSON. Please check your input and try again.',
        });
        return;
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fixtureData),
      });

      const result = await response.json();

      if (result.ok) {
        setView({ type: 'tx-result', data: result as TransactionReport });
      } else {
        setView({
          type: 'error',
          message: result?.error ? `${result.error.code}: ${result.error.message}` : 'Analysis failed',
        });
      }
    } catch (err) {
      setView({
        type: 'error',
        message: `Network error: ${err instanceof Error ? err.message : 'Failed to connect to server'}`,
      });
    }
  }, [inputText]);

  const scanBlocks = useCallback(async () => {
    if (!blockFiles.blk || !blockFiles.rev || !blockFiles.xor) return;
    setView({ type: 'loading' });

    try {
      const response = await fetch('/api/scan-blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blkPath: blockFiles.blk,
          xorPath: blockFiles.xor,
        }),
      });

      const result = await response.json();

      if (Array.isArray(result) && result.length > 0) {
        setView({
          type: 'block-list',
          blocks: result as BlockSummary[],
          files: { ...blockFiles },
        });
      } else if (result.ok === false && result.error) {
        setView({
          type: 'error',
          message: `${result.error.code}: ${result.error.message}`,
        });
      } else {
        setView({ type: 'error', message: result?.error?.message || 'No blocks found in file' });
      }
    } catch (err) {
      setView({
        type: 'error',
        message: `Network error: ${err instanceof Error ? err.message : 'Failed to connect to server'}`,
      });
    }
  }, [blockFiles]);

  const loadBlockDetail = useCallback(
    async (
      blockIndex: number,
      files: BlockFiles,
      blocks: BlockSummary[],
    ) => {
      setLoadingBlockIndex(blockIndex);

      try {
        const response = await fetch('/api/block-detail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            blkPath: files.blk,
            revPath: files.rev,
            xorPath: files.xor,
            blockIndex,
          }),
        });

        const result = await response.json();

        if (result.ok) {
          setView({
            type: 'block-result',
            data: result as BlockReport,
            files,
            blocks,
          });
        } else {
          setView({
            type: 'error',
            message: result?.error ? `${result.error.code}: ${result.error.message}` : 'Block analysis failed',
          });
        }
      } catch (err) {
        setView({
          type: 'error',
          message: `Network error: ${err instanceof Error ? err.message : 'Failed to connect to server'}`,
        });
      } finally {
        setLoadingBlockIndex(null);
      }
    },
    [],
  );

  const resetView = useCallback(() => {
    setView({ type: 'input' });
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg-void)] bg-dots grain">
      {/* Nav - glass style */}
      <nav className="sticky top-0 z-50 glass-nav">
        <div className="w-full px-6 sm:px-12 lg:px-[8%] xl:px-[12%]">
          <div className="flex items-center justify-between h-14">
            <button
              onClick={resetView}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity group"
            >
              <div className="relative">
                <BitcoinLogo size={26} />
                <div className="absolute inset-0 rounded-full bg-[#F7931A] blur-md opacity-20 group-hover:opacity-40 transition-opacity" />
              </div>
              <h1 className="text-[13px] font-bold text-[var(--text-primary)] tracking-wide leading-none">
                CHAIN LENS
              </h1>
            </button>

            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono text-[var(--text-muted)] hidden sm:block mr-3">
                v1.0
              </span>
              <a
                href="https://github.com/yashhzd"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--btc)] transition-colors px-3 py-1.5 rounded-full border border-transparent hover:border-[var(--border-dim)] hover:bg-[var(--bg-elevated)]"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="w-full px-6 sm:px-12 lg:px-[8%] xl:px-[12%] py-10">
        <AnimatePresence mode="wait">
          {/* ---- INPUT VIEW ---- */}
          {view.type === 'input' && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{
                duration: 0.4,
                ease: [0.25, 0.46, 0.45, 0.94],
              }}
              className="space-y-10"
            >
              {/* Hero */}
              <div className="relative text-center pt-12 pb-6 scanline-container">
                <FloatingOrbs />

                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[var(--btc-dim)] border border-[rgba(247,147,26,0.15)] glow-btc mb-6 animate-glow-pulse"
                >
                  <BitcoinLogo size={36} />
                  <div className="absolute inset-0 rounded-2xl bg-[#F7931A] blur-2xl opacity-10" />
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.5 }}
                  className="relative text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[var(--text-primary)] tracking-tight leading-tight"
                >
                  Decode Bitcoin
                  <br />
                  <span className="text-gradient-btc">Transactions</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="relative text-sm text-[var(--text-secondary)] max-w-lg mx-auto mt-5 leading-relaxed text-center"
                >
                  Parse raw transactions and blocks with full breakdowns of
                  scripts, fees, SegWit savings, and security warnings.
                </motion.p>
              </div>

              {/* Mode toggle */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="flex justify-center"
              >
                <div className="inline-flex gap-0.5 p-1 rounded-full glass border border-[var(--border-dim)]">
                  {(['transaction', 'block'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={`relative px-5 py-2 rounded-full text-[13px] font-medium transition-colors
                        ${mode === m ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'}`}
                    >
                      {mode === m && (
                        <motion.div
                          layoutId="mode-tab"
                          className="tab-pill-active-bg"
                          transition={{
                            type: 'spring',
                            bounce: 0.12,
                            duration: 0.4,
                          }}
                        />
                      )}
                      <span className="relative z-10 capitalize">{m}</span>
                    </button>
                  ))}
                </div>
              </motion.div>

              {/* Transaction input */}
              {mode === 'transaction' && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="relative group">
                    <div className="absolute -inset-px rounded-xl bg-gradient-to-b from-[rgba(247,147,26,0.1)] to-transparent opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder={SAMPLE_FIXTURE}
                      className="relative w-full h-64 p-5 rounded-xl glass border border-[var(--border-dim)] text-sm font-mono text-[var(--text-primary)] placeholder-[var(--text-ghost)] transition-all leading-relaxed focus:border-[var(--btc)] focus:shadow-[0_0_0_1px_var(--btc),0_0_30px_rgba(247,147,26,0.08)]"
                      spellCheck={false}
                    />
                    <div className="absolute top-3.5 right-4 text-[10px] font-mono text-[var(--text-muted)] tracking-wide">
                      FIXTURE JSON
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={analyzeTransaction}
                      disabled={!inputText.trim()}
                      className="relative flex items-center gap-2.5 px-7 py-2.5 rounded-xl text-[13px] font-semibold transition-all overflow-hidden
                        bg-gradient-to-r from-[#F7931A] to-[#f5a623] text-[var(--bg-void)] hover:brightness-110 active:scale-[0.97]
                        disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100
                        glow-btc-strong group"
                    >
                      <span className="relative z-10">Analyze</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="relative z-10 opacity-70"
                      >
                        <path
                          d="M3 8h10M9 4l4 4-4 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {/* Shimmer overlay */}
                      <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none overflow-hidden">
                        <span
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                          style={{ animation: 'shimmer-sweep 2s ease-in-out infinite' }}
                        />
                      </span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Block input */}
              {mode === 'block' && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      {
                        key: 'blk' as const,
                        label: 'Block file',
                        hint: 'blk*.dat',
                        placeholder: '/path/to/blk00000.dat',
                      },
                      {
                        key: 'rev' as const,
                        label: 'Undo file',
                        hint: 'rev*.dat',
                        placeholder: '/path/to/rev00000.dat',
                      },
                      {
                        key: 'xor' as const,
                        label: 'XOR key file',
                        hint: 'xor.dat',
                        placeholder: '/path/to/xor.dat',
                      },
                    ].map(({ key, label, hint, placeholder }) => (
                      <div key={key} className="group">
                        <label className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] mb-1.5">
                          {label}
                          <span className="text-[10px] font-mono text-[var(--text-ghost)]">
                            {hint}
                          </span>
                        </label>
                        <input
                          type="text"
                          value={blockFiles[key]}
                          onChange={(e) =>
                            setBlockFiles((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder={placeholder}
                          className="w-full px-4 py-2.5 rounded-xl glass border border-[var(--border-dim)] text-sm font-mono text-[var(--text-primary)] placeholder-[var(--text-ghost)] transition-all focus:border-[var(--btc)] focus:shadow-[0_0_0_1px_var(--btc),0_0_30px_rgba(247,147,26,0.08)]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={scanBlocks}
                      disabled={
                        !blockFiles.blk ||
                        !blockFiles.rev ||
                        !blockFiles.xor
                      }
                      className="relative flex items-center gap-2.5 px-7 py-2.5 rounded-xl text-[13px] font-semibold transition-all overflow-hidden
                        bg-gradient-to-r from-[#F7931A] to-[#f5a623] text-[var(--bg-void)] hover:brightness-110 active:scale-[0.97]
                        disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100
                        glow-btc-strong group"
                    >
                      <span className="relative z-10">Scan Blocks</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="relative z-10 opacity-70"
                      >
                        <path
                          d="M3 8h10M9 4l4 4-4 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none overflow-hidden">
                        <span
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                          style={{ animation: 'shimmer-sweep 2s ease-in-out infinite' }}
                        />
                      </span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Feature cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {[
                  {
                    title: 'Script Decoding',
                    desc: 'Parse raw hex into human-readable inputs, outputs, and witness data with full script disassembly.',
                    icon: (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="16 18 22 12 16 6" />
                        <polyline points="8 6 2 12 8 18" />
                      </svg>
                    ),
                  },
                  {
                    title: 'Fee & Weight',
                    desc: 'Calculate fees, fee rates, SegWit weight savings, and virtual byte breakdowns.',
                    icon: (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="1" x2="12" y2="23" />
                        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                      </svg>
                    ),
                  },
                  {
                    title: 'Risk Detection',
                    desc: 'Detect high fees, dust outputs, RBF signaling, timelocks, and unknown scripts.',
                    icon: (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    ),
                  },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.1, duration: 0.4 }}
                    whileHover={{ y: -2 }}
                    className="premium-card p-5 border-l-2 border-l-[var(--btc)] group"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="text-[var(--btc)] opacity-70 group-hover:opacity-100 transition-opacity">
                        {card.icon}
                      </div>
                      <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {card.title}
                      </h3>
                    </div>
                    <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
                      {card.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ---- LOADING ---- */}
          {view.type === 'loading' && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-36 space-y-6"
            >
              <div className="relative w-16 h-16">
                {/* Outer ring - counter rotating */}
                <div
                  className="absolute inset-0 rounded-full border border-[rgba(247,147,26,0.15)]"
                  style={{ animation: 'spin-reverse 3s linear infinite' }}
                >
                  <div className="absolute -top-0.5 left-1/2 w-1 h-1 rounded-full bg-[var(--btc)] opacity-40" />
                </div>
                {/* Main spinner */}
                <div className="absolute inset-1 rounded-full border-2 border-[var(--border-dim)]" />
                <div className="absolute inset-1 rounded-full border-2 border-transparent border-t-[var(--btc)] animate-spin" />
                {/* Center logo */}
                <div className="absolute inset-3 flex items-center justify-center">
                  <BitcoinLogo size={20} />
                </div>
                {/* Pulsing glow */}
                <div className="absolute inset-0 rounded-full bg-[#F7931A] blur-xl opacity-[0.06] animate-glow-pulse" />
              </div>
              <div className="text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  Analyzing...
                </p>
                <p className="text-[11px] text-[var(--text-ghost)] font-mono mt-1">
                  parsing transaction data
                </p>
              </div>
            </motion.div>
          )}

          {/* ---- TX RESULT ---- */}
          {view.type === 'tx-result' && (
            <motion.div
              key="tx-result"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              <TransactionView tx={view.data} onBack={resetView} btcPrice={btcPrice} />
            </motion.div>
          )}

          {/* ---- BLOCK LIST ---- */}
          {view.type === 'block-list' && (
            <motion.div
              key="block-list"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              <BlockListView
                blocks={view.blocks}
                loading={loadingBlockIndex}
                onSelectBlock={(index) =>
                  loadBlockDetail(index, view.files, view.blocks)
                }
                onBack={resetView}
              />
            </motion.div>
          )}

          {/* ---- BLOCK RESULT ---- */}
          {view.type === 'block-result' && (
            <motion.div
              key="block-result"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              <BlockView
                block={view.data}
                onBack={() =>
                  setView({
                    type: 'block-list',
                    blocks: view.blocks,
                    files: view.files,
                  })
                }
                btcPrice={btcPrice}
              />
            </motion.div>
          )}

          {/* ---- ERROR ---- */}
          {view.type === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center py-24 space-y-6"
            >
              <div className="premium-card p-8 text-center space-y-5 max-w-md">
                <div className="w-16 h-16 rounded-xl bg-[var(--red-dim)] border border-[rgba(251,113,133,0.2)] flex items-center justify-center mx-auto">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-[#fb7185]">
                    Analysis Failed
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] font-mono break-all">
                    {view.message}
                  </p>
                </div>
                <button
                  onClick={resetView}
                  className="px-6 py-2.5 rounded-xl text-[13px] font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-medium)] hover:bg-[var(--bg-overlay)] transition-colors"
                >
                  Try Again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer - gradient separator */}
      <footer className="mt-20">
        <div className="gradient-separator" />
        <div className="w-full px-6 sm:px-12 lg:px-[8%] xl:px-[12%] py-6">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="font-mono tracking-wide">CHAIN LENS</span>
            <span>Built by Yash Goel</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
