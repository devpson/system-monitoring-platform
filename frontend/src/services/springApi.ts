import keycloak from "../keycloak";
import type { Server } from "../types/monitoring";

const SPRING_API_BASE_URL = "http://localhost:8080";

export const springRequest = async (path: string, init: RequestInit = {}) => {
  await keycloak.updateToken(30);
  if (!keycloak.token) {
    throw new Error("No Keycloak access token is available");
  }
  const response = await fetch(`${SPRING_API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
      Authorization: `Bearer ${keycloak.token}`,
    },
  });
  if (!response.ok) {
    const message =
      response.status === 403
        ? "You need the ADMIN role to perform this action."
        : `Server API request failed (${response.status})`;
    throw new Error(message);
  }
  return response;
};

export const getServers = async (): Promise<Server[]> => {
  const response = await springRequest("/api/servers");
  return (await response.json()) as Server[];
};

export const getServer = async (id: number): Promise<Server> => {
  const response = await springRequest(`/api/servers/${id}`);
  return (await response.json()) as Server;
};

export const registerServer = (
  server: Omit<Server, "id" | "status" | "createdAt">,
) =>
  springRequest("/api/servers", {
    method: "POST",
    body: JSON.stringify(server),
  });

export const updateServer = async (
  id: number,
  server: Omit<Server, "id" | "status" | "createdAt">,
): Promise<Server> => {
  const response = await springRequest(`/api/servers/${id}`, {
    method: "PUT",
    body: JSON.stringify(server),
  });
  return (await response.json()) as Server;
};

export const deleteServer = (id: number) =>
  springRequest(`/api/servers/${id}`, { method: "DELETE" });
