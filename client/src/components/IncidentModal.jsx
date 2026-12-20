import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { getErrorMessage } from '../utils/formatters';

const emptyForm = { title: '', serviceName: '', severity: 'Medium', status: 'Open', description: '', rootCauseNote: '' };

export default function IncidentModal({ incident, onClose, onSave }) {
  const [form, setForm] = useState(() => incident ? { ...emptyForm, ...incident } : emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.classList.remove('modal-open');
    };
  }, [onClose]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.title.trim() || !form.serviceName.trim() || !form.description.trim()) {
      setError('Title, service name, and description are required.');
      return;
    }
    if (form.title.trim().length > 120 || form.serviceName.trim().length > 60 || form.description.trim().length > 1000) {
      setError('Title, service name, or description exceeds the allowed length.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        serviceName: form.serviceName.trim(),
        severity: form.severity,
        status: form.status,
        description: form.description.trim(),
        rootCauseNote: form.rootCauseNote.trim()
      });
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Unable to save this incident.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="incident-modal glass-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={dialogRef}>
        <div className="modal-header">
          <div><p className="eyebrow">{incident ? 'INCIDENT MANAGEMENT' : 'NEW REPORT'}</p><h2 id="modal-title">{incident ? 'Edit incident' : 'Report an incident'}</h2></div>
          <button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
        </div>
        {error && <div className="error-banner" role="alert"><AlertTriangle size={16} />{error}</div>}
        <form className="modal-form" onSubmit={submit}>
          <label className="field-label">Incident title <span className="required-mark">*</span>
            <input maxLength={120} value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="e.g. Elevated API error rate" autoFocus />
          </label>
          <div className="form-row">
            <label className="field-label">Service name <span className="required-mark">*</span>
              <input maxLength={60} value={form.serviceName} onChange={(event) => update('serviceName', event.target.value)} placeholder="e.g. Auth API" />
            </label>
            <label className="field-label">Severity
              <select value={form.severity} onChange={(event) => update('severity', event.target.value)}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            </label>
          </div>
          <label className="field-label">Status
            <select value={form.status} onChange={(event) => update('status', event.target.value)}>
              <option>Open</option><option>Investigating</option><option>Resolved</option>
            </select>
          </label>
          <label className="field-label">Description <span className="required-mark">*</span>
            <textarea maxLength={1000} rows={4} value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Describe the impact and symptoms…" />
          </label>
          <label className="field-label">Root cause note
            <textarea rows={2} value={form.rootCauseNote} onChange={(event) => update('rootCauseNote', event.target.value)} placeholder="Optional investigation notes…" />
          </label>
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving…' : incident ? 'Save changes' : 'Create incident'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
