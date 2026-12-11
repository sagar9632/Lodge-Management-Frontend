
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import "./MainLayout.css";
const MainLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className={`app-layout ${collapsed ? "layout-collapsed" : ""}`}>
            <Sidebar
                collapsed={collapsed}
                onToggle={() => setCollapsed(!collapsed)}
                mobileOpen={mobileOpen}
                onClose={() => setMobileOpen(false)}
            />

            <div className="app-main">
                  <Topbar
                    onMenuClick={() => {
                        setCollapsed(false);
                        setMobileOpen(true);
                    }}
                />
                {/* <Topbar onMenuClick={() => setMobileOpen(true)} /> */}

                <main className="app-content">
                    <Outlet />
                </main>

                <footer className="app-footer">
                    <span>© {new Date().getFullYear()} LodgeEase</span>
                    <span>Hotel Management System</span>
                </footer>
            </div>
        </div>
    );
};

export default MainLayout;
