package main

import (
	"log"
	"net/http"
)

func main() {

	// Load server port and Prometheus URL from environment variables (with defaults).
	config := loadConfig()

	// Create a reusable Prometheus HTTP client.
	prometheusClient := NewPrometheusClient(config.PrometheusURL)

	// Create an HTTP request router.
	// the traffic controller that inspects incoming URLs and sends each request to the right handler function.
	mux := http.NewServeMux()

	// Register generic metrics endpoint.
	// When a request arrives at /api/metrics,Go executes metricsHandler with our Prometheus client.
	mux.HandleFunc("/api/metrics", metricsHandler(prometheusClient))

	// Register metrics endpoints with predefined PromQL queries.
	mux.HandleFunc("/api/metrics/cpu", predefinedMetricsHandler(prometheusClient, cpuQuery))
	mux.HandleFunc("/api/metrics/memory", predefinedMetricsHandler(prometheusClient, memoryQuery))
	mux.HandleFunc("/api/metrics/disk", predefinedMetricsHandler(prometheusClient, diskQuery))
	mux.HandleFunc("/api/metrics/cpu/history", cpuHistoryHandler(prometheusClient))

	// Start the HTTP server. Listen on the configured address and use our router.
	log.Printf("Monitoring service starting on %s", config.ServerAddr)

	// Listen on the configured address and route URL paths (like /api/metrics) using mux.
	// Wrap the router with CORS middleware before starting the HTTP server.
	// If the server fails to start or stops unexpectedly, log the error and exit the program.
	if err := http.ListenAndServe(config.ServerAddr, corsMiddleware(mux)); err != nil {
		log.Fatalf("Failed to start HTTP server: %v", err)
	}

}
