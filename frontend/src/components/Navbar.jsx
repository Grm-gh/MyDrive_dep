import React from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../apiClient";

function Navbar({ user }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) {
      // ignore
    } finally {
      navigate("/login");
    }
  };

  return (
    <header className="nav">
      <div className="nav-left">
        <span className="nav-logo">MyDrive</span>
        <span className="nav-subtitle">Your personal cloud</span>
      </div>
      <div className="nav-right">
        {user && (
          <span className="nav-user">
            <span className="avatar-circle">
              {user.name?.[0]?.toUpperCase() || "U"}
            </span>
            {user.name || user.email}
          </span>
        )}
        <button className="btn-outline" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;
