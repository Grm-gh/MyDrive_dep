import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import FileGrid from "../components/FileGrid";
import { api } from "../apiClient";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await api.getDashboard();
        setUser(data.user);
        setFiles(data.files || []);
      } catch (err) {
        setError(err.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = await res.json().catch(() => null);
      if (data?.files) {
        setFiles(data.files);
      } else {
        const dash = await api.getDashboard();
        setFiles(dash.files || []);
      }
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleDownload = (file) => {
    const encoded = encodeURIComponent(file.path || file.name);
    window.location.href = `${API_BASE}/download/${encoded}`;
  };

  const handleShare = async (file) => {
    const choice = prompt(
      "Set link expiration:\n1 = 1 Day\n7 = 7 Days\n30 = 30 Days\n0 = Never",
      "7"
    );

    let expiresIn = "never";
    if (choice === "1") expiresIn = "1d";
    else if (choice === "7") expiresIn = "7d";
    else if (choice === "30") expiresIn = "30d";

    try {
      const res = await fetch(`${API_BASE}/share/${file._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ expiresIn }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to generate link");
      }

      const data = await res.json();
      const msg = `Sharable link:\n${data.link}\n\nExpires: ${
        data.expiresAt || "Never"
      }`;
      try {
        await navigator.clipboard.writeText(data.link);
        alert(msg + "\n\n(Link copied to clipboard)");
      } catch {
        alert(msg);
      }
    } catch (err) {
      alert(err.message || "Failed to generate share link");
    }
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <Navbar user={user} />
        <div className="dashboard-content">
          <p className="loading-text">Loading your drive...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <Navbar user={user} />
      <main className="dashboard-content">
        <section className="dashboard-header">
          <div>
            <h2>Your Drive</h2>
            <p className="dashboard-subtitle">
              Upload, store and access your files securely from anywhere.
            </p>
          </div>
          <label className="upload-btn">
            {uploading ? "Uploading..." : "Upload file"}
            <input type="file" hidden onChange={handleUpload} />
          </label>
        </section>

        {error && <div className="error-banner">{error}</div>}

        <FileGrid
          files={files}
          onDownload={handleDownload}
          onShare={handleShare}
        />
      </main>
    </div>
  );
}

export default Dashboard;
