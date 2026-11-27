import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import keycloak from "./keycloak.ts";

// Select the HTML root element where the React application will be mounted.
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

const root = createRoot(rootElement);

const startApp = async () => {
  try {
    /*
     * Initialize Keycloak using Authorization Code Flow with PKCE:
     * 1. If not logged in, perform a full-page browser redirect to Keycloak's login screen.
     * 2. After login, Keycloak redirects back with a temporary, one-time 'code' ticket in the URL.
     * 3. keycloak-js automatically swaps that URL code (plus PKCE proof) via a background HTTPS POST
     *    to Keycloak's /token endpoint, storing the real JWT in memory (keycloak.token).
     */
    await keycloak.init({
      onLoad: "login-required", // Force unauthenticated users to log in before loading the app.
      checkLoginIframe: false, // Disable the hidden iframe background session check so browsers don't block third-party cookies and cause login loops.
    });

    // Render the React app only after the real JWT has been retrieved and stored in memory.
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch (error) {
    // Show a fallback message if Keycloak is unreachable or token exchange fails.
    console.error("Keycloak initialization failed:", error);
    root.render(<p>Could not connect to Keycloak.</p>);
  }
};

// Start the authentication flow before mounting the UI.
startApp();
