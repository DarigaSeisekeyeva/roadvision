import { createSelector } from '@reduxjs/toolkit';
import { defectEntries } from '../../shared/domain';
import type { DefectType, Inspection } from '../../shared/domain';

export type AnalyticsFilters = { period: '7' | '30' | '90' | 'all'; model: string; defect: DefectType | '' };
export const defaultFilters: AnalyticsFilters = { period: '30', model: '', defect: '' };

function localDay(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function datePlus(base: Date, days: number) {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return date;
}

export function calculateAnalytics(inspections: Inspection[], filters: AnalyticsFilters, now: Date) {
  const dateStart = filters.period === 'all' ? '' : localDay(datePlus(now, 1 - Number(filters.period)));
  const dateEnd = localDay(now);
  const filtered = inspections.filter((item) =>
    localDay(new Date(item.createdAt)) <= dateEnd
    && (!dateStart || localDay(new Date(item.createdAt)) >= dateStart)
    && (!filters.model || item.model.id === filters.model)
    && (!filters.defect || item.defects.some((defect) => defect.type === filters.defect)),
  );
  const defects = filtered.flatMap((item) => item.defects.filter((defect) => !filters.defect || filters.defect === defect.type));
  const distribution = defectEntries.map(([id, info]) => ({ id, ...info, value: defects.filter((defect) => defect.type === id).length }));
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const dates = filtered.map((item) => localDay(new Date(item.createdAt)));
  const firstDate = dateStart || dates.reduce((earliest, day) => day < earliest ? day : earliest, dateEnd);
  const dayMs = 86_400_000;
  const endTime = Date.parse(dateEnd);
  const days = Math.round((endTime - Date.parse(firstDate)) / dayMs) + 1;
  const datesPerPoint = days <= 7 ? 1 : Math.ceil(days / 8);
  const dateAt = (offset: number) => new Date(endTime - offset * dayMs).toISOString().slice(0, 10);
  // Bucket from the right so today's count always belongs to the final point.
  const timeline = Array.from({ length: Math.ceil(days / datesPerPoint) }, (_, index) => ({
    date: dateAt(index * datesPerPoint),
    from: dateAt(Math.min(days - 1, (index + 1) * datesPerPoint - 1)),
    count: 0,
  }));
  for (const date of dates) {
    const offset = Math.round((endTime - Date.parse(date)) / dayMs);
    timeline[Math.floor(offset / datesPerPoint)].count++;
  }
  return {
    rows: filtered,
    total: filtered.length,
    defectCount: defects.length,
    confidence: average(defects.map((defect) => defect.confidence)),
    inference: average(filtered.map((item) => item.inferenceMs)),
    distribution,
    trend: timeline.reverse(),
  };
}

export const selectAnalytics = createSelector(
  [(rows: Inspection[]) => rows, (_: Inspection[], filters: AnalyticsFilters) => filters, (_: Inspection[], __: AnalyticsFilters, date: Date) => date],
  calculateAnalytics,
);
