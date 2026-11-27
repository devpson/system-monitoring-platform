package main

// Predefined PromQL queries used to retrieve system metrics.
const (
	// Calculate CPU usage percentage, excluding idle time.
	cpuQuery = `100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)`

	// Calculate memory usage percentage.
	memoryQuery = `(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100`

	// Calculate disk usage percentage for the root filesystem.
	diskQuery = `(1 - (node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"})) * 100`
)
