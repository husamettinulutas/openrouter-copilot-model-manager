import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { shouldRefreshCatalogue } from '../utils/refreshSchedule';

const MINUTE = 60_000;
const NOW = 1_800_000_000_000;

describe('shouldRefreshCatalogue', () => {
  it('does nothing when the interval is 0 (the default is off)', () => {
    const meta = { lastUpdated: NOW - 62 * 60 * MINUTE, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 0, NOW), false);
  });

  it('treats a negative or non-finite interval as disabled', () => {
    const meta = { lastUpdated: 0, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, -5, NOW), false);
    assert.equal(shouldRefreshCatalogue(meta, Number.NaN, NOW), false);
  });

  it('refreshes when the cache was never written', () => {
    assert.equal(shouldRefreshCatalogue(undefined, 60, NOW), true);
  });

  it('refreshes once the interval has elapsed', () => {
    const meta = { lastUpdated: NOW - 61 * MINUTE, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW), true);
  });

  it('waits while the cache is younger than the interval', () => {
    const meta = { lastUpdated: NOW - 59 * MINUTE, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW), false);
  });

  it('is due at exactly the interval, not only after it', () => {
    const meta = { lastUpdated: NOW - 60 * MINUTE, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW), true);
  });

  it('honours the 1..1440 minute range the setting allows', () => {
    const meta = { lastUpdated: NOW - 30 * MINUTE, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 1, NOW), true);
    assert.equal(shouldRefreshCatalogue(meta, 1440, NOW), false);
    assert.equal(shouldRefreshCatalogue(meta, 1440, NOW + 1411 * MINUTE), true);
  });

  it('ignores a cache timestamp that is not a number', () => {
    const meta = { lastUpdated: Number.NaN, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW), true);
  });

  it('refreshes a cache written by an older schema', () => {
    const meta = { lastUpdated: NOW - 1 * MINUTE, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW, '3'), true);
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW, '2'), false);
  });

  it('refetches an outdated cache once even when the schedule is off', () => {
    // loadFromDisk discards an old-schema cache, so with the default 0 the picker would stay empty
    // after an upgrade unless the version mismatch alone forces one fetch.
    const old = { lastUpdated: NOW, modelCount: 1, version: '2' };
    assert.equal(shouldRefreshCatalogue(old, 0, NOW, '3'), true);
    const current = { lastUpdated: NOW, modelCount: 1, version: '3' };
    assert.equal(shouldRefreshCatalogue(current, 0, NOW, '3'), false);
  });

  it('refreshes when the timestamp is in the future', () => {
    const meta = { lastUpdated: NOW + 60 * MINUTE, modelCount: 1, version: '3' };
    assert.equal(shouldRefreshCatalogue(meta, 60, NOW), true);
  });

  it('clamps an out-of-range interval instead of trusting it', () => {
    const meta = { lastUpdated: NOW - 2000 * MINUTE, modelCount: 1, version: '3' };
    // 5000 minutes is not a legal setting; it must behave like the 1440 maximum.
    assert.equal(shouldRefreshCatalogue(meta, 5000, NOW), true);
  });
});
