import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { formatPricePerMillion, formatPriceTooltip, pickerLabel } from '../utils/pickerLabel';

const priced = (promptPerMillion: number, completionPerMillion: number, timeVarying = false) => ({
  name: 'OpenAI: GPT-6.2 Sol Pro',
  pricing: { promptPerMillion, completionPerMillion, timeVarying },
});

describe('formatPricePerMillion', () => {
  it('uses two decimals at ordinary prices', () => {
    assert.equal(formatPricePerMillion(0.15), '0.15');
    assert.equal(formatPricePerMillion(10), '10.00');
  });

  it('never rounds a sub-cent price to 0.00', () => {
    assert.equal(formatPricePerMillion(0.0027), '0.0027');
    assert.notEqual(formatPricePerMillion(0.0027), '0.00');
  });
});

describe('pickerLabel', () => {
  it('appends the price to the name', () => {
    assert.equal(pickerLabel(priced(0.15, 0.6)), 'OpenAI: GPT-6.2 Sol Pro · $0.15/$0.60');
  });

  it('marks a model whose price can vary', () => {
    assert.equal(pickerLabel(priced(2, 10, true)), 'OpenAI: GPT-6.2 Sol Pro · $2.00/$10.00±');
  });

  it('leaves a free model unlabelled rather than showing $0.00', () => {
    assert.equal(pickerLabel(priced(0, 0)), 'OpenAI: GPT-6.2 Sol Pro');
  });

  it('survives a model with no pricing object at all', () => {
    assert.equal(pickerLabel({ name: 'Free Models Router', pricing: undefined }), 'Free Models Router');
  });

  it('keeps a cheap model from looking free', () => {
    const label = pickerLabel(priced(0.0027, 0.011));
    assert.ok(label.includes('$0.0027'), label);
    assert.ok(!label.includes('$0.00/'), label);
  });

  it('still labels a model that only prices completion', () => {
    assert.equal(pickerLabel(priced(0, 4.4)), 'OpenAI: GPT-6.2 Sol Pro · $0.00/$4.40');
  });
});

describe('formatPriceTooltip', () => {
  it('gives the price in full, since the label can truncate', () => {
    const t = formatPriceTooltip({ promptPerMillion: 2, completionPerMillion: 10 });
    assert.equal(t, 'Price: $2.00/M input, $10.00/M output');
  });

  it('says so when the price varies', () => {
    const t = formatPriceTooltip({ promptPerMillion: 2, completionPerMillion: 10, timeVarying: true });
    assert.ok(t.includes('varies'), t);
  });

  it('is empty for a free or unpriced model', () => {
    assert.equal(formatPriceTooltip({ promptPerMillion: 0, completionPerMillion: 0 }), '');
    assert.equal(formatPriceTooltip(undefined), '');
  });
});
