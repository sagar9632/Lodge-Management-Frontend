
import { useCallback, useEffect, useState } from "react";
import {
    CalendarDays,
    Users,
    BedDouble,
    Search,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    ClipboardList,
    Plus,
    Eye,
    CheckCircle2,
    LogIn,
    LogOut,
    XCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Bookings.css";

const PAGE_LIMIT = 10;

const STATUS_OPTIONS = [
    "PENDING",
    "CONFIRMED",
    "CHECKED_IN",
    "CHECKED_OUT",
    "CANCELLED",
    "NO_SHOW"
];

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const formatStatus = (status) =>
    String(status || "UNKNOWN").replaceAll("_", " ");

function Bookings() {
    const [bookings, setBookings] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: PAGE_LIMIT,
        total: 0,
        total_pages: 1
    });
    const [actionLoading, setActionLoading] = useState(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const fetchBookings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page,
                limit: PAGE_LIMIT
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            if (statusFilter !== "ALL") {
                params.status = statusFilter;
            }

            const response = await api.get("/bookings", { params });

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to load bookings."
                );
            }

            setBookings(
                Array.isArray(response.data.data)
                    ? response.data.data
                    : []
            );

            setPagination(
                response.data.pagination || {
                    page,
                    limit: PAGE_LIMIT,
                    total: 0,
                    total_pages: 1
                }
            );
        } catch (err) {
            setError(getErrorMessage(err));
            setBookings([]);
        } finally {
            setLoading(false);
        }
    }, [page, search, statusFilter]);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    const handleSearch = (event) => {
        setSearch(event.target.value);
        setPage(1);
    };

    const handleStatusFilter = (event) => {
        setStatusFilter(event.target.value);
        setPage(1);
    };

    const handleBookingAction = async (booking, action) => {
        const bookingId = booking.id;
        const actionConfig = {
            confirm: {
                endpoint: `/bookings/${bookingId}/confirm`,
                message: "Are you sure you want to confirm this booking?"
            },
            cancel: {
                endpoint: `/bookings/${bookingId}/cancel`,
                message: "Are you sure you want to cancel this booking?"
            },
            checkin: {
                endpoint: `/bookings/${bookingId}/check-in`,
                message: "Proceed with guest check-in?"
            },
            checkout: {
                endpoint: `/bookings/${bookingId}/check-out`,
                message: "Proceed with guest check-out?"
            }
        };

        const config = actionConfig[action];

        if (!config) return;

        let cancellationReason;

        if (action === "cancel") {
            if (!window.confirm(config.message)) return;

            cancellationReason = window.prompt(
                "Enter cancellation reason (optional):"
            );

            // User pressed Cancel in the prompt.
            if (cancellationReason === null) return;
        } else {
            if (!window.confirm(config.message)) return;
        }

        try {
            setActionLoading(bookingId);

            const payload = action === "cancel"
                ? { cancellation_reason: cancellationReason.trim() }
                : {};

            const response = await api.patch(config.endpoint, payload);

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Booking action failed."
                );
            }

            window.alert(
                response.data.message || "Booking updated successfully."
            );

            await fetchBookings();
        } catch (err) {
            window.alert(getErrorMessage(err));
        } finally {
            setActionLoading(null);
        }
    };

    const statusClass = (status) =>
        String(status || "unknown").toLowerCase().replaceAll("_", "-");

    const checkedInCount = bookings.filter(
        (booking) => booking.booking_status === "CHECKED_IN"
    ).length;

    const confirmedCount = bookings.filter(
        (booking) => booking.booking_status === "CONFIRMED"
    ).length;

    const pendingCount = bookings.filter(
        (booking) => booking.booking_status === "PENDING"
    ).length;

    return (
        <div className="bookings-page">

            {/* Page Header */}
            <div className="bookings-page-header">
                <div>
                    <span className="bookings-eyebrow">
                        RESERVATION MANAGEMENT
                    </span>

                    <h1>Booking Management</h1>

                    <p>
                        Manage reservations, guest details and booking status.
                    </p>
                </div>
                <button
                    type="button"
                    className="create-booking-btn"
                    onClick={() => navigate("/bookings/create")}
                >
                    <Plus size={17} />
                    Create Booking
                </button>
                <button
                    type="button"
                    className="bookings-btn bookings-btn-secondary"
                    onClick={fetchBookings}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {/* Statistics */}
            <div className="bookings-stats">

                <div className="bookings-stat-card">
                    <div className="bookings-stat-icon blue">
                        <ClipboardList size={21} />
                    </div>

                    <div>
                        <span>Total Bookings</span>
                        <strong>{pagination.total}</strong>
                    </div>
                </div>

                <div className="bookings-stat-card">
                    <div className="bookings-stat-icon orange">
                        <CalendarDays size={21} />
                    </div>

                    <div>
                        <span>Pending on Page</span>
                        <strong>{pendingCount}</strong>
                    </div>
                </div>

                <div className="bookings-stat-card">
                    <div className="bookings-stat-icon green">
                        <Users size={21} />
                    </div>

                    <div>
                        <span>Confirmed on Page</span>
                        <strong>{confirmedCount}</strong>
                    </div>
                </div>

                <div className="bookings-stat-card">
                    <div className="bookings-stat-icon purple">
                        <BedDouble size={21} />
                    </div>

                    <div>
                        <span>Checked-In on Page</span>
                        <strong>{checkedInCount}</strong>
                    </div>
                </div>

            </div>

            {/* Main Content */}
            <div className="bookings-content-card">

                <div className="bookings-toolbar">

                    <div className="bookings-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search booking or guest..."
                            value={search}
                            onChange={handleSearch}
                        />
                    </div>

                    <div className="bookings-filters">
                        <select
                            value={statusFilter}
                            onChange={handleStatusFilter}
                            aria-label="Filter bookings by status"
                        >
                            <option value="ALL">All Statuses</option>

                            {STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                    {formatStatus(status)}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                {error && (
                    <div className="bookings-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={fetchBookings}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="bookings-table-wrap">
                    <table className="bookings-table">

                        <thead>
                            <tr>
                                <th>BOOKING / GUEST</th>
                                <th>CHECK-IN / CHECK-OUT</th>
                                <th>ROOMS</th>
                                <th>GUESTS</th>
                                <th>SOURCE</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>

                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="bookings-empty">
                                        <LoaderCircle
                                            className="bookings-spinner"
                                            size={25}
                                        />
                                        <span>Loading bookings...</span>
                                    </td>
                                </tr>
                            ) : bookings.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="bookings-empty">
                                        <ClipboardList size={32} />
                                        <strong>No bookings found</strong>
                                        <span>
                                            Try changing your search or filters.
                                        </span>
                                    </td>
                                </tr>
                            ) : (
                                bookings.map((booking) => (
                                    <tr key={booking.id}>

                                        <td>
                                            <div className="booking-primary-info">
                                                <strong>
                                                    {booking.booking_no}
                                                </strong>

                                                <span>
                                                    {booking.primary_guest_name || "—"}
                                                </span>

                                                <small>
                                                    {booking.primary_guest_mobile || "—"}
                                                </small>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="booking-date-info">
                                                <span>
                                                    <strong>In:</strong>{" "}
                                                    {formatDate(booking.expected_checkin)}
                                                </span>

                                                <span>
                                                    <strong>Out:</strong>{" "}
                                                    {formatDate(booking.expected_checkout)}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="booking-room-info">
                                                <strong>
                                                    {booking.total_rooms ?? 0} Rooms
                                                </strong>

                                                <span>
                                                    {booking.room_numbers || "—"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="booking-guest-count">
                                                <strong>
                                                    {(Number(booking.adults) || 0) +
                                                        (Number(booking.children) || 0)}
                                                </strong>

                                                <span>
                                                    {booking.adults ?? 0} Adults,
                                                    {" "}
                                                    {booking.children ?? 0} Children
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="booking-source">
                                                {formatStatus(booking.booking_source)}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`booking-status ${statusClass(booking.booking_status)}`}
                                            >
                                                {formatStatus(booking.booking_status)}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="booking-actions">

                                                {/* View Details */}
                                                <button
                                                    type="button"
                                                    className="booking-action-btn view"
                                                    title="View Details"
                                                    onClick={() => navigate(`/bookings/${booking.id}`)}
                                                >
                                                    <Eye size={16} />
                                                </button>

                                                {/* Confirm */}
                                                {booking.booking_status === "PENDING" && (
                                                    <button
                                                        type="button"
                                                        className="booking-action-btn confirm"
                                                        title="Confirm Booking"
                                                        disabled={actionLoading === booking.id}
                                                        onClick={() => handleBookingAction(booking, "confirm")}
                                                    >
                                                        <CheckCircle2 size={16} />
                                                    </button>
                                                )}

                                                {/* Check-in */}
                                                {booking.booking_status === "CONFIRMED" && (
                                                    <button
                                                        type="button"
                                                        className="booking-action-btn checkin"
                                                        title="Check-in"
                                                        disabled={actionLoading === booking.id}
                                                        onClick={() => handleBookingAction(booking, "checkin")}
                                                    >
                                                        <LogIn size={16} />
                                                    </button>
                                                )}

                                                {/* Check-out */}
                                                {booking.booking_status === "CHECKED_IN" && (
                                                    <button
                                                        type="button"
                                                        className="booking-action-btn checkout"
                                                        title="Check-out"
                                                        disabled={actionLoading === booking.id}
                                                        onClick={() => handleBookingAction(booking, "checkout")}
                                                    >
                                                        <LogOut size={16} />
                                                    </button>
                                                )}

                                                {/* Cancel */}
                                                {["PENDING", "CONFIRMED"].includes(booking.booking_status) && (
                                                    <button
                                                        type="button"
                                                        className="booking-action-btn cancel"
                                                        title="Cancel Booking"
                                                        disabled={actionLoading === booking.id}
                                                        onClick={() => handleBookingAction(booking, "cancel")}
                                                    >
                                                        <XCircle size={16} />
                                                    </button>
                                                )}

                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}

                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="bookings-table-footer">

                    <span>
                        Showing {bookings.length} of {pagination.total} bookings
                    </span>

                    <div className="bookings-pagination">

                        <button
                            type="button"
                            disabled={loading || page <= 1}
                            onClick={() => setPage((current) => current - 1)}
                        >
                            Previous
                        </button>

                        <span>
                            Page {pagination.page || page} of{" "}
                            {Math.max(1, pagination.total_pages || 1)}
                        </span>

                        <button
                            type="button"
                            disabled={
                                loading ||
                                page >= (pagination.total_pages || 1)
                            }
                            onClick={() => setPage((current) => current + 1)}
                        >
                            Next
                        </button>

                    </div>
                </div>

            </div>
        </div>
    );
}

export default Bookings;
