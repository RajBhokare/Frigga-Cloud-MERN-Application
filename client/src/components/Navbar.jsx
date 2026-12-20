import { Activity, LogOut, Plus } from 'lucide-react';

export default function Navbar({ user, onReport, onLogout }) {
  return (
    <header className="topbar">
      <a className="brand-lockup" href="/" aria-label="PulseWatch home">
        <div className="brand-mark"><Activity size={20} strokeWidth={2.5} /></div>
        <span>pulse<span className="brand-accent">watch</span></span>
      </a>
      <div className="topbar-actions">
        <div className="user-chip"><span className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'E'}</span><span>{user?.name || 'Engineer'}</span></div>
        <button className="button button-primary report-button" onClick={onReport}><Plus size={17} /> Report Incident</button>
        <button className="button button-quiet logout-button" onClick={onLogout} aria-label="Log out"><LogOut size={17} /><span>Logout</span></button>
      </div>
    </header>
  );
}
