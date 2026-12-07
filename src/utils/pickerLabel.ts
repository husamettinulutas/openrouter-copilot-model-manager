import type { ProcessedModel } from '../types/models';

/**
 * Price per million tokens, at a precision that never rounds a real price to $0.00.
 *
 * The panel already formats this way (`fmtPrice`), so the two surfaces agree. Two decimals would
 * render any model under $0.005/M as "$0.00", and a model that looks free is worse than no price.
 */
export function formatPricePerMillion(perMillion: number): string {
  if (!Number.isFinite(perMillion) || perMillion <= 0) {
    return '0.00';
  }
  return perMillion < 0.01 ? perMillion.toFixed(4) : perMillion.toFixed(2);
}

/**
 * Picker label = model name plus the catalogue price.
 *
 * `name` is the field VS Code renders in the picker row and the only extension-controlled text there
 * (plus `tooltip` and `detail`), so the price has to ride on it. Routing uses `id`, so this cannot
 * affect dispatch. Free and unpriced models get no suffix rather than "$0.00/$0.00", and a missing
 * `pricing` object must not throw - an exception inside provideLanguageModelChatInformation blanks
 * the entire model list.
 *
 * `±` means the headline price is not the only tier that applies: the model carries
 * `pricing.overrides`, which covers time windows and prompt-token thresholds alike. That is a
 * different question from `variablePricing` (a router whose price cannot be known), so the two
 * flags stay separate.
 */
export function pickerLabel(
  model: Pick<ProcessedModel, 'name'> & { pricing?: ProcessedModel['pricing'] }
): string {
  const prompt = model.pricing?.promptPerMillion ?? 0;
  const completion = model.pricing?.completionPerMillion ?? 0;

  if (prompt <= 0 && completion <= 0) {
    return model.name;
  }

  const price = ` · $${formatPricePerMillion(prompt)}/$${formatPricePerMillion(completion)}`;
  return model.name + price + (model.pricing?.tiered ? '±' : '');
}

/** Hover text for the same row, so the price is still readable when the label truncates. */
export function formatPriceTooltip(pricing: ProcessedModel['pricing'] | undefined): string {
  const prompt = pricing?.promptPerMillion ?? 0;
  const completion = pricing?.completionPerMillion ?? 0;
  if (prompt <= 0 && completion <= 0) {
    return '';
  }
  const base = `Price: $${formatPricePerMillion(prompt)}/M input, $${formatPricePerMillion(completion)}/M output`;
  return pricing?.tiered ? `${base} (varies - see the model page)` : base;
}
