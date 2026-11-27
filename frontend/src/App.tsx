import { useState } from "react";
import "./App.css";
import AppLayout from "./components/layout/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import ServerManagementPage from "./pages/ServerManagementPage";
import keycloak from "./keycloak";

const App = () => {
  const [activePage, setActivePage] = useState<"overview" | "servers">(
    "overview",
  );
  const handleLogout = () => {
    void keycloak.logout({ redirectUri: window.location.origin });
  };

  return (
    <AppLayout
      activePage={activePage}
      onNavigate={setActivePage}
      onLogout={handleLogout}
    >
      {activePage === "overview" ? (
        <DashboardPage onServers={() => setActivePage("servers")} />
      ) : (
        <ServerManagementPage />
      )}
    </AppLayout>
  );
};

export default App;
