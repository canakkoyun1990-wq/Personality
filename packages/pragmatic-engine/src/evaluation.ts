export interface MultiLabelMetrics {
  precision: number;
  recall: number;
  f1: number;
}

export function setMetrics(predicted: Iterable<string>, gold: Iterable<string>): MultiLabelMetrics {
  const p = new Set(predicted);
  const g = new Set(gold);
  const tp = [...p].filter((x) => g.has(x)).length;
  const precision = p.size === 0 ? (g.size === 0 ? 1 : 0) : tp / p.size;
  const recall = g.size === 0 ? (p.size === 0 ? 1 : 0) : tp / g.size;
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { precision, recall, f1 };
}

export function accuracy<T>(predicted: T[], gold: T[]): number {
  if (predicted.length !== gold.length) throw new Error('Predicted and gold arrays must have the same length.');
  if (gold.length === 0) return 1;
  return predicted.filter((v, i) => Object.is(v, gold[i])).length / gold.length;
}
