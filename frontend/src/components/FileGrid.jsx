import React from "react";

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function FileGrid({ files = [], onDownload, onShare }) {
  if (!files.length) {
    return (
      <div className="empty-state">
        <h3>No files yet</h3>
        <p>Upload your first file to start using MyDrive.</p>
      </div>
    );
  }

  return (
    <div className="file-grid">
      {files.map((file) => (
        <div key={file._id || file.path} className="file-card">
          <div className="file-icon">
            <span role="img" aria-label="file">
              📄
            </span>
          </div>
          <div className="file-meta">
            <h4 className="file-name" title={file.name}>
              {file.name}
            </h4>
            <p className="file-details">
              {formatSize(file.size)} •{" "}
              {file.createdAt
                ? new Date(file.createdAt).toLocaleDateString()
                : "Unknown date"}
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
            <button
              className="btn-secondary file-download-btn"
              onClick={() => onDownload(file)}
            >
              Download
            </button>
            {onShare && (
              <button
                className="btn-outline file-download-btn"
                onClick={() => onShare(file)}
              >
                Share
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default FileGrid;
