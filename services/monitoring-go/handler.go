package main

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
)

/*
In Go's net/http, type HandlerFunc func(w ResponseWriter, r *Request)
metricsHandler injects the reusable PrometheusClient into an HTTP handler
that processes incoming metric requests and writes back JSON responses.
*/
func metricsHandler(pc *PrometheusClient) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {

		// Allow only GET requests for this read-only metrics endpoint.
		if r.Method != http.MethodGet {
			// Tell the client which method this endpoint accepts.
			w.Header().Set("Allow", http.MethodGet)

			// Return 405 because the requested HTTP method is not supported.
			writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}

		// Extract the PromQL query from the URL. Example: /api/metrics?query=up
		// Get the "query" parameter from the URL and trim outer whitespace so blank inputs are caught.
		query := strings.TrimSpace(r.URL.Query().Get("query"))

		if query == "" {
			writeJSONError(w, http.StatusBadRequest, "missing PromQL query")
			return
		}

		// Execute the PromQL query using our Prometheus client.
		// Pass the request context so cancellation propagates.
		result, err := pc.Query(r.Context(), query)

		// Prometheus communication or query failure.
		if err != nil {
			log.Printf("Prometheus query failed: %v", err)

			writeJSONError(
				w,
				http.StatusBadGateway,
				"failed to retrieve metrics from Prometheus",
			)
			return
		}

		// Return the Prometheus JSON response if successful.
		writeJSONResponse(w, http.StatusOK, result)
	}
}

// predefinedMetricsHandler creates an HTTP handler
// for a predefined Prometheus query.
func predefinedMetricsHandler(pc *PrometheusClient, query string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {

		// Allow only GET requests for this read-only metrics endpoint.
		if r.Method != http.MethodGet {
			// Tell the client which method this endpoint accepts.
			w.Header().Set("Allow", http.MethodGet)

			// Return 405 because the requested HTTP method is not supported.
			writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}

		// Execute the predefined PromQL query.
		result, err := pc.Query(r.Context(), query)

		if err != nil {
			log.Printf("Prometheus query failed: %v", err)

			writeJSONError(
				w,
				http.StatusBadGateway,
				"failed to retrieve metrics from Prometheus",
			)

			return
		}

		// Return the Prometheus JSON response if successful.
		writeJSONResponse(w, http.StatusOK, result)
	}
}


// Return CPU usage history for the requested time range.
func cpuHistoryHandler(pc *PrometheusClient) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			w.Header().Set("Allow", http.MethodGet)
			writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}

		// Retrieve the requested time range from the URL.
		// Default to the last hour if no parameters are provided.
		end := time.Now()
		start := end.Add(-1 * time.Hour)
		step := "60s"

		queryParams := r.URL.Query()

		startParam := queryParams.Get("start")
		endParam := queryParams.Get("end")
		stepParam := queryParams.Get("step")

		// Convert Unix timestamps from the frontend into Go time values.
		if startParam != "" && endParam != "" {
			startUnix, err := strconv.ParseInt(startParam, 10, 64)
			if err != nil {
				writeJSONError(w, http.StatusBadRequest, "invalid start timestamp")
				return
			}

			endUnix, err := strconv.ParseInt(endParam, 10, 64)
			if err != nil {
				writeJSONError(w, http.StatusBadRequest, "invalid end timestamp")
				return
			}

			start = time.Unix(startUnix, 0)
			end = time.Unix(endUnix, 0)
		} else if startParam != "" || endParam != "" {
			writeJSONError(w, http.StatusBadRequest, "start and end must be provided together")
			return
		}

		// Validate the requested time range.
		if !end.After(start) || end.Sub(start) > 24*time.Hour {
			writeJSONError(w, http.StatusBadRequest, "invalid time range")
			return
		}

		// Use the requested resolution when provided.
		if stepParam != "" {
			step = stepParam
		}

		// Ensure the step is a valid positive duration no greater than 5 minutes.
		stepDuration, err := time.ParseDuration(step)
		if err != nil || stepDuration <= 0 || stepDuration > 5*time.Minute {
			writeJSONError(w, http.StatusBadRequest, "invalid step duration")
			return
		}

		// Prometheus collects metrics every 15 seconds.
		// QueryRange retrieves historical CPU data at the requested resolution.
		result, err := pc.QueryRange(
			r.Context(),
			cpuQuery,
			start,
			end,
			step,
		)

		if err != nil {
			log.Printf("CPU history query failed: %v", err)
			writeJSONError(w, http.StatusBadGateway, "failed to retrieve CPU history")
			return
		}

		writeJSONResponse(w, http.StatusOK, result)
	}
}


// writeJSONResponse sends a JSON response with the given HTTP status code.
func writeJSONResponse(w http.ResponseWriter, httpStatusCode int, prometheusJSONPayload []byte) {
	// Tell the API consumer that we are returning JSON.
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(httpStatusCode)

	// Writes the raw JSON bytes directly into the HTTP response body.
	if _, err := w.Write(prometheusJSONPayload); err != nil {
		log.Printf("Failed to write HTTP response: %v", err)
	}
}

// writeJSONError sends a consistent JSON error response.
func writeJSONError(w http.ResponseWriter, status int, message string) {

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)

	/*
		Initialize the stream pipeline to encode the response data.
		w is provided so the JSON encoder can encode the data and write JSON formatted data in bytes to the response.
		At the network level, HTTP only ever sends and receives streams of bytes.
	*/
	json.NewEncoder(w).Encode(map[string]string{
		"error": message,
	})
}
