export function satsToUsd(sats: number, btcPriceUsd: number): string {
  const usd = (sats / 100_000_000) * btcPriceUsd;
  if (usd < 0.01) return '~$<0.01';
  return `~$${usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function fetchBtcPrice(): Promise<number | null> {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.bitcoin?.usd ?? null;
  } catch {
    return null;
  }
}

export function formatSats(sats: number, btcPriceUsd?: number | null): string {
  let base: string;
  if (sats >= 100_000_000) {
    const btc = sats / 100_000_000;
    base = `${btc.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })} BTC`;
  } else {
    base = `${sats.toLocaleString()} sats`;
  }
  if (btcPriceUsd) {
    return `${base} (${satsToUsd(sats, btcPriceUsd)})`;
  }
  return base;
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
    p2pkh:        { bg: 'rgba(96, 165, 250, 0.12)',  text: '#60a5fa', border: 'rgba(96, 165, 250, 0.25)' },
    p2sh:         { bg: 'rgba(168, 85, 247, 0.12)',   text: '#a855f7', border: 'rgba(168, 85, 247, 0.25)' },
    'p2sh-p2wpkh':{ bg: 'rgba(192, 132, 252, 0.12)',  text: '#c084fc', border: 'rgba(192, 132, 252, 0.25)' },
    'p2sh-p2wsh': { bg: 'rgba(45, 212, 191, 0.12)',   text: '#2dd4bf', border: 'rgba(45, 212, 191, 0.25)' },
    p2wpkh:       { bg: 'rgba(52, 211, 153, 0.12)',   text: '#34d399', border: 'rgba(52, 211, 153, 0.25)' },
    p2wsh:        { bg: 'rgba(45, 212, 191, 0.12)',   text: '#2dd4bf', border: 'rgba(45, 212, 191, 0.25)' },
    p2tr:         { bg: 'rgba(247, 147, 26, 0.12)',   text: '#F7931A', border: 'rgba(247, 147, 26, 0.25)' },
    op_return:    { bg: 'rgba(251, 113, 133, 0.12)',   text: '#fb7185', border: 'rgba(251, 113, 133, 0.25)' },
    unknown:      { bg: 'rgba(148, 148, 168, 0.12)',   text: '#9898ad', border: 'rgba(148, 148, 168, 0.25)' },
  };
  return colors[type] || colors.unknown;
}

export function warningMeta(code: string): { icon: string; color: string; bgColor: string; label: string; description: string } {
  const meta: Record<string, { icon: string; color: string; bgColor: string; label: string; description: string }> = {
    HIGH_FEE: {
      icon: '\u26A0',
      color: '#F7931A',
      bgColor: 'rgba(247, 147, 26, 0.08)',
      label: 'High Fee',
      description: 'This transaction pays a fee rate above 100 sat/vB, which is significantly higher than typical. This may indicate urgency or an overpayment.',
    },
    DUST_OUTPUT: {
      icon: '\u26AB',
      color: '#fb7185',
      bgColor: 'rgba(251, 113, 133, 0.08)',
      label: 'Dust Output',
      description: 'One or more outputs are below 546 satoshis, making them uneconomical to spend. These are often considered "dust" and may be rejected by nodes.',
    },
    UNKNOWN_OUTPUT_SCRIPT: {
      icon: '?',
      color: '#9898ad',
      bgColor: 'rgba(148, 148, 168, 0.08)',
      label: 'Unknown Script Type',
      description: 'An output uses a non-standard script type that could not be classified. This may indicate a custom or experimental script.',
    },
    RBF_SIGNALING: {
      icon: '\u21BB',
      color: '#fbbf24',
      bgColor: 'rgba(251, 191, 36, 0.08)',
      label: 'RBF Enabled',
      description: 'This transaction signals Replace-By-Fee (RBF), meaning it can be replaced with a higher-fee version before confirmation.',
    },
  };
  return meta[code] || {
    icon: '\u2139',
    color: '#9898ad',
    bgColor: 'rgba(148, 148, 168, 0.08)',
    label: code,
    description: `Warning: ${code}`,
  };
}
