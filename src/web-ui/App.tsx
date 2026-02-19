import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TransactionReport, BlockReport, ErrorReport } from './types';
import { TransactionView } from './components/TransactionView';
import { BlockView } from './components/BlockView';

type Mode = 'transaction' | 'block';
type ViewState =
  | { type: 'input' }
  | { type: 'loading' }
  | { type: 'tx-result'; data: TransactionReport }
  | { type: 'block-result'; data: BlockReport }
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

function BitcoinLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="16" fill="#F7931A" />
      <path
        d="M22.5 14.2c.3-2-1.2-3.1-3.3-3.8l.7-2.7-1.6-.4-.6 2.6c-.4-.1-.9-.2-1.3-.3l.7-2.6-1.7-.4-.7 2.7c-.4-.1-.7-.2-1-.3l-2.3-.6-.4 1.7s1.2.3 1.2.3c.7.2.8.6.8 1l-.8 3.2c0 .1.1.1.1.1l-.1 0-1.2 4.7c-.1.2-.3.6-.8.4 0 0-1.2-.3-1.2-.3l-.8 1.9 2.2.5c.4.1.8.2 1.2.3l-.7 2.8 1.6.4.7-2.7c.4.1.9.2 1.3.3l-.7 2.7 1.7.4.7-2.8c2.8.5 4.9.3 5.8-2.2.7-2 0-3.2-1.5-3.9 1.1-.3 1.9-1 2.1-2.5zm-3.7 5.2c-.5 2-3.9.9-5 .7l.9-3.6c1.1.3 4.7.8 4.1 2.9zm.5-5.3c-.5 1.8-3.3.9-4.2.7l.8-3.3c.9.2 3.9.7 3.4 2.6z"
        fill="white"
      />
    </svg>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>('transaction');
  const [view, setView] = useState<ViewState>({ type: 'input' });
  const [inputText, setInputText] = useState('');
  const [blockFiles, setBlockFiles] = useState({ blk: '', rev: '', xor: '' });

  const analyzeTransaction = useCallback(async () => {
    if (!inputText.trim()) return;
    setView({ type: 'loading' });

    try {
      let fixtureData: unknown;
      try {
        fixtureData = JSON.parse(inputText);
      } catch {
        setView({ type: 'error', message: 'Invalid JSON. Please check your input and try again.' });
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
        const err = result as ErrorReport;
        setView({ type: 'error', message: `${err.error.code}: ${err.error.message}` });
      }
    } catch (err) {
      setView({ type: 'error', message: `Network error: ${err instanceof Error ? err.message : 'Failed to connect to server'}` });
    }
  }, [inputText]);

  const analyzeBlock = useCallback(async () => {
    if (!blockFiles.blk || !blockFiles.rev || !blockFiles.xor) return;
    setView({ type: 'loading' });

    try {
      const response = await fetch('/api/analyze-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blockFiles),
      });

      const result = await response.json();

      if (result.ok) {
        setView({ type: 'block-result', data: result as BlockReport });
      } else {
        const err = result as ErrorReport;
        setView({ type: 'error', message: `${err.error.code}: ${err.error.message}` });
      }
    } catch (err) {
      setView({ type: 'error', message: `Network error: ${err instanceof Error ? err.message : 'Failed to connect to server'}` });
    }
  }, [blockFiles]);

  const resetView = useCallback(() => {
    setView({ type: 'input' });
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] bg-grid">
      {/* Navigation bar */}
      <nav className="sticky top-0 z-50 border-b border-[#1a1a1a] bg-[#0a0a0a]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <button
              onClick={resetView}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <BitcoinLogo />
              <div>
                <h1 className="text-sm font-bold text-[#e5e5e5] tracking-tight leading-none">Chain Lens</h1>
                <p className="text-[10px] text-[#525252] leading-none mt-0.5">Bitcoin Transaction Analyzer</p>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <a
                href="https://github.com/yashhzd"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#525252] hover:text-[#F7931A] transition-colors px-3 py-1.5 rounded-lg hover:bg-[#141414]"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {/* Input view */}
          {view.type === 'input' && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              {/* Hero */}
              <div className="text-center space-y-4 pt-8 pb-4">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[rgba(247,147,26,0.1)] border border-[rgba(247,147,26,0.2)] glow-accent mb-4"
                >
                  <BitcoinLogo />
                </motion.div>
                <h1 className="text-3xl font-bold text-[#e5e5e5] tracking-tight">
                  Analyze Bitcoin Transactions
                </h1>
                <p className="text-sm text-[#737373] max-w-lg mx-auto">
                  Decode raw transactions with detailed breakdowns of inputs, outputs,
                  scripts, fees, SegWit savings, and security warnings.
                </p>
              </div>

              {/* Mode tabs */}
              <div className="flex justify-center">
                <div className="inline-flex gap-1 p-1 rounded-xl bg-[#111111] border border-[#1a1a1a]">
                  <button
                    onClick={() => setMode('transaction')}
                    className={`relative px-5 py-2 rounded-lg text-sm font-medium transition-colors
                      ${mode === 'transaction' ? 'text-[#e5e5e5]' : 'text-[#525252] hover:text-[#737373]'}`}
                  >
                    {mode === 'transaction' && (
                      <motion.div
                        layoutId="mode-tab"
                        className="absolute inset-0 rounded-lg bg-[#1a1a1a] border border-[#262626]"
                        transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                      />
                    )}
                    <span className="relative z-10">Transaction</span>
                  </button>
                  <button
                    onClick={() => setMode('block')}
                    className={`relative px-5 py-2 rounded-lg text-sm font-medium transition-colors
                      ${mode === 'block' ? 'text-[#e5e5e5]' : 'text-[#525252] hover:text-[#737373]'}`}
                  >
                    {mode === 'block' && (
                      <motion.div
                        layoutId="mode-tab"
                        className="absolute inset-0 rounded-lg bg-[#1a1a1a] border border-[#262626]"
                        transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                      />
                    )}
                    <span className="relative z-10">Block</span>
                  </button>
                </div>
              </div>

              {/* Transaction input */}
              {mode === 'transaction' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-4"
                >
                  <div className="relative">
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder={SAMPLE_FIXTURE}
                      className="w-full h-64 p-4 rounded-xl bg-[#141414] border border-[#1a1a1a] text-sm font-mono text-[#e5e5e5] placeholder-[#333] focus:border-[#F7931A] focus:ring-1 focus:ring-[#F7931A] transition-all"
                      spellCheck={false}
                    />
                    <div className="absolute top-3 right-3 text-[10px] text-[#333]">
                      Paste fixture JSON
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={analyzeTransaction}
                      disabled={!inputText.trim()}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all
                        bg-[#F7931A] text-[#0a0a0a] hover:bg-[#e6830f] active:scale-95
                        disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-[#F7931A] disabled:active:scale-100
                        glow-accent-strong"
                    >
                      Analyze Transaction
                      <span>{'\u2192'}</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Block input */}
              {mode === 'block' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { key: 'blk' as const, label: 'Block file (blk*.dat)', placeholder: '/path/to/blk00000.dat' },
                      { key: 'rev' as const, label: 'Undo file (rev*.dat)', placeholder: '/path/to/rev00000.dat' },
                      { key: 'xor' as const, label: 'XOR key file (xor.dat)', placeholder: '/path/to/xor.dat' },
                    ].map(({ key, label, placeholder }) => (
                      <div key={key}>
                        <label className="block text-xs text-[#737373] mb-1.5">{label}</label>
                        <input
                          type="text"
                          value={blockFiles[key]}
                          onChange={(e) => setBlockFiles(prev => ({ ...prev, [key]: e.target.value }))}
                          placeholder={placeholder}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-[#1a1a1a] text-sm font-mono text-[#e5e5e5] placeholder-[#333] focus:border-[#F7931A] focus:ring-1 focus:ring-[#F7931A] focus:outline-none transition-all"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={analyzeBlock}
                      disabled={!blockFiles.blk || !blockFiles.rev || !blockFiles.xor}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all
                        bg-[#F7931A] text-[#0a0a0a] hover:bg-[#e6830f] active:scale-95
                        disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-[#F7931A] disabled:active:scale-100
                        glow-accent-strong"
                    >
                      Analyze Block
                      <span>{'\u2192'}</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Info cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                {[
                  { title: 'Transaction Decoding', desc: 'Parse raw hex into human-readable inputs, outputs, scripts, and witness data.' },
                  { title: 'Fee & Weight Analysis', desc: 'Calculate fees, fee rates, SegWit savings, and weight breakdowns.' },
                  { title: 'Security Warnings', desc: 'Detect high fees, dust outputs, RBF signaling, and unknown scripts.' },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.1 }}
                    className="p-5 rounded-xl bg-[#141414] border border-[#1a1a1a] hover:border-[#262626] transition-colors"
                  >
                    <h3 className="text-sm font-semibold text-[#e5e5e5] mb-2">{card.title}</h3>
                    <p className="text-xs text-[#737373] leading-relaxed">{card.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Loading */}
          {view.type === 'loading' && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-32 space-y-4"
            >
              <div className="relative w-12 h-12">
                <div className="absolute inset-0 rounded-full border-2 border-[#1a1a1a]" />
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#F7931A] animate-spin" />
              </div>
              <p className="text-sm text-[#525252]">Analyzing...</p>
            </motion.div>
          )}

          {/* Transaction result */}
          {view.type === 'tx-result' && (
            <motion.div
              key="tx-result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <TransactionView tx={view.data} onBack={resetView} />
            </motion.div>
          )}

          {/* Block result */}
          {view.type === 'block-result' && (
            <motion.div
              key="block-result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <BlockView block={view.data} onBack={resetView} />
            </motion.div>
          )}

          {/* Error */}
          {view.type === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center py-20 space-y-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] flex items-center justify-center">
                <span className="text-2xl text-[#ef4444]">{'\u2717'}</span>
              </div>
              <div className="text-center space-y-2 max-w-md">
                <h3 className="text-lg font-semibold text-[#ef4444]">Analysis Failed</h3>
                <p className="text-sm text-[#737373] font-mono break-all">{view.message}</p>
              </div>
              <button
                onClick={resetView}
                className="px-6 py-2.5 rounded-xl text-sm font-medium text-[#e5e5e5] bg-[#1a1a1a] border border-[#262626] hover:bg-[#222222] transition-colors"
              >
                Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1a1a1a] mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between text-[10px] text-[#333]">
            <span>Chain Lens - Bitcoin Transaction Analyzer</span>
            <span>Built by Yash Goel</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
