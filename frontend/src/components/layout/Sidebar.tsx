type SidebarProps = {
  activePage: "overview" | "servers";
  onNavigate: (page: "overview" | "servers") => void;
  onLogout: () => void;
};

const Sidebar = ({ activePage, onNavigate, onLogout }: SidebarProps) => (
  <aside className="sidebar">
    <div className="sidebar-brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none">
          <rect x="3.25" y="3.25" width="13.5" height="13.5" rx="3" />
          <path d="m6.5 10 2.2 2.2 4.8-5" />
        </svg>
      </span>
      <h1 className="brand">Monitoring Platform</h1>
    </div>
    <nav className="navigation">
      <button
        className={`nav-link ${activePage === "overview" ? "active" : ""}`}
        onClick={() => onNavigate("overview")}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="5" height="5" rx="1" />
          <rect x="12" y="3" width="5" height="5" rx="1" />
          <rect x="3" y="12" width="5" height="5" rx="1" />
          <rect x="12" y="12" width="5" height="5" rx="1" />
        </svg>
        Overview
      </button>
      <button
        className={`nav-link ${activePage === "servers" ? "active" : ""}`}
        onClick={() => onNavigate("servers")}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="14" height="5" rx="1" />
          <rect x="3" y="12" width="14" height="5" rx="1" />
          <path d="M6 5.5h.01M6 14.5h.01" />
        </svg>
        Servers
      </button>
      <a className="nav-link external-nav-link" href="https://grafana.smp.test" target="_blank" rel="noreferrer">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 16.5 7.2 12l3 2.3 6.8-8" />
          <path d="M12.7 6.3H17v4.3M3 3.5v13h14" />
        </svg>
        <span>Grafana</span>
        <span className="external-badge">External</span>
      </a>
    </nav>
    <div className="sidebar-bottom">
      <p className="sidebar-footer">Monitoring Platform</p>
      <button className="logout-button" type="button" onClick={onLogout}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2.5v8" />
          <path d="M7.2 5.2a7 7 0 1 0 9.6 0" />
        </svg>
        Logout
      </button>
    </div>
  </aside>
);

export default Sidebar;
