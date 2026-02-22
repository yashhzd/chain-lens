import React, { useState, useRef, useEffect } from 'react';

const GLOSSARY: Record<string, string> = {
  'Input': 'A reference to a previous transaction output being spent',
  'Output': 'A new unspent transaction output (UTXO) created by this transaction',
  'Fee': 'The difference between total inputs and outputs, paid to miners as an incentive',
  'vbytes': 'Virtual bytes - a size measurement that gives a 75% discount to SegWit witness data',
  'SegWit': 'Segregated Witness - a protocol upgrade that separates signature data from transactions',
  'UTXO': 'Unspent Transaction Output - a discrete unit of bitcoin available to be spent',
  'Taproot': 'A Bitcoin upgrade (P2TR) enabling more efficient and private smart contracts',
  'RBF': 'Replace-By-Fee - allows replacing an unconfirmed transaction with a higher fee version',
  'Locktime': 'A constraint preventing a transaction from being mined before a certain block or time',
  'Witness': 'Signature and script data segregated from the main transaction in SegWit format',
  'Weight': 'Transaction size in weight units (WU). 1 vbyte = 4 weight units.',
  'Merkle Root': 'A hash that cryptographically commits to all transactions in a block',
  'OP_RETURN': 'A script opcode that marks an output as provably unspendable, used for data embedding',
  'P2PKH': 'Pay to Public Key Hash - the original Bitcoin address format (starts with 1)',
  'P2SH': 'Pay to Script Hash - allows sending to a hash of a script (starts with 3)',
  'P2WPKH': 'Pay to Witness Public Key Hash - native SegWit address (starts with bc1q)',
  'P2WSH': 'Pay to Witness Script Hash - native SegWit script hash address',
  'P2TR': 'Pay to Taproot - the newest address format using Schnorr signatures (starts with bc1p)',
  'Dust': 'An output so small it costs more in fees to spend than it is worth',
};

interface TooltipProps {
  term: string;
  children?: React.ReactNode;
}

export function Tooltip({ term, children }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<'top' | 'bottom'>('top');
  const triggerRef = useRef<HTMLSpanElement>(null);
  const definition = GLOSSARY[term];

  useEffect(() => {
    if (visible && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition(rect.top < 120 ? 'bottom' : 'top');
    }
  }, [visible]);

  if (!definition) {
    return <span>{children || term}</span>;
  }

  return (
    <span
      ref={triggerRef}
      className="relative inline-flex items-center cursor-help"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      <span className="border-b border-dashed border-[var(--text-ghost)] hover:border-[var(--btc)] transition-colors">
        {children || term}
      </span>
      {visible && (
        <span
          className={`absolute z-50 w-64 px-3 py-2.5 text-[11px] leading-relaxed rounded-xl border pointer-events-none
            bg-[var(--bg-overlay)]/90 backdrop-blur-md border-[var(--border-medium)] text-[var(--text-secondary)] shadow-2xl
            ${position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'}
            left-1/2 -translate-x-1/2`}
        >
          <span className="font-semibold text-[var(--text-primary)] text-xs">{term}</span>
          <br />
          <span className="mt-1 block">{definition}</span>
        </span>
      )}
    </span>
  );
}
