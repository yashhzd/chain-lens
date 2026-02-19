export function formatSats(sats: number): string {
  if (sats >= 100_000_000) {
    const btc = sats / 100_000_000;
    return `${btc.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })} BTC`;
  }
  return `${sats.toLocaleString()} sats`;
}

export function shortenTxid(txid: string, chars = 8): string {
  if (txid.length <= chars * 2 + 3) return txid;
  return `${txid.slice(0, chars)}...${txid.slice(-chars)}`;
}

export function shortenAddress(address: string, chars = 10): string {
  if (!address || address.length <= chars * 2 + 3) return address || 'N/A';
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function formatTimestamp(unix: number): string {
  const date = new Date(unix * 1000);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatWeight(weight: number): string {
  return `${weight.toLocaleString()} WU`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }
  return `${bytes} bytes`;
}

export function pctString(pct: number): string {
  return `${pct.toFixed(1)}%`;
}

export function scriptTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    p2pkh: 'P2PKH',
    p2sh: 'P2SH',
    'p2sh-p2wpkh': 'P2SH-P2WPKH',
    'p2sh-p2wsh': 'P2SH-P2WSH',
    p2wpkh: 'P2WPKH',
    p2wsh: 'P2WSH',
    p2tr: 'P2TR',
    op_return: 'OP_RETURN',
    unknown: 'Unknown',
  };
  return labels[type] || type.toUpperCase();
}

export function scriptTypeColor(type: string): { bg: string; text: string; border: string } {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    p2pkh: { bg: 'rgba(96, 165, 250, 0.15)', text: '#60a5fa', border: 'rgba(96, 165, 250, 0.3)' },
    p2sh: { bg: 'rgba(168, 85, 247, 0.15)', text: '#a855f7', border: 'rgba(168, 85, 247, 0.3)' },
    'p2sh-p2wpkh': { bg: 'rgba(168, 85, 247, 0.15)', text: '#a855f7', border: 'rgba(168, 85, 247, 0.3)' },
    'p2sh-p2wsh': { bg: 'rgba(20, 184, 166, 0.15)', text: '#14b8a6', border: 'rgba(20, 184, 166, 0.3)' },
    p2wpkh: { bg: 'rgba(34, 197, 94, 0.15)', text: '#22c55e', border: 'rgba(34, 197, 94, 0.3)' },
    p2wsh: { bg: 'rgba(20, 184, 166, 0.15)', text: '#14b8a6', border: 'rgba(20, 184, 166, 0.3)' },
    p2tr: { bg: 'rgba(247, 147, 26, 0.15)', text: '#F7931A', border: 'rgba(247, 147, 26, 0.3)' },
    op_return: { bg: 'rgba(239, 68, 68, 0.15)', text: '#ef4444', border: 'rgba(239, 68, 68, 0.3)' },
    unknown: { bg: 'rgba(115, 115, 115, 0.15)', text: '#737373', border: 'rgba(115, 115, 115, 0.3)' },
  };
  return colors[type] || colors.unknown;
}

export function warningMeta(code: string): { icon: string; color: string; bgColor: string; label: string; description: string } {
  const meta: Record<string, { icon: string; color: string; bgColor: string; label: string; description: string }> = {
    HIGH_FEE: {
      icon: '\u26A0',
      color: '#F7931A',
      bgColor: 'rgba(247, 147, 26, 0.1)',
      label: 'High Fee',
      description: 'This transaction pays a fee rate above 100 sat/vB, which is significantly higher than typical. This may indicate urgency or an overpayment.',
    },
    DUST_OUTPUT: {
      icon: '\u26AB',
      color: '#ef4444',
      bgColor: 'rgba(239, 68, 68, 0.1)',
      label: 'Dust Output',
      description: 'One or more outputs are below 546 satoshis, making them uneconomical to spend. These are often considered "dust" and may be rejected by nodes.',
    },
    UNKNOWN_OUTPUT_SCRIPT: {
      icon: '?',
      color: '#737373',
      bgColor: 'rgba(115, 115, 115, 0.1)',
      label: 'Unknown Script Type',
      description: 'An output uses a non-standard script type that could not be classified. This may indicate a custom or experimental script.',
    },
    RBF_SIGNALING: {
      icon: '\u21BB',
      color: '#eab308',
      bgColor: 'rgba(234, 179, 8, 0.1)',
      label: 'RBF Enabled',
      description: 'This transaction signals Replace-By-Fee (RBF), meaning it can be replaced with a higher-fee version before confirmation.',
    },
  };
  return meta[code] || {
    icon: '\u2139',
    color: '#737373',
    bgColor: 'rgba(115, 115, 115, 0.1)',
    label: code,
    description: `Warning: ${code}`,
  };
}
