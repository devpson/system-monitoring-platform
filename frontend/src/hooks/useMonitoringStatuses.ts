import { useEffect, useState } from "react";
import { fetchNodeExporterTargets } from "../services/goApi";
import type { MonitoringStatus, PrometheusTarget, Server } from "../types/monitoring";

const UNKNOWN: MonitoringStatus = "Unknown";

const normalizeHost = (value: string) => {
  const withoutScheme = value.trim().toLowerCase().replace(/^https?:\/\//, "");
  const host = withoutScheme.split("/")[0];
  return host.replace(/:\d+$/, "").replace(/\.$/, "");
};

const resolveServerStatus = (
  server: Server,
  targets: PrometheusTarget[],
): MonitoringStatus => {
  const serverHosts = new Set(
    [server.hostname, server.ipAddress]
      .filter(Boolean)
      .map(normalizeHost),
  );
  const target = targets.find((item) => {
    const instance = item.metric?.instance;
    return instance ? serverHosts.has(normalizeHost(instance)) : false;
  });

  if (!target) return UNKNOWN;
  if (target.value?.[1] === "1") return "Online";
  if (target.value?.[1] === "0") return "Offline";
  return UNKNOWN;
};

export const useMonitoringStatuses = (servers: Server[]) => {
  const [statuses, setStatuses] = useState<Record<number, MonitoringStatus>>({});

  useEffect(() => {
    let active = true;

    const loadStatuses = async () => {
      try {
        const targets = await fetchNodeExporterTargets();
        if (!active) return;
        setStatuses(
          Object.fromEntries(
            servers.map((server) => [
              server.id,
              resolveServerStatus(server, targets),
            ]),
          ),
        );
      } catch {
        if (!active) return;
        setStatuses(
          Object.fromEntries(servers.map((server) => [server.id, UNKNOWN])),
        );
      }
    };

    void loadStatuses();
    const intervalId = window.setInterval(() => void loadStatuses(), 15000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [servers]);

  return statuses;
};
