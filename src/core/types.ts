export interface Prevout {
  txid: string;
  vout: number;
  value_sats: number;
  script_pubkey_hex: string;
}

export interface FixtureInput {
  network: string;
  raw_tx: string;
  prevouts: Prevout[];
}

export interface ParsedInput {
  txid: string;
  vout: number;
  sequence: number;
  script_sig: Buffer;
  witness: Buffer[];
}

export interface ParsedOutput {
  value: bigint;
  script_pubkey: Buffer;
}

export interface ParsedTransaction {
  version: number;
  inputs: ParsedInput[];
  outputs: ParsedOutput[];
  locktime: number;
  segwit: boolean;
  raw: Buffer;
  rawNoWitness: Buffer;
  // Pre-computed fields for block mode (avoids storing large raw buffers)
  txidHash?: Buffer;   // sha256d(rawNoWitness) - 32 bytes, internal byte order
  wtxidHash?: Buffer;  // sha256d(raw) for segwit - 32 bytes, internal byte order
  totalSize?: number;  // raw.length
  baseSize?: number;   // rawNoWitness.length
}

export interface RelativeTimelock {
  enabled: boolean;
  type?: 'blocks' | 'time';
  value?: number;
}

export interface VinReport {
  txid: string;
  vout: number;
  sequence: number;
  script_sig_hex: string;
  script_asm: string;
  witness: string[];
  script_type: string;
  address: string | null;
  prevout: {
    value_sats: number;
    script_pubkey_hex: string;
  };
  relative_timelock: RelativeTimelock;
  witness_script_asm?: string;
}

export interface VoutReport {
  n: number;
  value_sats: number;
  script_pubkey_hex: string;
  script_asm: string;
  script_type: string;
  address: string | null;
  op_return_data_hex?: string;
  op_return_data_utf8?: string | null;
  op_return_protocol?: string;
}

export interface SegwitSavings {
  witness_bytes: number;
  non_witness_bytes: number;
  total_bytes: number;
  weight_actual: number;
  weight_if_legacy: number;
  savings_pct: number;
}

export interface Warning {
  code: string;
}

export interface TransactionReport {
  ok: true;
  network: string;
  segwit: boolean;
  txid: string;
  wtxid: string | null;
  version: number;
  locktime: number;
  size_bytes: number;
  weight: number;
  vbytes: number;
  total_input_sats: number;
  total_output_sats: number;
  fee_sats: number;
  fee_rate_sat_vb: number;
  rbf_signaling: boolean;
  locktime_type: string;
  locktime_value: number;
  segwit_savings: SegwitSavings | null;
  vin: VinReport[];
  vout: VoutReport[];
  warnings: Warning[];
}

export interface ErrorReport {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export interface BlockHeader {
  version: number;
  prev_block_hash: string;
  merkle_root: string;
  merkle_root_valid: boolean;
  timestamp: number;
  bits: string;
  nonce: number;
  block_hash: string;
}

export interface CoinbaseInfo {
  bip34_height: number;
  coinbase_script_hex: string;
  total_output_sats: number;
}

export interface BlockStats {
  total_fees_sats: number;
  total_weight: number;
  avg_fee_rate_sat_vb: number;
  script_type_summary: Record<string, number>;
}

export interface BlockReport {
  ok: true;
  mode: 'block';
  block_header: BlockHeader;
  tx_count: number;
  coinbase: CoinbaseInfo;
  transactions: TransactionReport[];
  block_stats: BlockStats;
}
