import type { Metric } from '../../shared/domain';

export function compare(metric: Metric, baseline?: number, optimized?: number) {
  if (baseline === undefined || optimized === undefined) return { label: 'N/A', direction: 'neutral' };
  const isQuality = metric.unit === '%';
  if (!isQuality && baseline === 0) return { label: 'N/A', direction: 'neutral' };
  const difference = optimized - baseline;
  const amount = isQuality ? difference : difference / baseline * 100;
  const rounded = Math.round(amount * 10) / 10;
  const direction = rounded === 0 ? 'neutral' : (metric.higher ? rounded > 0 : rounded < 0) ? 'better' : 'worse';
  return { label: `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${Math.abs(rounded).toFixed(1)}${isQuality ? ' pp' : '%'}`, direction };
}

export function formatMetric(value: number | undefined, metric: Metric) {
  if (value === undefined) return 'N/A';
  return `${Number.isInteger(value) ? value : value.toFixed(1)}${metric.unit === '%' ? '%' : ` ${metric.unit}`}`;
}
