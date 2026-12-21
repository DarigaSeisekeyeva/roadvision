import { createContext, memo, useContext } from 'react';
import type { ComponentProps } from 'react';
import { ArrowUpRight, Check, FileImage } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dayLabel } from '../../shared/domain';
import type { Inspection } from '../../shared/domain';

export const HistorySearch = createContext<string | undefined>(undefined);

function InspectionLink({ inspectionId, ...props }: Omit<ComponentProps<typeof Link>, 'to' | 'state'> & {
  inspectionId: string;
}) {
  const historySearch = useContext(HistorySearch);
  return <Link to={`/inspections/${inspectionId}`} state={{ historySearch }} {...props} />;
}

export const InspectionRow = memo(function InspectionRow({ inspection, rowIndex }: { inspection: Inspection; rowIndex?: number }) {
  return <tr aria-rowindex={rowIndex}>
    <td><InspectionLink className="image-cell" inspectionId={inspection.id}>{inspection.imageUrl ? <img src={inspection.imageUrl} alt="" /> : <span><FileImage size={16} /></span>}<strong>{inspection.filename}</strong></InspectionLink></td>
    <td>{dayLabel(inspection.createdAt)}</td>
    <td><span className={`model-chip ${inspection.model.type === 'Optimized' ? 'optimized' : ''}`}>{inspection.model.name}</span></td>
    <td className="numeric">{inspection.defects.length}</td>
    <td><span className="complete"><Check size={13} strokeWidth={2.5} /> Completed</span></td>
    <td><InspectionLink className="icon-button table-open" inspectionId={inspection.id} aria-label={`Open ${inspection.filename}`}><ArrowUpRight size={17} /></InspectionLink></td>
  </tr>;
});

export function InspectionTableHeader({ virtual }: { virtual?: boolean }) {
  return <thead><tr aria-rowindex={virtual ? 1 : undefined}><th>Image</th><th>Date</th><th>Model</th><th>Defects</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>;
}

export function InspectionTable({ rows, historySearch }: { rows: Inspection[]; historySearch?: string }) {
  return <HistorySearch.Provider value={historySearch}>
    <div className="table-scroll"><table className="data-table">
      <InspectionTableHeader />
      <tbody>{rows.map((inspection) => <InspectionRow key={inspection.id} inspection={inspection} />)}</tbody>
    </table></div>
  </HistorySearch.Provider>;
}
