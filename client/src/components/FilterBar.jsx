import { Search, RotateCcw, SlidersHorizontal } from 'lucide-react';

export default function FilterBar({ search, onSearch, status, onStatus, severity, onSeverity, onReset, hasFilters }) {
  return (
    <section className="filter-bar glass-card" aria-label="Incident filters">
      <div className="filter-title"><SlidersHorizontal size={17} /><span>Filter incidents</span></div>
      <label className="search-field">
        <Search size={17} />
        <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search title, service, description…" aria-label="Search incidents" />
      </label>
      <label className="select-field"><span className="sr-only">Status</span>
        <select value={status} onChange={(event) => onStatus(event.target.value)}>
          <option value="">All statuses</option>
          <option>Open</option><option>Investigating</option><option>Resolved</option>
        </select>
      </label>
      <label className="select-field"><span className="sr-only">Severity</span>
        <select value={severity} onChange={(event) => onSeverity(event.target.value)}>
          <option value="">All severities</option>
          <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
        </select>
      </label>
      <button className="button button-quiet reset-button" onClick={onReset} disabled={!hasFilters}><RotateCcw size={15} /> Reset</button>
    </section>
  );
}
