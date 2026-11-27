import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchCpuHistory, fetchMetric } from "../services/goApi";
import { getServers } from "../services/springApi";
import type { CpuHistoryPoint, Metrics, Server } from "../types/monitoring";
import MetricCard from "../components/ui/MetricCard";
import { useMonitoringStatuses } from "../hooks/useMonitoringStatuses";

const DashboardPage = ({ onServers }: { onServers: () => void }) => {
  // Keep the latest metric values in React state.
  // Updating this state causes React to refresh the displayed values.
  const [metrics, setMetrics] = useState<Metrics>({
    cpu: 0,
    memory: 0,
    disk: 0,
  });
  // Store historical CPU values for the line chart.
  const [cpuHistory, setCpuHistory] = useState<CpuHistoryPoint[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [servers, setServers] = useState<Server[]>([]);
  const [serversLoading, setServersLoading] = useState(true);
  const [error, setError] = useState("");
  const monitoringStatuses = useMonitoringStatuses(servers);

  useEffect(() => {
    // Fetch all three metrics together instead of waiting for each one.
    const loadMetrics = async () => {
      try {
        setError("");
        const [cpu, memory, disk] = await Promise.all([
          fetchMetric("/api/metrics/cpu"),
          fetchMetric("/api/metrics/memory"),
          fetchMetric("/api/metrics/disk"),
        ]);
        // Save the new values; React will re-render the metric cards.
        setMetrics({ cpu, memory, disk });
      } catch (error) {
        // Show a readable message if a request fails.
        setError(
          error instanceof Error ? error.message : "could not load metrics",
        );
      }
    };
    // Load metrics immediately when the dashboard first appears.
    void loadMetrics();
    // Refresh the values every 15 seconds.
    const intervalId = setInterval(loadMetrics, 15000);
    // Stop the timer when the component is unmounted.
    // This prevents an unnecessary interval from continuing to run.
    return () => clearInterval(intervalId);
  }, []);

  // Load historical CPU data and refresh it every 15 seconds.
  useEffect(() => {
    const loadCpuHistory = async () => {
      try {
        setHistoryError("");
        setCpuHistory(await fetchCpuHistory());
      } catch (error) {
        setHistoryError(
          error instanceof Error ? error.message : "Could not load CPU history",
        );
      }
    };
    // Load historical data immediately.
    void loadCpuHistory();
    // Refresh the historical chart every 15 seconds.
    const intervalId = setInterval(loadCpuHistory, 15000);
    // Stop the timer when the component is unmounted.
    return () => clearInterval(intervalId);
  }, []);

  // Load the server list from Spring Boot when the dashboard first mounts.
  useEffect(() => {
    void getServers()
      .then(setServers)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Could not load server"),
      )
      .finally(() => setServersLoading(false));
  }, []);

  return (
    <>
      {error && <p className="error-message">{error}</p>}
      <header className="page-header">
        <div>
          <p className="eyebrow">MONITORING</p>
          <h2>Dashboard</h2>
          <p className="page-description">
            Overview of your server health and performance.
          </p>
        </div>
        <div>
          <span className="demo-badge live-badge">
            Live metrics
            <span className="live-dot" aria-hidden="true" />
          </span>
        </div>
      </header>
      <section className="metrics-grid" aria-label="System metrics">
        <MetricCard
          title="CPU Usage"
          value={`${metrics.cpu.toFixed(1)}%`}
          description="Current CPU utilization"
        />
        <MetricCard
          title="Memory Usage"
          value={`${metrics.memory.toFixed(1)}%`}
          description="Memory currently in use"
        />
        <MetricCard
          title="Disk Usage"
          value={`${metrics.disk.toFixed(1)}%`}
          description="Storage currently in use"
        />
      </section>
      <section className="content-grid">
        <article className="panel">
          <div className="panel-header">
            <h3>CPU Usage</h3>
            <span className="panel-period">Last 1 hour</span>
          </div>
          {historyError ? (
            <div className="chart-placeholder">
              <p>Could not load CPU history</p>
              <span>{historyError}</span>
            </div>
          ) : cpuHistory.length === 0 ? (
            <div className="chart-placeholder">
              <p>Loading CPU history...</p>
            </div>
          ) : (
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={cpuHistory}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="time"
                    tickFormatter={(value) =>
                      new Date(value).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    }
                  />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip
                    labelFormatter={(value) =>
                      new Date(Number(value)).toLocaleString()
                    }
                    formatter={(value) => [
                      `${Number(value).toFixed(1)}%`,
                      "CPU Usage",
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="cpu"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
        <article className="panel server-panel">
          <div className="panel-header">
            <h3>Servers</h3>
            <button className="text-button" type="button" onClick={onServers}>
              View all
            </button>
          </div>
          {serversLoading ? (
            <p className="empty-state">Loading servers…</p>
          ) : servers.length === 0 ? (
            <p className="empty-state">No servers registered</p>
          ) : (
            <div className="dashboard-server-list">
              {servers.map((server) => {
                const status = monitoringStatuses[server.id] ?? "Unknown";
                return (
                  <div className="server-row" key={server.id}>
                    <div>
                      <p className="server-name">{server.name}</p>
                      <p className="server-address">
                        {server.ipAddress || server.hostname}
                      </p>
                    </div>
                    <span
                      className={`status-badge status-${status.toLowerCase()}`}
                    >
                      {status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>
    </>
  );
};

export default DashboardPage;
