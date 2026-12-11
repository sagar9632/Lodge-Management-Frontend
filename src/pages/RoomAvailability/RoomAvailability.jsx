
import { useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    CalendarDays,
    Clock,
    CheckCircle2,
    XCircle,
    BedDouble,
    AlertTriangle
} from "lucide-react";

import api from "../../services/api";
import "./RoomAvailability.css";

const formatDateTime = (date) => {
    const pad = (value) => String(value).padStart(2, "0");

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const getDefaultDates = () => {
    const checkIn = new Date();
    checkIn.setMinutes(0, 0, 0);
    checkIn.setHours(checkIn.getHours() + 1);

    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + 1);

    return {
        check_in: formatDateTime(checkIn),
        check_out: formatDateTime(checkOut)
    };
};

const RoomAvailability = () => {
    const [dates, setDates] = useState(getDefaultDates);
    const [billingType, setBillingType] = useState("DAILY");
    const [roomTypeId, setRoomTypeId] = useState("");

    const [roomTypes, setRoomTypes] = useState([]);
    const [availableRooms, setAvailableRooms] = useState([]);
    const [unavailableRooms, setUnavailableRooms] = useState([]);
    const [summary, setSummary] = useState({
        total_rooms: 0,
        available_rooms: 0,
        unavailable_rooms: 0
    });

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchRoomTypes = async () => {
        try {
            const response = await api.get("/room-types?active=true");
            const data = response.data;

            setRoomTypes(
                Array.isArray(data)
                    ? data
                    : data.room_types || data.data || []
            );
        } catch (err) {
            console.error("Room types error:", err);
        }
    };

    const fetchAvailability = async () => {
        if (!dates.check_in || !dates.check_out) {
            setError("Please select check-in and check-out date/time.");
            return;
        }

        if (new Date(dates.check_out) <= new Date(dates.check_in)) {
            setError("Check-out must be later than check-in.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const params = {
                check_in: dates.check_in,
                check_out: dates.check_out,
                billing_type: billingType
            };

            if (roomTypeId) {
                params.room_type_id = roomTypeId;
            }

            const response = await api.get("/rooms/availability", {
                params
            });

            const data = response.data;

            if (!data.success) {
                throw new Error(data.message || "Unable to fetch availability.");
            }

            setAvailableRooms(data.available_rooms || []);
            setUnavailableRooms(data.unavailable_rooms || []);
            setSummary(data.summary || {
                total_rooms: 0,
                available_rooms: 0,
                unavailable_rooms: 0
            });

            setLastUpdated(new Date());
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to fetch room availability."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRoomTypes();
        fetchAvailability();
    }, []);

    const allRooms = useMemo(() => {
        const available = availableRooms.map((room) => ({
            ...room,
            availability_status: "AVAILABLE"
        }));

        const unavailable = unavailableRooms.map((room) => ({
            ...room,
            availability_status: "UNAVAILABLE"
        }));

        return [...available, ...unavailable];
    }, [availableRooms, unavailableRooms]);

    const filteredRooms = useMemo(() => {
        return allRooms.filter((room) => {
            const matchesSearch =
                String(room.room_number || "")
                    .toLowerCase()
                    .includes(search.toLowerCase()) ||
                String(room.room_type || "")
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "ALL" ||
                room.availability_status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [allRooms, search, statusFilter]);

    const handleDateChange = (field, value) => {
        setDates((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const getReasonLabel = (room) => {
        if (room.unavailable_reason === "BOOKING_OVERLAP") {
            return "Booking overlap";
        }

        return room.unavailable_reason || room.operational_status || "Unavailable";
    };

    return (
        <div className="availability-page">
            <div className="availability-header">
                <div>
                    <h1>Room Availability</h1>
                    <p>Check room availability for your selected stay period.</p>
                </div>

                <button
                    className="availability-refresh"
                    onClick={fetchAvailability}
                    disabled={loading}
                >
                    <RefreshCw size={17} className={loading ? "spinning" : ""} />
                    Refresh
                </button>
            </div>

            <div className="availability-filter-panel">
                <div className="availability-field">
                    <label>
                        <CalendarDays size={15} /> Check-in
                    </label>
                    <input
                        type="datetime-local"
                        value={dates.check_in}
                        onChange={(e) =>
                            handleDateChange("check_in", e.target.value)
                        }
                    />
                </div>

                <div className="availability-field">
                    <label>
                        <CalendarDays size={15} /> Check-out
                    </label>
                    <input
                        type="datetime-local"
                        value={dates.check_out}
                        onChange={(e) =>
                            handleDateChange("check_out", e.target.value)
                        }
                    />
                </div>

                <div className="availability-field">
                    <label>
                        <Clock size={15} /> Billing Type
                    </label>
                    <select
                        value={billingType}
                        onChange={(e) => setBillingType(e.target.value)}
                    >
                        <option value="DAILY">Daily</option>
                        <option value="HOURLY">Hourly</option>
                    </select>
                </div>

                <div className="availability-field">
                    <label>
                        <BedDouble size={15} /> Room Type
                    </label>
                    <select
                        value={roomTypeId}
                        onChange={(e) => setRoomTypeId(e.target.value)}
                    >
                        <option value="">All Room Types</option>
                        {roomTypes.map((type) => (
                            <option key={type.id} value={type.id}>
                                {type.type_name}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    className="availability-search-btn"
                    onClick={fetchAvailability}
                    disabled={loading}
                >
                    <Search size={17} />
                    Check Availability
                </button>
            </div>

            {error && (
                <div className="availability-error">
                    <AlertTriangle size={18} />
                    {error}
                </div>
            )}

            <div className="availability-stats">
                <div className="availability-stat-card">
                    <div className="availability-stat-icon total">
                        <BedDouble size={21} />
                    </div>
                    <div>
                        <span>Total Rooms</span>
                        <h2>{summary.total_rooms}</h2>
                    </div>
                </div>

                <div className="availability-stat-card">
                    <div className="availability-stat-icon available">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                        <span>Available</span>
                        <h2>{summary.available_rooms}</h2>
                    </div>
                </div>

                <div className="availability-stat-card">
                    <div className="availability-stat-icon unavailable">
                        <XCircle size={21} />
                    </div>
                    <div>
                        <span>Unavailable</span>
                        <h2>{summary.unavailable_rooms}</h2>
                    </div>
                </div>
            </div>

            <div className="availability-list-panel">
                <div className="availability-list-header">
                    <div>
                        <h2>Room List</h2>
                        <p>
                            {lastUpdated
                                ? `Last checked: ${lastUpdated.toLocaleTimeString()}`
                                : "Select your stay period and check availability."}
                        </p>
                    </div>

                    <div className="availability-list-controls">
                        <div className="availability-search-input">
                            <Search size={16} />
                            <input
                                type="text"
                                placeholder="Search room..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="ALL">All Rooms</option>
                            <option value="AVAILABLE">Available</option>
                            <option value="UNAVAILABLE">Unavailable</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="availability-empty">
                        Checking room availability...
                    </div>
                ) : filteredRooms.length === 0 ? (
                    <div className="availability-empty">
                        No rooms found for the selected filters.
                    </div>
                ) : (
                    <div className="availability-table-wrapper">
                        <table className="availability-table">
                            <thead>
                                <tr>
                                    <th>Room</th>
                                    <th>Room Type</th>
                                    <th>Floor</th>
                                    <th>Operational Status</th>
                                    <th>Availability</th>
                                    <th>Reason</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredRooms.map((room) => (
                                    <tr key={room.id}>
                                        <td>
                                            <strong>{room.room_number}</strong>
                                        </td>
                                        <td>{room.room_type || "-"}</td>
                                        <td>{room.floor_number || "-"}</td>
                                        <td>
                                            <span className={`operational-badge ${String(room.operational_status || "").toLowerCase()}`}>
                                                {room.operational_status || "-"}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`availability-badge ${room.availability_status.toLowerCase()}`}>
                                                {room.availability_status === "AVAILABLE"
                                                    ? "Available"
                                                    : "Unavailable"}
                                            </span>
                                        </td>
                                        <td>
                                            {room.availability_status === "AVAILABLE"
                                                ? "-"
                                                : getReasonLabel(room)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RoomAvailability;
