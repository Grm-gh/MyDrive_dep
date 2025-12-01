import React, { useEffect, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export default function Shared() {
  const [data, setData] = useState(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);

  const token = window.location.pathname.split("/").pop();

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const res = await fetch(`${API_BASE}/public/${token}/metadata`);
        if (res.status === 410) {
          setExpired(true);
        }
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.log(e);
      } finally {
        setLoading(false);
      }
    };
    fetchMeta();
  }, []);

  const handleDownload = async () => {
    const res = await fetch(`${API_BASE}/public/${token}/download`);
    const json = await res.json();
    window.location.href = json.downloadUrl;
  };

  if (loading)
    return (
      <div className="auth-page">
        <div className="auth-card">Loading…</div>
      </div>
    );

  if (expired)
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>⏳ Link Expired</h2>
          <p>The owner set an expiration on this shared file.</p>
        </div>
      </div>
    );

  if (!data)
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>⚠ Invalid Link</h2>
        </div>
      </div>
    );

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <h2>📄 {data.name}</h2>
        <p style={{ color: "#9ca3af" }}>
          File Size: {(data.size / 1024).toFixed(2)} KB
        </p>
        <p>
          {data.expiresAt
            ? `Expires: ${new Date(data.expiresAt).toLocaleString()}`
            : "Available forever"}
        </p>

        {/* 🔹 Download button */}
        <button className="btn-primary" onClick={handleDownload} style={{ marginTop: "15px" }}>
          Download File
        </button>
      </div>
    </div>
  );
}
