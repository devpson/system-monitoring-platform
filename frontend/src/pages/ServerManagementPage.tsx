
import { useEffect, useState } from "react";
import {
  deleteServer,
  getServer,
  getServers,
  registerServer,
  updateServer,
} from "../services/springApi";
import type { Server, ServerForm } from "../types/monitoring";
import { useIsAdmin } from "../hooks/useIsAdmin";
import { useMonitoringStatuses } from "../hooks/useMonitoringStatuses";

const emptyForm: ServerForm = {
  name: "",
  hostname: "",
  ipAddress: "",
  operatingSystem: "",
};

const ServerManagementPage = () => {
  const isAdmin = useIsAdmin();
  const [servers, setServers] = useState<Server[]>([]);
  const [serversLoading, setServersLoading] = useState(true);
  const [serversError, setServersError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showAddServer, setShowAddServer] = useState(false);
  const [serverForm, setServerForm] = useState<ServerForm>(emptyForm);
  const [savingServer, setSavingServer] = useState(false);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deletingServerId, setDeletingServerId] = useState<number | null>(null);
  const [serverToDelete, setServerToDelete] = useState<Server | null>(null);
  const [serverToEdit, setServerToEdit] = useState<Server | null>(null);
  const [savingChanges, setSavingChanges] = useState(false);
  const monitoringStatuses = useMonitoringStatuses(servers);

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 10_000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const loadServers = async () => {
    setServersLoading(true);
    setServersError("");
    setSuccessMessage("");

    try {
      setServers(await getServers());
    } catch (error) {
      setServersError(
        error instanceof Error ? error.message : "Could not load servers",
      );
    } finally {
      setServersLoading(false);
    }
  };

  // Load the server list from Spring Boot when the dashboard first mounts.
  useEffect(() => {
    const loadInitialServers = async () => {
      try {
        const loadedServers = await getServers();
        setServers(loadedServers);
      } catch (error) {
        setServersError(
          error instanceof Error ? error.message : "Could not load servers",
        );
      } finally {
        setServersLoading(false);
      }
    };

    void loadInitialServers();
  }, []);

  const addServer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingServer(true);
    setServersError("");
    setSuccessMessage("");

    try {
      await registerServer(serverForm);
      setServerForm(emptyForm);
      setShowAddServer(false);
      await loadServers();
      setSuccessMessage("Server created successfully.");
    } catch (error) {
      setServersError(
        error instanceof Error ? error.message : "Could not register server",
      );
    } finally {
      setSavingServer(false);
    }
  };

  const viewServer = async (server: Server) => {
    setSelectedServer(server);
    setDetailLoading(true);

    try {
      setSelectedServer(await getServer(server.id));
    } catch (error) {
      setServersError(
        error instanceof Error
          ? error.message
          : "Could not load server details",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = (server: Server) => {
    setServerForm({
      name: server.name,
      hostname: server.hostname,
      ipAddress: server.ipAddress,
      operatingSystem: server.operatingSystem ?? "",
    });
    setServersError("");
    setServerToEdit(server);
  };

  const saveServerChanges = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!serverToEdit) return;

    setSavingChanges(true);
    setServersError("");
    setSuccessMessage("");

    try {
      const updatedServer = await updateServer(serverToEdit.id, serverForm);
      setServers((current) =>
        current.map((server) =>
          server.id === updatedServer.id ? updatedServer : server,
        ),
      );
      setServerToEdit(null);
      setServerForm(emptyForm);
      await loadServers();
      setSuccessMessage("Server updated successfully.");
    } catch (error) {
      setServersError(
        error instanceof Error ? error.message : "Could not update server",
      );
    } finally {
      setSavingChanges(false);
    }
  };

  const removeServer = async (server: Server) => {
    setDeletingServerId(server.id);
    setServersError("");
    setSuccessMessage("");

    try {
      await deleteServer(server.id);
      setServers((current) => current.filter((item) => item.id !== server.id));
      if (selectedServer?.id === server.id) setSelectedServer(null);
      setServerToDelete(null);
      await loadServers();
      setSuccessMessage("Server deleted successfully.");
    } catch (error) {
      setServersError(
        error instanceof Error ? error.message : "Could not delete server",
      );
    } finally {
      setDeletingServerId(null);
    }
  };

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">INFRASTRUCTURE</p>
          <h2>Servers</h2>
          <p className="page-description">
            Manage the machines connected to your monitoring platform.
          </p>
        </div>
        <div className="server-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => void loadServers()}
            disabled={serversLoading}
          >
            {serversLoading ? "Refreshing…" : "Refresh"}
          </button>
          {isAdmin && (
            <button
              className="primary-button"
              type="button"
              onClick={() => setShowAddServer((value) => !value)}
            >
              {showAddServer ? "Cancel" : "＋ Add server"}
            </button>
          )}
        </div>
      </header>

      {serversError && (
        <p className="error-message" role="alert">
          {serversError}
        </p>
      )}

      {successMessage && (
        <p className="success-message" role="status">
          {successMessage}
        </p>
      )}

      {isAdmin && showAddServer && (
        <form className="panel server-form" onSubmit={addServer}>
          <div className="panel-header">
            <h3>Register a server</h3>
          </div>
          <div className="form-grid">
            {(
              [
                ["name", "Server name"],
                ["hostname", "Hostname"],
                ["ipAddress", "IP address"],
                ["operatingSystem", "Operating system"],
              ] as const
            ).map(([field, label]) => (
              <label className="form-field" key={field}>
                {label}
                <input
                  required={field !== "operatingSystem"}
                  value={serverForm[field] ?? ""}
                  onChange={(event) =>
                    setServerForm((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                  placeholder={label}
                />
              </label>
            ))}
          </div>
          <button
            className="primary-button"
            type="submit"
            disabled={savingServer}
          >
            {savingServer ? "Registering…" : "Register server"}
          </button>
        </form>
      )}

      <section className="panel servers-panel">
        <div className="panel-header">
          <h3>Registered servers</h3>
          <span className="panel-period">{servers.length} total</span>
        </div>
        {serversLoading ? (
          <p className="empty-state">Loading servers…</p>
        ) : servers.length === 0 ? (
          <p className="empty-state">
            No servers registered yet. Add one to get started.
          </p>
        ) : (
          <div className="server-table-wrap">
            <table className="server-table">
              <thead>
                <tr>
                  <th>Server</th>
                  <th>Address</th>
                  <th>Operating system</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {servers.map((server) => (
                  <tr key={server.id}>
                    <td>
                      <strong>{server.name}</strong>
                      <span className="table-subtext">{server.hostname}</span>
                    </td>
                    <td>{server.ipAddress}</td>
                    <td>{server.operatingSystem || "—"}</td>
                    <td>
                      <span
                        className={`status-badge status-${(
                          monitoringStatuses[server.id] ?? "Unknown"
                        ).toLowerCase()}`}
                      >
                        {monitoringStatuses[server.id] ?? "Unknown"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="text-button"
                          type="button"
                          onClick={() => void viewServer(server)}
                        >
                          Details
                        </button>
                        {isAdmin && (
                          <button
                            className="text-button"
                            type="button"
                            onClick={() => startEditing(server)}
                          >
                            Edit
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            className="delete-button"
                            type="button"
                            disabled={deletingServerId === server.id}
                            onClick={() => setServerToDelete(server)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedServer && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setSelectedServer(null)}
        >
          <section
            className="panel details-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="server-details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-header">
              <h3 id="server-details-title">Server details</h3>
              <button
                className="text-button"
                type="button"
                onClick={() => setSelectedServer(null)}
              >
                Close
              </button>
            </div>
            {detailLoading ? (
              <p className="empty-state">Loading server details…</p>
            ) : (
              <dl className="details-list">
                <dt>Name</dt>
                <dd>{selectedServer.name}</dd>
                <dt>Hostname</dt>
                <dd>{selectedServer.hostname}</dd>
                <dt>IP address</dt>
                <dd>{selectedServer.ipAddress}</dd>
                <dt>Operating system</dt>
                <dd>{selectedServer.operatingSystem || "—"}</dd>
                <dt>Status</dt>
                <dd>
                  {monitoringStatuses[selectedServer.id] ?? "Unknown"}
                </dd>
                <dt>Registered</dt>
                <dd>
                  {selectedServer.createdAt
                    ? new Date(selectedServer.createdAt).toLocaleString()
                    : "—"}
                </dd>
              </dl>
            )}
          </section>
        </div>
      )}

      {serverToEdit && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => {
            if (!savingChanges) setServerToEdit(null);
          }}
        >
          <section
            className="panel details-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-server-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-header">
              <h3 id="edit-server-title">Edit server</h3>
            </div>
            <form className="server-form" onSubmit={saveServerChanges}>
              <div className="form-grid">
                {(
                  [
                    ["name", "Server name"],
                    ["hostname", "Hostname"],
                    ["ipAddress", "IP address"],
                    ["operatingSystem", "Operating system"],
                  ] as const
                ).map(([field, label]) => (
                  <label className="form-field" key={field}>
                    {label}
                    <input
                      required={field !== "operatingSystem"}
                      value={serverForm[field] ?? ""}
                      onChange={(event) =>
                        setServerForm((current) => ({
                          ...current,
                          [field]: event.target.value,
                        }))
                      }
                      placeholder={label}
                    />
                  </label>
                ))}
              </div>
              {serversError && (
                <p className="error-message" role="alert">
                  {serversError}
                </p>
              )}
              <div className="server-actions">
                <button
                  className="secondary-button"
                  type="button"
                  disabled={savingChanges}
                  onClick={() => {
                    setServerToEdit(null);
                    setServerForm(emptyForm);
                    setServersError("");
                  }}
                >
                  Cancel
                </button>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={savingChanges}
                >
                  {savingChanges ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {serverToDelete && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => {
            if (deletingServerId === null) setServerToDelete(null);
          }}
        >
          <section
            className="panel details-dialog confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-server-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-header">
              <h3 id="delete-server-title">Delete server?</h3>
            </div>
            <p className="confirm-server-name">{serverToDelete.name}</p>
            <p className="confirm-server-address">{serverToDelete.ipAddress}</p>
            <p className="confirm-message">
              Are you sure you want to delete this server? This action cannot
              be undone.
            </p>
            {serversError && (
              <p className="error-message" role="alert">
                {serversError}
              </p>
            )}
            <div className="server-actions confirm-actions">
              <button
                className="secondary-button"
                type="button"
                disabled={deletingServerId !== null}
                onClick={() => {
                  setServerToDelete(null);
                  setServersError("");
                }}
              >
                Cancel
              </button>
              <button
                className="delete-button confirm-delete-button"
                type="button"
                disabled={deletingServerId === serverToDelete.id}
                onClick={() => void removeServer(serverToDelete)}
              >
                {deletingServerId === serverToDelete.id
                  ? "Deleting…"
                  : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default ServerManagementPage;
