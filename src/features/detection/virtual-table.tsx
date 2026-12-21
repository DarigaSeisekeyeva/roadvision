import { useCallback, useLayoutEffect, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Inspection } from '../../shared/domain';
import { HistorySearch, InspectionRow, InspectionTableHeader } from './table';

// Matches the data-table cell height. Scroll margin accounts for the sticky header.
const rowHeight = () => 52;
const headerHeight = 34;

function SpacerRow({ height }: { height: number }) {
  return height > 0 ? <tr aria-hidden="true" className="table-spacer">
    <td colSpan={6} style={{ height }} />
  </tr> : null;
}

export function VirtualInspectionTable({ rows, historySearch }: { rows: Inspection[]; historySearch?: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const getScrollElement = useCallback(() => viewport.current, []);
  const getItemKey = useCallback((index: number) => rows[index].id, [rows]);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement,
    getItemKey,
    estimateSize: rowHeight,
    overscan: 8,
    scrollMargin: headerHeight,
  });

  useLayoutEffect(() => {
    virtualizer.scrollToOffset(0);
  }, [rows, virtualizer]);

  const items = virtualizer.getVirtualItems();
  const first = items[0];
  const last = items.at(-1);
  const top = first ? first.start - headerHeight : 0;
  const bottom = last ? virtualizer.getTotalSize() - (last.end - headerHeight) : 0;

  return <HistorySearch.Provider value={historySearch}>
    <div className="table-scroll virtual-history" ref={viewport} tabIndex={0} role="region" aria-label="Inspection history rows">
      <table className="data-table" aria-rowcount={rows.length + 1}>
        <InspectionTableHeader virtual />
        <tbody>
          <SpacerRow height={top} />
          {items.map((item) => <InspectionRow key={item.key} inspection={rows[item.index]} rowIndex={item.index + 2} />)}
          <SpacerRow height={bottom} />
        </tbody>
      </table>
    </div>
  </HistorySearch.Provider>;
}
