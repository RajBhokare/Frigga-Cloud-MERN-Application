import { AlertCircle, ArrowUpRight, Pencil, Server, Trash2 } from 'lucide-react';
import { formatDate, resolutionDuration } from '../utils/formatters';

export default function IncidentTable({ incidents, loading, onStatusChange, onEdit, onDelete }) {
  if (loading) {
    return <section className="table-state glass-card"><div className="loader" /><span>Loading incidents…</span></section>;
  }
  if (!incidents.length) {
    return <section className="table-state empty-state glass-card"><div className="empty-icon"><AlertCircle size={23} /></div><h3>No incidents found</h3><p>Try adjusting your filters or report a new incident.</p></section>;
  }

  return (
    <section className="incident-list glass-card">
      <div className="incident-table-wrap">
        <table className="incident-table">
          <thead><tr><th>Incident</th><th>Service</th><th>Severity</th><th>Status</th><th>Reported</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident._id}>
                <td className="incident-title-cell">
                  <div className="incident-title">{incident.title}</div>
                  {incident.rootCauseNote && <div className="root-cause-preview" title={incident.rootCauseNote}>Root cause: {incident.rootCauseNote}</div>}
                </td>
                <td><span className="service-tag"><Server size={13} />{incident.serviceName}</span></td>
                <td><span className={`badge severity-${incident.severity?.toLowerCase()}`}>{incident.severity}</span></td>
                <td>
                  <select className={`status-select status-${incident.status?.toLowerCase()}`} value={incident.status} onChange={(event) => onStatusChange(incident, event.target.value)} aria-label={`Change status for ${incident.title}`}>
                    <option>Open</option><option>Investigating</option><option>Resolved</option>
                  </select>
                </td>
                <td><div className="reported-time">{formatDate(incident.createdAt)}</div>{incident.status === 'Resolved' && incident.resolvedAt && <div className="resolution-time">{resolutionDuration(incident.createdAt, incident.resolvedAt)}</div>}</td>
                <td>
                  <div className="row-actions">
                    <button className="icon-button" aria-label={`Edit ${incident.title}`} onClick={() => onEdit(incident)}><Pencil size={15} /></button>
                    <button className="icon-button danger-icon" aria-label={`Delete ${incident.title}`} onClick={() => onDelete(incident)}><Trash2 size={15} /></button>
                    <ArrowUpRight className="row-indicator" size={14} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-footer"><span>{incidents.length} incident{incidents.length === 1 ? '' : 's'} displayed</span><span><span className="online-dot" /> Live operations</span></div>
    </section>
  );
}
