
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Menu,
    Sun,
    Moon,
    Bell,
    ChevronDown,
    LogOut,
    UserRound
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const pageTitles = {
    "/dashboard": "Dashboard",
    "/rooms": "Room Management",
    "/bookings": "Bookings",
    "/guests": "Guest Management",
    "/invoices": "Invoices",
    "/payments": "Payments",
    "/expenses": "Expenses",
    "/reports": "Reports & Analytics",
    "/users": "User Management",
    "/settings": "Settings"
};

const Topbar = ({ onMenuClick }) => {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();
    const navigate = useNavigate();

    const [profileOpen, setProfileOpen] = useState(false);

    const title = pageTitles[location.pathname] || "Dashboard";

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    const today = new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(new Date());

    return (
        <header className="app-topbar">
            <div className="topbar-left">
              
                <button
                    className="mobile-menu-button"
                    onClick={onMenuClick}
                    aria-label="Open navigation"
                >
                    <Menu size={22} />
                </button>

                <div>
                    <h1>{title}</h1>
                    <p>Welcome back, {user?.full_name?.split(" ")[0] || "User"}</p>
                </div>
            </div>

            <div className="topbar-actions">
                <div className="topbar-date">
                    {today}
                </div>

                <button
                    className="topbar-icon-button"
                    onClick={toggleTheme}
                    title="Toggle theme"
                    aria-label="Toggle theme"
                >
                    {theme === "light"
                        ? <Moon size={19} />
                        : <Sun size={19} />
                    }
                </button>

                <button
                    className="topbar-icon-button notification-button"
                    title="Notifications"
                    aria-label="Notifications"
                >
                    <Bell size={19} />
                    <span className="notification-dot" />
                </button>

                <div className="topbar-profile-wrapper">
                    <button
                        className="topbar-profile"
                        onClick={() => setProfileOpen(!profileOpen)}
                        aria-expanded={profileOpen}
                    >
                        <div className="profile-avatar topbar-avatar">
                            {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div className="topbar-user-details">
                            <strong>{user?.full_name || "User"}</strong>
                            <span>{user?.role_name || "Staff"}</span>
                        </div>

                        <ChevronDown size={16} />
                    </button>

                    {profileOpen && (
                        <>
                            <button
                                className="dropdown-backdrop"
                                aria-label="Close profile menu"
                                onClick={() => setProfileOpen(false)}
                            />

                            <div className="profile-dropdown">
                                <div className="dropdown-user">
                                    <UserRound size={17} />
                                    <span>{user?.username}</span>
                                </div>

                                <button onClick={handleLogout}>
                                    <LogOut size={17} />
                                    Sign Out
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Topbar;
