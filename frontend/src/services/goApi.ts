import type {
  CpuHistoryPoint,
  CpuHistoryResponse,
  PrometheusResponse,
  PrometheusTarget,
} from "../types/monitoring";

const GO_API_BASE_URL = "https://metrics.smp.test";

export const fetchNodeExporterTargets = async (): Promise<PrometheusTarget[]> => {
  const query = encodeURIComponent('up{job="node-exporter"}');
  const response = await fetch(`${GO_API_BASE_URL}/api/metrics?query=${query}`);

  if (!response.ok) {
    throw new Error(`Monitoring status request failed (${response.status})`);
  }

  const data = (await response.json()) as {
    data?: { result?: PrometheusTarget[] };
  };

  return data.data?.result ?? [];
};

// Request one metric from the Go API and return its numeric value.
export const fetchMetric = async (endpoint: string): Promise<number> => {
  // Send a GET request to the requested Go API endpoint.
  const response = await fetch(`${GO_API_BASE_URL}${endpoint}`);

  // Stop if the API responds with an HTTP error.
  if (!response.ok) {
    throw new Error(`Request failed: ${endpoint} (${response.status})`);
  }

  // Convert the response body from JSON into a JavaScript object.
  const data: PrometheusResponse = await response.json();

  // Prometheus stores the metric value at data.result[0].value[1].
  // The value is a string, so convert it to a number.
  const value = data.data.result?.[0]?.value?.[1];

  if (value === undefined) {
    throw new Error(`No metric value returned from ${endpoint}`);
  }

  // Convert to a number; `async` wraps it in a fulfilled Promise behind the scenes.
  return Number(value);
};

// Request historical CPU data from the Go API.
export const fetchCpuHistory = async (): Promise<CpuHistoryPoint[]> => {
  // Calculate the last one-hour time range in Unix seconds.
  const end = Math.floor(Date.now() / 1000);
  const start = end - 60 * 60;

  // Ask Prometheus for one CPU value every 60 seconds.
  const params = new URLSearchParams({
    start: String(start),
    end: String(end),
    step: "60s",
  });

  const response = await fetch(
    `${GO_API_BASE_URL}/api/metrics/cpu/history?${params}`,
  );
  if (!response.ok) {
    throw new Error(`CPU history request failed (${response.status})`);
  }
  const data: CpuHistoryResponse = await response.json();

  // Prometheus range queries return values as [timestamp, value] pairs.
  const values = data.data.result?.[0]?.values ?? [];

  // Convert Prometheus data into the format required by Recharts.
  return values.map(([timestamp, value]) => ({
    time: Number(timestamp) * 1000,
    cpu: Number(value),
  }));
};
