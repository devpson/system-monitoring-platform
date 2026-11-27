import type { ReactNode } from "react";
import Sidebar from "./Sidebar";

type AppLayoutProps = {
  activePage: "overview" | "servers";
  onNavigate: (page: "overview" | "servers") => void;
  onLogout: () => void;
  children: ReactNode;
};

const AppLayout = ({ activePage, onNavigate, onLogout, children }: AppLayoutProps) => (
  <div className="app">
    <Sidebar activePage={activePage} onNavigate={onNavigate} onLogout={onLogout} />
    <main className="main-content">{children}</main>
  </div>
);

export default AppLayout;
