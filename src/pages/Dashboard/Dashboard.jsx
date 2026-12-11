
import { useEffect, useState } from "react";
import {
    BedDouble,
    Users,
    CalendarCheck,
    CalendarClock,
    LogOut,
    IndianRupee,
    TrendingUp,
    RefreshCw
} from "lucide-react";

import api from "../../services/api";
import StatCard from "./components/StatCard";
import RevenueChart from "./components/RevenueChart";
import RecentBookings from "./components/RecentBookings";
import "./Dashboard.css";

const Dashboard = () => {
    const [summary, setSummary] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const [summaryResponse, bookingsResponse] = await Promise.all([
                api.get("/dashboard/summary"),
                api.get("/dashboard/recent-bookings?limit=5")
            ]);

            setSummary(
                summaryResponse.data.data || summaryResponse.data
            );

            setBookings(
                bookingsResponse.data.data || bookingsResponse.data.bookings || []
            );
        } catch (err) {
            console.error("Dashboard error:", err);
            setError(
                err.response?.data?.message ||
                "Unable to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    if (loading) {
        return <div className="dashboard-loading">Loading dashboard...</div>;
    }

    if (error) {
        return (
            <div className="dashboard-error">
                <p>{error}</p>
                <button onClick={fetchDashboard}>
                    <RefreshCw size={16} /> Retry
                </button>
            </div>
        );
    }

    if (!summary) {
        return <div className="dashboard-error">Dashboard data unavailable.</div>;
    }

    const rooms = summary.rooms || {};
    const checkins = summary.checkins || {};
    const checkouts = summary.checkouts || {};
    const revenue = summary.revenue || {};
    const invoice = summary.invoices || {};
    const bookingStats = summary.bookings || {};

    return (
        <div className="dashboard-page">
            <div className="dashboard-heading">
                <div>
                    <h1>Dashboard Overview</h1>
                    <p>Welcome back! Here's what's happening at your property.</p>
                </div>

                <button className="refresh-btn" onClick={fetchDashboard}>
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            <div className="dashboard-section-title">
                <h2>Room Overview</h2>
            </div>

            <div className="dashboard-stats-grid">
                <StatCard title="Total Rooms" value={rooms.total ?? 0} icon={BedDouble} color="blue" />
                <StatCard title="Occupied Rooms" value={rooms.occupied ?? 0} icon={Users} color="purple" />
                <StatCard title="Available Rooms" value={rooms.available ?? 0} icon={CalendarCheck} color="green" />
                <StatCard title="Dirty Rooms" value={rooms.dirty ?? 0} icon={CalendarClock} color="orange" />
            </div>

            <div className="dashboard-section-title">
                <h2>Today's Activity</h2>
            </div>

            <div className="dashboard-stats-grid">
                <StatCard title="Today's Check-ins" value={checkins.today ?? 0} icon={CalendarCheck} color="green" />
                <StatCard title="Today's Check-outs" value={checkouts.today ?? 0} icon={LogOut} color="orange" />
                <StatCard title="Today's Revenue" value={`₹${Number(revenue.today || 0).toLocaleString("en-IN")}`} icon={IndianRupee} color="blue" />
                <StatCard title="Monthly Revenue" value={`₹${Number(revenue.this_month || 0).toLocaleString("en-IN")}`} icon={TrendingUp} color="purple" />
            </div>

            <div className="dashboard-analytics-grid">
               <RevenueChart revenue={revenue} />
                <div className="dashboard-booking-summary">
                    <h3>Booking Summary</h3>
                    <div><span>Pending</span><strong>{bookingStats.pending ?? 0}</strong></div>
                    <div><span>Confirmed</span><strong>{bookingStats.confirmed ?? 0}</strong></div>
                    <div><span>Active</span><strong>{bookingStats.active ?? 0}</strong></div>
                    <div><span>Pending Invoice Amount</span><strong>₹{Number(invoice.pending_amount || 0).toLocaleString("en-IN")}</strong></div>
                </div>
            </div>

            <RecentBookings bookings={bookings} />
        </div>
    );
};

export default Dashboard;
