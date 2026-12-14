import { ArrowUpRight, Check, FileImage } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dayLabel } from '../../shared/domain';
import type { Inspection } from '../../shared/domain';

export function InspectionTable({ rows, historySearch }: { rows: Inspection[]; historySearch?: string }) {
  return <div className="table-scroll"><table className="data-table">
    <thead><tr><th>Image</th><th>Date</th><th>Model</th><th>Defects</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
    <tbody>{rows.map((inspection) => <tr key={inspection.id}>
      <td><Link className="image-cell" to={`/inspections/${inspection.id}`} state={{ historySearch }}>{inspection.imageUrl ? <img src={inspection.imageUrl} alt="" /> : <span><FileImage size={16} /></span>}<strong>{inspection.filename}</strong></Link></td>
      <td>{dayLabel(inspection.createdAt)}</td>
      <td><span className={`model-chip ${inspection.model.type === 'Optimized' ? 'optimized' : ''}`}>{inspection.model.name}</span></td>
      <td className="numeric">{inspection.defects.length}</td>
      <td><span className="complete"><Check size={13} strokeWidth={2.5} /> Completed</span></td>
      <td><Link className="icon-button table-open" to={`/inspections/${inspection.id}`} state={{ historySearch }} aria-label={`Open ${inspection.filename}`}><ArrowUpRight size={17} /></Link></td>
    </tr>)}</tbody>
  </table></div>;
}
