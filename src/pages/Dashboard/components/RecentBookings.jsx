import { CalendarDays, Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const RecentBookings = ({ bookings = [] }) => {
    const navigate = useNavigate();

    return (
        <div className="dashboard-panel recent-bookings-panel">
            <div className="panel-heading">
                <div>
                    <h3>Recent Bookings</h3>
                    <p>Latest reservations at your property</p>
                </div>

                <button
                    className="view-all-btn"
                    onClick={() => navigate("/bookings")}
                >
                    View All <Eye size={15} />
                </button>
            </div>

            {bookings.length === 0 ? (
                <div className="empty-bookings">
                    <CalendarDays size={30} />
                    <p>No bookings found</p>
                </div>
            ) : (
                <div className="bookings-table-wrapper">
                    <table className="bookings-table">
                        <thead>
                            <tr>
                                <th>Booking</th>
                                <th>Guest</th>
                                <th>Room</th>
                                <th>Check-in</th>
                                <th>Check-out</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {bookings.map((booking, index) => {
                                const bookingId = booking.id ?? index;
                                const status = booking.booking_status || "PENDING";

                                return (
                                    <tr key={bookingId}>
                                        <td>
                                            <strong>
                                                {booking.booking_number ||
                                                    booking.booking_no ||
                                                    `#${bookingId}`}
                                            </strong>
                                        </td>

                                        <td>
                                            {booking.guest_name ||
                                                booking.full_name ||
                                                "—"}
                                        </td>

                                        <td>
                                            {booking.room_number ||
                                                booking.room_name ||
                                                "—"}
                                        </td>

                                        <td>
                                            {formatDate(
                                                booking.expected_check_in ||
                                                booking.check_in
                                            )}
                                        </td>

                                        <td>
                                            {formatDate(
                                                booking.expected_check_out ||
                                                booking.check_out
                                            )}
                                        </td>

                                        <td>
                                            <span
                                                className={`booking-status status-${status.toLowerCase()}`}
                                            >
                                                {status.replaceAll("_", " ")}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default RecentBookings;