package main

import "net/http"

/*
corsMiddleware takes an http.Handler (such as mux) and returns an http.Handler enforcing CORS rules.
Because http.Handler is an interface requires a ServeHTTP(http.ResponseWriter, *http.Request) method,
the inner func(w, r) is converted into http.HandlerFunc, which implements ServeHTTP.

Standard library definition:
	func (f HandlerFunc) ServeHTTP(w ResponseWriter, r *Request) { f(w, r) }
*/

var allowedOrigin = map[string]bool{
	"http://localhost:3001": true,
}

// corsMiddleware wraps around the router (mux) to act as a security gatekeeper.
// Every incoming request passes through this function BEFORE reaching your API routes.
func corsMiddleware(mux http.Handler) http.Handler {
	// http.HandlerFunc converts our anonymous function into a valid http.Handler
	// so Go's server can call .ServeHTTP(w, r) on it automatically.
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

		// Read the "Origin" header to see which frontend URL sent this request
		origin := r.Header.Get("origin")

		// Inform browsers and shared caches that responses vary based on the Origin header.
		// This prevents cached responses for one origin from leaking to another.
		w.Header().Add("Vary", "Origin")

		// Check if the request is coming from our trusted React development server.
		if allowedOrigin[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		}

		// Before sending a request with custom headers (like Authorization),
		// the browser automatically sends a "preflight" OPTIONS request to check permissions.
		if r.Method == http.MethodOptions {
			// Reply with status 204 (No Content) to confirm CORS permissions are valid.
			w.WriteHeader(http.StatusNoContent)

			// Stop and return immediately—do not run the actual API endpoints for a browser security check.
			// The browser caches these headers and uses them to verify permissions when sending subsequent requests.
			return
		}

		// CORS checks passed! Pass the request to the router so it can match the URL and run the endpoint handler.
		mux.ServeHTTP(w, r)

	})
}
