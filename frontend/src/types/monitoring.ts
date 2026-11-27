export type Server = {
  id: number;
  name: string;
  hostname: string;
  ipAddress: string;
  operatingSystem: string | null;
  status: string;
  createdAt?: string;
};

export type MonitoringStatus = "Online" | "Offline" | "Unknown";

export type PrometheusTarget = {
  metric?: { instance?: string; job?: string };
  value?: [number | string, string];
};

export type ServerForm = Omit<Server, "id" | "status" | "createdAt">;

export type MetricCardProps = {
  title: string;
  value: string;
  description: string;
};

export type PrometheusResponse = {
  status: string;
  data: { result?: Array<{ value?: [number | string, string] }> };
};

// Prometheus range-query response contains multiple timestamp/value pairs.
export type CpuHistoryResponse = {
  status: string;
  data: { result?: Array<{ values?: Array<[number | string, string]> }> };
};

export type CpuHistoryPoint = { time: number; cpu: number };
export type Metrics = { cpu: number; memory: number; disk: number };
