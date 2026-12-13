import { describe, expect, it } from 'vitest';
import { calculateAnalytics, defaultFilters } from '../src/features/analytics/selectors';
import { compare } from '../src/features/model-performance/metrics';
import { metricSpecs } from '../src/shared/domain';
import type { Inspection, Model } from '../src/shared/domain';

const model: Model = { id: 'baseline', name: 'Baseline CNN', version: '1', size: 25, type: 'Baseline', description: 'Reference' };
const now = new Date(2026, 11, 14, 16);
const sample: Inspection = {
  id: '1', filename: 'road.jpg', model, createdAt: new Date(2026, 11, 14, 10).toISOString(), inferenceMs: 120,
  defects: [{ id: 'a', type: 'pothole', confidence: 0.9 }, { id: 'b', type: 'alligator', confidence: 0.7 }],
};

describe('Dashboard aggregates', () => {
  it('applies period, model and defect filtering to totals, activity and confidence', () => {
    const older = { ...sample, id: '2', createdAt: new Date(2026, 10, 1).toISOString() };
    const otherModel = { ...sample, id: '3', model: { ...model, id: 'optimized' } };
    const result = calculateAnalytics([sample, older, otherModel], { period: '7', model: 'baseline', defect: 'pothole' }, now);
    expect(result.rows.map((item) => item.id)).toEqual(['1']);
    expect(result.defectCount).toBe(1);
    expect(result.confidence).toBe(0.9);
    expect(result.inference).toBe(120);
    expect(result.trend.reduce((sum, point) => sum + point.count, 0)).toBe(1);
    expect(result.distribution.find((entry) => entry.id === 'alligator')?.value).toBe(0);
  });
  it('keeps zero-defect inspections and distinguishes unavailable averages', () => {
    const zero = calculateAnalytics([{ ...sample, defects: [] }], defaultFilters, now);
    expect(zero.total).toBe(1);
    expect(zero.defectCount).toBe(0);
    expect(zero.confidence).toBeNull();
    expect(calculateAnalytics([], defaultFilters, now).inference).toBeNull();
  });
});

describe('Benchmark differences', () => {
  const quality = metricSpecs[0];
  const latency = metricSpecs[3];
  it('interprets lower latency as better and lower quality as worse', () => {
    expect(compare(quality, 91, 89)).toEqual({ label: '−2.0 pp', direction: 'worse' });
    expect(compare(latency, 100, 50)).toEqual({ label: '−50.0%', direction: 'better' });
  });
  it('handles unavailable and zero baseline resources', () => {
    expect(compare(latency, 0, 50).label).toBe('N/A');
    expect(compare(quality, undefined, 50).label).toBe('N/A');
  });
});
