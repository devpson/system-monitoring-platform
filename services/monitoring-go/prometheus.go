package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"time"
)

/** PrometheusClient communicates with Prometheus.
*
*   Address of Prometheus &  Go's HTTP client, use to send HTTP requests to Prometheus,
**/
type PrometheusClient struct {
	baseURL string        
	httpClient 	*http.Client  // points to a specific struct value in memory, not to the http package itself.
}

// NewPrometheusClient creates a reusable Prometheus HTTP client.
func NewPrometheusClient(baseURL string) *PrometheusClient {
	return &PrometheusClient{       	// The & creates the struct in the memory and returns its memory address.
		baseURL: baseURL,
		httpClient: &http.Client{
			Timeout: 10 * time.Second,  // Each HTTP request can wait up to 10 seconds before timing out.
		},
	}
}

/* Query executes an instant PromQL query against Prometheus.
*  The method belongs to the pointer to PrometheusClient.
*  context.Context — controls the request lifecycle, such as cancellation and deadlines.
*  promQL string — contains the Prometheus query we want to execute.
*/
func (pc *PrometheusClient) Query(ctx context.Context, promQL string) (json.RawMessage, error) {
	// Prometheus instant query endpoint.
	endpoint := pc.baseURL + "/api/v1/query"

	// a collection (map-like structure) for storing and formatting URL query parameters
	params := url.Values{}
	params.Set("query", promQL)
	queryString := params.Encode() // Encode formats the parameters into a URL-safe query string.

	// Create an HTTP request using GET, context, encoded query parameters, and an empty body.	
	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		endpoint+"?"+queryString,
		nil,
	)

	if (err != nil) {
		// Return nil for json.RawMessage (no data) and return the original error value wrapped with context.
		return nil, fmt.Errorf("send Prometheus request: %w", err)
	}

	// Use our pre-configured httpClient property to actually send the request over the network.
	resp, err := pc.httpClient.Do(req)

	// Check for network-level failures (e.g., Prometheus unreachable, DNS failure, or 10s timeout).
	if err != nil {
		return nil, fmt.Errorf("send Prometheus request: %w", err)
	}

	// Automatically close the open response stream when the function returns.
	// Frees borrowed RAM and recycles the OS network socket to prevent memory and connection leaks.
	defer resp.Body.Close()

	// Check for unsuccessful HTTP responses from Prometheus
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Prometheus returned status: %s", resp.Status)
	}

	// Store the decoded Prometheus JSON response as raw bytes
	var result json.RawMessage

	/* Create a JSON decoder that reads directly from the existing HTTP response stream (resp.Body)
	*  Pass the  memory address of result so Decode() can write the decoded JSON into the variable and store as raw byte
	*  Return an error if the response contains invalid JSON or cannot be decoded.
	*/
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {  
		return nil, fmt.Errorf("decode Prometheus response: %w", err)
	}

	return result, nil
}

/* QueryRange executes a historical PromQL range query against Prometheus over a time window.
*  start & end — define the boundaries of the historical time window.
*  step — defines the resolution/interval between each data point (e.g., "1m", "5m").
*/
func (pc *PrometheusClient) QueryRange(
	ctx context.Context,
	promQL string,
	start time.Time,
	end time.Time,
	step string,
) (json.RawMessage, error) {
	// Prometheus historical range query endpoint.
	endpoint := pc.baseURL + "/api/v1/query_range"

	// Build URL query parameters for the PromQL expression, RFC3339-formatted timestamps, and step resolution.
	params := url.Values{}
	params.Set("query", promQL)
	params.Set("start", start.Format(time.RFC3339)) // Format time.Time into ISO-8601/RFC3339 string required by Prometheus.
	params.Set("end", end.Format(time.RFC3339))
	params.Set("step", step)
	queryString := params.Encode()

	// Create an HTTP GET request bound to the caller's context for cancellation/timeout control.
	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		endpoint+"?"+queryString,
		nil,
	)

	if err != nil {
		return nil, fmt.Errorf("create Prometheus range request: %w", err)
	}

	// Execute the HTTP request using the reusable client.
	resp, err := pc.httpClient.Do(req)

	// Check for network-level failures or timeouts.
	if err != nil {
		return nil, fmt.Errorf("send Prometheus range request: %w", err)
	}

	// Ensure the response body stream is closed when this function exits to avoid resource leaks.
	defer resp.Body.Close()

	// Verify that Prometheus responded with HTTP 200 OK.
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Prometheus returned status: %s", resp.Status)
	}

	// Store the raw JSON matrix response without parsing individual metric series in Go.
	var result json.RawMessage

	// Stream-decode the JSON response directly into result.
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("decode Prometheus range response: %w", err)
	}

	return result, nil
}
