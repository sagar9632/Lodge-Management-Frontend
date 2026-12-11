
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    BedDouble,
    CalendarDays,
    Users,
    Receipt,
    CreditCard,
    Wallet,
    ChartNoAxesCombined,
    UserCog,
    Settings,
    Hotel,
    PanelLeftClose,
    IndianRupee,
    CalendarCheck,
    Tags,
    X
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const menuItems = [
    {
        title: "OVERVIEW",
        items: [
            { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard }
        ]
    },
    {
        title: "HOTEL MANAGEMENT",
        items: [
            {
                label: "Rooms",
                path: "/rooms",
                icon: BedDouble,
                roles: ["ADMIN", "MANAGER", "RECEPTIONIST"]
            },
            {
                label: "Room Types",
                path: "/room-types",
                icon: Tags,
                roles: ["ADMIN", "MANAGER"]
            },
            {
                label: "Tariffs",
                path: "/tariffs",
                icon: IndianRupee,
                roles: ["ADMIN", "MANAGER"]
            },
            {
                label: "Room Availability",
                path: "/room-availability",
                icon: CalendarCheck,
                roles: ["ADMIN", "MANAGER", "RECEPTIONIST"]
            },
            {
                label: "Bookings",
                path: "/bookings",
                icon: CalendarDays
            },
            {
                label: "Guests",
                path: "/guests",
                icon: Users
            }
        ]
    },
    {
        title: "FINANCE",
        items: [
            { label: "Invoices", path: "/invoices", icon: Receipt },
            { label: "Payments", path: "/payments", icon: CreditCard },
            {
                label: "Expenses",
                path: "/expenses",
                icon: Wallet,
                roles: ["ADMIN", "MANAGER"]
            }
        ]
    },
    {
        title: "MANAGEMENT",
        items: [
            {
                label: "Reports",
                path: "/reports",
                icon: ChartNoAxesCombined,
                roles: ["ADMIN", "MANAGER"]
            },
            {
                label: "Users",
                path: "/users",
                icon: UserCog,
                roles: ["ADMIN"]
            },
            {
                label: "Settings",
                path: "/settings",
                icon: Settings,
                roles: ["ADMIN", "MANAGER"]
            }
        ]
    }
];

const Sidebar = ({ collapsed, onToggle, mobileOpen, onClose }) => {
    const { user } = useAuth();

    return (
        <>
            {mobileOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={onClose}
                />
            )}

            <aside
                className={`app-sidebar
                    ${collapsed ? "sidebar-collapsed" : ""}
                    ${mobileOpen ? "sidebar-mobile-open" : ""}`}
            >
                <div className="sidebar-brand">
                    <div className="brand-icon">
                        <Hotel size={23} />
                    </div>

                    {!collapsed && (
                        <div className="brand-text">
                            <h2>Lodge<span>Ease</span></h2>
                            <p>HOTEL MANAGEMENT</p>
                        </div>
                    )}

                    <button
                        className="sidebar-close mobile-only"
                        onClick={onClose}
                        aria-label="Close sidebar"
                    >
                        <X size={20} />
                    </button>

                    <button
                        className="sidebar-collapse desktop-only"
                        onClick={onToggle}
                        aria-label="Toggle sidebar"
                    >
                        <PanelLeftClose size={18} />
                    </button>
                </div>

                <div className="sidebar-profile">
                    <div className="profile-avatar">
                        {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    {!collapsed && (
                        <div className="sidebar-user-info">
                            <strong>{user?.full_name || "User"}</strong>
                            <span>{user?.role_name || "Staff"}</span>
                        </div>
                    )}
                </div>

                <nav className="sidebar-navigation">
                    {menuItems.map((group) => {
                        const visibleItems = group.items.filter(
                            (item) =>
                                !item.roles ||
                                item.roles.includes(user?.role_name)
                        );

                        if (!visibleItems.length) return null;

                        return (
                            <div className="menu-group" key={group.title}>
                                {!collapsed && (
                                    <p className="menu-group-title">
                                        {group.title}
                                    </p>
                                )}

                                {visibleItems.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            end
                                            title={collapsed ? item.label : ""}
                                            className={({ isActive }) =>
                                                `sidebar-link ${isActive ? "active" : ""}`
                                            }
                                            onClick={onClose}
                                        >
                                            <Icon size={19} strokeWidth={1.9} />
                                            {!collapsed && (
                                                <span>{item.label}</span>
                                            )}
                                        </NavLink>
                                    );
                                })}
                            </div>
                        );
                    })}
                </nav>

                {!collapsed && (
                    <div className="sidebar-bottom">
                        <div className="sidebar-help-icon">
                            <Hotel size={19} />
                        </div>
                        <div>
                            <strong>LodgeEase</strong>
                            <span>Management Suite</span>
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
};

export default Sidebar;
