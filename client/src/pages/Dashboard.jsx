import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/formatters';
import FilterBar from '../components/FilterBar';
import IncidentModal from '../components/IncidentModal';
import IncidentTable from '../components/IncidentTable';
import Navbar from '../components/Navbar';
import StatsGrid from '../components/StatsGrid';

const initialStats = { total: 0, open: 0, investigating: 0, resolved: 0, criticalActive: 0, mttrMinutes: 0, bySeverity: {} };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalIncident, setModalIncident] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const filters = useMemo(() => ({
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
    ...(severity ? { severity } : {})
  }), [debouncedSearch, status, severity]);

  const refresh = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [listResponse, statsResponse] = await Promise.all([
        api.get('/incidents', { params: filters }),
        api.get('/incidents/stats')
      ]);
      setIncidents(listResponse.data.data);
      setStats(statsResponse.data.data);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load incident data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timeout);
  }, [toast]);

  const saveIncident = async (payload) => {
    if (modalIncident?._id) {
      await api.patch(`/incidents/${modalIncident._id}`, payload);
      setToast(payload.status === 'Resolved' && modalIncident.status !== 'Resolved' ? 'Incident resolved successfully.' : 'Incident updated successfully.');
    } else {
      await api.post('/incidents', payload);
      setToast('Incident reported successfully.');
    }
    setModalOpen(false);
    setModalIncident(null);
    await refresh();
  };

  const changeStatus = async (incident, nextStatus) => {
    if (incident.status === nextStatus) return;
    try {
      await api.patch(`/incidents/${incident._id}`, { status: nextStatus });
      setToast(nextStatus === 'Resolved' ? 'Incident resolved successfully.' : 'Incident status updated.');
      await refresh();
    } catch (requestError) {
      setToast(getErrorMessage(requestError, 'Unable to update incident status.'));
      await refresh();
    }
  };

  const deleteIncident = async (incident) => {
    if (!window.confirm(`Delete "${incident.title}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/incidents/${incident._id}`);
      setToast('Incident deleted.');
      await refresh();
    } catch (requestError) {
      setToast(getErrorMessage(requestError, 'Unable to delete incident.'));
    }
  };

  const openCreate = () => { setModalIncident(null); setModalOpen(true); };
  const openEdit = (incident) => { setModalIncident(incident); setModalOpen(true); };
  const closeModal = useCallback(() => { setModalOpen(false); setModalIncident(null); }, []);
  const resetFilters = () => { setSearch(''); setDebouncedSearch(''); setStatus(''); setSeverity(''); };

  return (
    <main className="dashboard-shell">
      <div className="dashboard-glow" />
      <div className="dashboard-container">
        <Navbar user={user} onReport={openCreate} onLogout={logout} />
        <section className="page-heading">
          <div><p className="eyebrow"><span className="live-pulse" /> LIVE INCIDENT OVERVIEW</p><h1>Operations dashboard</h1><p className="page-subtitle">A clear view of service health and active incidents across your cloud.</p></div>
          <button className="button button-quiet refresh-button" onClick={() => refresh(true)} disabled={refreshing} aria-label="Refresh dashboard"><RefreshCw size={16} className={refreshing ? 'spin' : ''} /><span>Refresh</span></button>
        </section>
        {error && <div className="error-banner page-error" role="alert">{error}</div>}
        <StatsGrid stats={stats} />
        <section className="incident-section">
          <div className="section-heading"><div><div className="section-title"><h2>Incidents</h2><span className="count-pill">{stats.total || 0}</span></div><p>Track, triage, and resolve service disruptions.</p></div><div className="section-live"><Activity size={15} /><span>Updated just now</span></div></div>
          <FilterBar search={search} onSearch={setSearch} status={status} onStatus={setStatus} severity={severity} onSeverity={setSeverity} onReset={resetFilters} hasFilters={Boolean(search || status || severity)} />
          <IncidentTable incidents={incidents} loading={loading} onStatusChange={changeStatus} onEdit={openEdit} onDelete={deleteIncident} />
        </section>
        <footer className="dashboard-footer"><span>PulseWatch <span className="footer-divider">/</span> Incident response workspace</span><span><span className="online-dot" /> All systems operational</span></footer>
      </div>
      {modalOpen && <IncidentModal incident={modalIncident} onClose={closeModal} onSave={saveIncident} />}
      {toast && <div className="toast-message" role="status"><span className="toast-check">✓</span>{toast}</div>}
    </main>
  );
}
