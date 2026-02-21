import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { analyzeTransaction } from '../../src/core/index';

const FIXTURES_DIR = join(__dirname, '..', '..', 'fixtures', 'transactions');

describe('analyzeTransaction integration', () => {
  it('should analyze tx_legacy_p2pkh fixture', () => {
    const fixture = JSON.parse(
      readFileSync(join(FIXTURES_DIR, 'tx_legacy_p2pkh.json'), 'utf8')
    );
    const result = analyzeTransaction(fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.segwit).toBe(false);
    expect(result.wtxid).toBeNull();
    expect(result.segwit_savings).toBeNull();
    expect(result.txid).toMatch(/^[0-9a-f]{64}$/);
    expect(result.fee_sats).toBe(result.total_input_sats - result.total_output_sats);
    expect(result.weight).toBe(result.size_bytes * 4); // non-segwit
    expect(result.vbytes).toBe(result.size_bytes); // non-segwit
  });

  it('should analyze multi_input_segwit fixture', () => {
    const fixture = JSON.parse(
      readFileSync(join(FIXTURES_DIR, 'multi_input_segwit.json'), 'utf8')
    );
    const result = analyzeTransaction(fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.segwit).toBe(true);
    expect(result.wtxid).not.toBeNull();
    expect(result.wtxid).toMatch(/^[0-9a-f]{64}$/);
    expect(result.segwit_savings).not.toBeNull();
    expect(result.fee_sats).toBe(result.total_input_sats - result.total_output_sats);
    expect(result.vbytes).toBe(Math.ceil(result.weight / 4));
  });

  it('should analyze prevouts_unordered fixture (unordered prevouts)', () => {
    const fixture = JSON.parse(
      readFileSync(join(FIXTURES_DIR, 'prevouts_unordered.json'), 'utf8')
    );
    const result = analyzeTransaction(fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.fee_sats).toBeGreaterThanOrEqual(0);
    expect(result.vin.length).toBeGreaterThan(0);
    expect(result.vout.length).toBeGreaterThan(0);
  });

  it('should analyze segwit_nested_scriptsig_empty_witness_item fixture', () => {
    const fixture = JSON.parse(
      readFileSync(join(FIXTURES_DIR, 'segwit_nested_scriptsig_empty_witness_item.json'), 'utf8')
    );
    const result = analyzeTransaction(fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.segwit).toBe(true);
    // Should have a vin with p2sh-p2wpkh type
    const hasNested = result.vin.some((v) => v.script_type === 'p2sh-p2wpkh');
    expect(hasNested).toBe(true);
  });

  it('should have correct warning consistency', () => {
    const fixture = JSON.parse(
      readFileSync(join(FIXTURES_DIR, 'multi_input_segwit.json'), 'utf8')
    );
    const result = analyzeTransaction(fixture);
    if (!result.ok) return;

    // RBF warning should match rbf_signaling flag
    const hasRbfWarning = result.warnings.some((w) => w.code === 'RBF_SIGNALING');
    expect(hasRbfWarning).toBe(result.rbf_signaling);

    // DUST check
    const hasDustOutput = result.vout.some(
      (v) => v.script_type !== 'op_return' && v.value_sats < 546
    );
    const hasDustWarning = result.warnings.some((w) => w.code === 'DUST_OUTPUT');
    expect(hasDustWarning).toBe(hasDustOutput);
  });

  it('should handle all transaction fixtures without crashing', () => {
    const fixtures = [
      'tx_legacy_p2pkh',
      'tx_legacy_p2sh_p2wsh',
      'tx_multi_input_legacy',
      'tx_segwit_p2wpkh_p2tr',
      'multi_input_segwit',
      'prevouts_unordered',
      'segwit_nested_scriptsig_empty_witness_item',
    ];

    for (const name of fixtures) {
      const fixture = JSON.parse(
        readFileSync(join(FIXTURES_DIR, `${name}.json`), 'utf8')
      );
      const result = analyzeTransaction(fixture);
      expect(result.ok).toBe(true);
    }
  });
});
