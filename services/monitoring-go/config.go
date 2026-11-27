package main

import (
	"os"
	"strings"
)

// Config holds the application's runtime settings.
type Config struct {
	ServerAddr      string
	PrometheusURL string
}

// loadConfig loads configuration from environment variables with fallback defaults.
func loadConfig() Config {
	return Config{
		ServerAddr:      getEnv("HTTP_ADDR", ":8082"),
		PrometheusURL: strings.TrimRight(getEnv("PROMETHEUS_URL", "http://localhost:9090"), "/"),
	}
}
 
// getEnv returns the environment variable value, or fallback if missing/empty.
func getEnv(envKey, fallback string) string {
	osEnv := os.Getenv(envKey);

	if osEnv != "" {
		return osEnv;
	}

	return fallback;
}