import { Activity, AlertTriangle, CheckCircle2, Clock3, Layers3 } from 'lucide-react';
import { formatDuration } from '../utils/formatters';

export default function StatsGrid({ stats }) {
  const openInvestigating = (stats.open || 0) + (stats.investigating || 0);
  const items = [
    { label: 'Total Incidents', value: stats.total || 0, icon: Layers3, tone: 'violet', note: 'Across all services' },
    { label: 'Active Critical', value: stats.criticalActive || 0, icon: AlertTriangle, tone: 'red', note: 'Requires attention', pulse: stats.criticalActive > 0 },
    { label: 'Open / Investigating', value: openInvestigating, icon: Activity, tone: 'blue', note: `${stats.open || 0} open · ${stats.investigating || 0} investigating` },
    { label: 'Avg MTTR', value: formatDuration(stats.mttrMinutes || 0), icon: Clock3, tone: 'green', note: 'Mean time to resolution' }
  ];

  return (
    <section className="stats-grid" aria-label="Incident metrics">
      {items.map(({ label, value, icon: Icon, tone, note, pulse }) => (
        <article className={`stat-card glass-card tone-${tone}`} key={label}>
          <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div>
          <div className={`stat-value ${pulse ? 'critical-pulse' : ''}`}>{value}</div>
          <div className="stat-note">{note}</div>
        </article>
      ))}
    </section>
  );
}
