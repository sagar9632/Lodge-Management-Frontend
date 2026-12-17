
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    CalendarDays,
    Clock3,
    UserRound,
    Users,
    BedDouble,
    Phone,
    Mail,
    MapPin,
    CreditCard,
    FileText,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    LogIn,
    LogOut,
    XCircle,
    UserPlus,
    Star,
    Trash2,
    Plus,
    Pencil,
    X
} from "lucide-react";

import api from "../../services/api";
import "./BookingDetails.css";

const formatDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const formatStatus = (status) => {
    if (!status) return "Unknown";

    return status.replaceAll("_", " ");
};

function BookingDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [actionLoading, setActionLoading] = useState(false);
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [availableGuests, setAvailableGuests] = useState([]);
    const [selectedGuestId, setSelectedGuestId] = useState("");
    const [guestLoading, setGuestLoading] = useState(false);
    const [roomTypes, setRoomTypes] = useState([]);
    const [tariffs, setTariffs] = useState([]);

    const [roomModalOpen, setRoomModalOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState(null);

    const [roomForm, setRoomForm] = useState({
        room_type_id: "",
        billing_type: "DAILY",
        room_id: "",
        tariff_id: ""
    });

    const [availableRooms, setAvailableRooms] = useState([]);
    const [roomLoading, setRoomLoading] = useState(false);
    const [roomChecking, setRoomChecking] = useState(false);
    const fetchBooking = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(`/bookings/${id}`);

            if (response.data?.success) {
                setBooking(response.data.data);
            } else {
                setError("Unable to load booking details.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch booking details."
            );
        } finally {
            setLoading(false);
        }
    };

    const fetchAvailableGuests = async () => {
        try {
            const response = await api.get("/guests");

            if (response.data?.success) {
                const data = response.data.data;

                setAvailableGuests(
                    Array.isArray(data)
                        ? data
                        : Array.isArray(data?.guests)
                            ? data.guests
                            : []
                );
            }
        } catch (err) {
            console.error("Unable to load guests:", err);
        }
    };

    const getResponseArray = (response, keys = []) => {
    const data = response?.data?.data ?? response?.data;

    if (Array.isArray(data)) return data;

    for (const key of keys) {
        if (Array.isArray(data?.[key])) {
            return data[key];
        }
    }

    return [];
};

    const loadRoomFormData = async () => {
        try {
            const [typeRes, tariffRes] = await Promise.all([
                api.get("/room-types"),
                api.get("/tariffs")
            ]);

            setRoomTypes(
                getResponseArray(typeRes, ["room_types", "roomTypes", "items"])
            );

            setTariffs(
                getResponseArray(tariffRes, ["tariffs", "items"])
            );

        } catch (err) {
            window.alert(
                err.response?.data?.message ||
                "Unable to load room types and tariffs."
            );
        }
    };

    const updateRoomForm = (field, value) => {
        setRoomForm((prev) => ({
            ...prev,
            [field]: value,
            ...(field === "room_type_id" || field === "billing_type"
                ? { room_id: "", tariff_id: "" }
                : {})
        }));

        if (field === "room_type_id" || field === "billing_type") {
            setAvailableRooms([]);
        }
    };

    const getRoomTariffs = () => {
        return tariffs.filter((tariff) => {
            const sameType =
                Number(tariff.room_type_id) ===
                Number(roomForm.room_type_id);

            const active =
                tariff.is_active === undefined ||
                tariff.is_active === 1 ||
                tariff.is_active === true;

            const validRate =
                roomForm.billing_type === "HOURLY"
                    ? Number(tariff.hourly_rate) > 0
                    : Number(tariff.daily_rate) > 0;

            return sameType && active && validRate;
        });
    };

    const checkRoomAvailability = async () => {
        if (!booking?.expected_checkin || !booking?.expected_checkout) {
            window.alert("Booking check-in/check-out dates are missing.");
            return;
        }

        if (!roomForm.room_type_id) {
            window.alert("Please select room type.");
            return;
        }

        setRoomChecking(true);
        setAvailableRooms([]);
        setRoomForm((prev) => ({ ...prev, room_id: "", tariff_id: "" }));

        try {
            const response = await api.get("/rooms/availability", {
                params: {
                    check_in: booking.expected_checkin.slice(0, 19).replace("T", " "),
                    check_out: booking.expected_checkout.slice(0, 19).replace("T", " "),
                    billing_type: roomForm.billing_type,
                    room_type_id: roomForm.room_type_id
                }
            });

            const data = response.data?.data ?? response.data;

            const list = Array.isArray(data)
                ? data
                : data?.available_rooms ||
                data?.rooms ||
                data?.items ||
                [];

            setAvailableRooms(list);

            if (!list.length) {
                window.alert("No available rooms found for this room type.");
            }

        } catch (err) {
            window.alert(
                err.response?.data?.message ||
                "Unable to check room availability."
            );
        } finally {
            setRoomChecking(false);
        }
    };

    const openAddRoomModal = async () => {
    setEditingRoom(null);

    setRoomForm({
        room_type_id: "",
        billing_type: "DAILY",
        room_id: "",
        tariff_id: ""
    });

    setAvailableRooms([]);
    await loadRoomFormData();
    setRoomModalOpen(true);
};

const openChangeRoomModal = async (room) => {
    setEditingRoom(room);

    setRoomForm({
        room_type_id: String(room.room_type_id || ""),
        billing_type: room.billing_type || "DAILY",
        room_id: "",
        tariff_id: ""
    });

    setAvailableRooms([]);
    await loadRoomFormData();
    setRoomModalOpen(true);
};

const handleSaveRoom = async (e) => {
    e.preventDefault();

    if (!roomForm.room_type_id || !roomForm.room_id || !roomForm.tariff_id) {
        window.alert("Please complete all room details.");
        return;
    }

    const payload = {
        room_id: Number(roomForm.room_id),
        tariff_id: Number(roomForm.tariff_id),
        billing_type: roomForm.billing_type
    };

    try {
        setRoomLoading(true);

        const response = editingRoom
            ? await api.put(
                `/bookings/${id}/rooms/${editingRoom.booking_room_id}`,
                payload
            )
            : await api.post(`/bookings/${id}/rooms`, payload);

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to save room."
            );
        }

        window.alert(
            response.data.message || "Room assignment updated."
        );

        setRoomModalOpen(false);
        setEditingRoom(null);
        setAvailableRooms([]);

        await fetchBooking();

    } catch (err) {
        window.alert(
            err.response?.data?.message ||
            err.message ||
            "Unable to save room."
        );
    } finally {
        setRoomLoading(false);
    }
};

const handleRemoveRoom = async (room) => {
    if (!window.confirm(
        `Remove Room ${room.room_number} from this booking?`
    )) {
        return;
    }

    try {
        setRoomLoading(true);

        const response = await api.delete(
            `/bookings/${id}/rooms/${room.booking_room_id}`
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to remove room."
            );
        }

        window.alert(
            response.data.message || "Room removed successfully."
        );

        await fetchBooking();

    } catch (err) {
        window.alert(
            err.response?.data?.message ||
            err.message ||
            "Unable to remove room."
        );
    } finally {
        setRoomLoading(false);
    }
};

    const handleAddGuest = async () => {
    if (!selectedGuestId) {
        window.alert("Please select a guest first.");
        return;
    }

    try {
        setGuestLoading(true);

        const response = await api.post(`/bookings/${id}/guests`, {
            guest_id: Number(selectedGuestId)
        });

        if (!response.data?.success) {
            throw new Error(response.data?.message || "Unable to add guest.");
        }

        window.alert(response.data.message || "Guest added successfully.");

        setSelectedGuestId("");
        await fetchBooking();
        await fetchAvailableGuests();

    } catch (err) {
        window.alert(
            err.response?.data?.message ||
            err.message ||
            "Unable to add guest."
        );
    } finally {
        setGuestLoading(false);
    }
};

    const handleMakePrimary = async (guest) => {
        if (Number(guest.is_primary) === 1) return;

        if (!window.confirm(`Make ${guest.full_name} the primary guest?`)) {
            return;
        }

        try {
            setGuestLoading(true);

            const response = await api.patch(
                `/bookings/${id}/primary-guest`,
                { guest_id: Number(guest.guest_id) }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to change primary guest."
                );
            }

            window.alert(response.data.message || "Primary guest updated.");

            await fetchBooking();

        } catch (err) {
            window.alert(
                err.response?.data?.message ||
                err.message ||
                "Unable to change primary guest."
            );
        } finally {
            setGuestLoading(false);
        }
    };

    const handleRemoveGuest = async (guest) => {
        if (Number(guest.is_primary) === 1) {
            window.alert("Primary guest cannot be removed.");
            return;
        }

        if (!window.confirm(`Remove ${guest.full_name} from this booking?`)) {
            return;
        }

        try {
            setGuestLoading(true);

            const response = await api.delete(
                `/bookings/${id}/guests/${guest.booking_guest_id}`
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to remove guest."
                );
            }

            window.alert(response.data.message || "Guest removed successfully.");

            await fetchBooking();
            await fetchAvailableGuests();

        } catch (err) {
            window.alert(
                err.response?.data?.message ||
                err.message ||
                "Unable to remove guest."
            );
        } finally {
            setGuestLoading(false);
        }
    };

    const handleBookingAction = async (action) => {
    const actionConfig = {
        confirm: {
            endpoint: `/bookings/${id}/confirm`,
            message: "Are you sure you want to confirm this booking?"
        },
        cancel: {
            endpoint: `/bookings/${id}/cancel`,
            message: "Are you sure you want to cancel this booking?"
        },
        checkin: {
            endpoint: `/bookings/${id}/check-in`,
            message: "Proceed with guest check-in?"
        },
        checkout: {
            endpoint: `/bookings/${id}/check-out`,
            message: "Proceed with guest check-out?"
        }
    };

    const config = actionConfig[action];

    if (!config) return;

    let cancellationReason = "";

    if (!window.confirm(config.message)) return;

    if (action === "cancel") {
        const reason = window.prompt(
            "Enter cancellation reason (optional):"
        );

        if (reason === null) return;

        cancellationReason = reason.trim();
    }

    try {
        setActionLoading(true);

        const payload = action === "cancel"
            ? { cancellation_reason: cancellationReason }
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

        await fetchBooking();

    } catch (err) {
        window.alert(
            err.response?.data?.message ||
            err.message ||
            "Unable to update booking."
        );
    } finally {
        setActionLoading(false);
    }
};

    useEffect(() => {
        fetchBooking();
        fetchAvailableGuests();
    }, [id]);

    if (loading) {
        return (
            <div className="booking-details-loading">
                <RefreshCw size={22} className="spin" />
                <span>Loading booking details...</span>
            </div>
        );
    }

    if (error || !booking) {
        return (
            <div className="booking-details-error">
                <AlertCircle size={24} />
                <h3>Unable to load booking</h3>
                <p>{error || "Booking not found."}</p>

                <button onClick={fetchBooking}>
                    <RefreshCw size={16} />
                    Retry
                </button>

                <button
                    className="bd-secondary-btn"
                    onClick={() => navigate("/bookings")}
                >
                    Back to Bookings
                </button>
            </div>
        );
    }

    const primaryGuest = booking.primary_guest || {};
    const guests = booking.guests || [];
    const rooms = booking.rooms || [];

    return (
        <div className="booking-details-page">

            {/* Header */}
            <div className="bd-page-header">
                <div className="bd-heading-left">
                    <button
                        className="bd-back-btn"
                        onClick={() => navigate("/bookings")}
                        title="Back to bookings"
                    >
                        <ArrowLeft size={19} />
                    </button>

                    <div>
                        <h2>Booking Details</h2>
                        <p>View complete booking information</p>
                    </div>
                </div>

                <button
                    className="bd-refresh-btn"
                    onClick={fetchBooking}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* Booking Summary */}
            <div className="bd-summary-card">
                <div>
                    <span className="bd-label">Booking Number</span>
                    <h2>{booking.booking_no}</h2>
                    <span className="bd-created">
                        Created: {formatDate(booking.created_at)}
                    </span>
                </div>

                <div className="bd-summary-right">
                    <span className={`bd-status bd-status-${booking.booking_status?.toLowerCase()}`}>
                        {formatStatus(booking.booking_status)}
                    </span>
                    <span className="bd-source">
                        Source: {formatStatus(booking.booking_source)}
                    </span>
                </div>
            </div>

            {/* Booking Actions */}
            <div className="bd-actions-card">
                <div>
                    <h3>Booking Actions</h3>
                    <p>Manage booking status</p>
                </div>

                <div className="bd-actions-buttons">

                    {booking.booking_status === "PENDING" && (
                        <>
                            <button
                                type="button"
                                className="bd-action-btn bd-confirm-btn"
                                disabled={actionLoading}
                                onClick={() => handleBookingAction("confirm")}
                            >
                                <CheckCircle2 size={17} />
                                Confirm Booking
                            </button>

                            <button
                                type="button"
                                className="bd-action-btn bd-cancel-btn"
                                disabled={actionLoading}
                                onClick={() => handleBookingAction("cancel")}
                            >
                                <XCircle size={17} />
                                Cancel Booking
                            </button>
                        </>
                    )}

                    {booking.booking_status === "CONFIRMED" && (
                        <>
                            <button
                                type="button"
                                className="bd-action-btn bd-checkin-btn"
                                disabled={actionLoading}
                                onClick={() => handleBookingAction("checkin")}
                            >
                                <LogIn size={17} />
                                Check-in
                            </button>

                            <button
                                type="button"
                                className="bd-action-btn bd-cancel-btn"
                                disabled={actionLoading}
                                onClick={() => handleBookingAction("cancel")}
                            >
                                <XCircle size={17} />
                                Cancel Booking
                            </button>
                        </>
                    )}

                    {booking.booking_status === "CHECKED_IN" && (
                        <button
                            type="button"
                            className="bd-action-btn bd-checkout-btn"
                            disabled={actionLoading}
                            onClick={() => handleBookingAction("checkout")}
                        >
                            <LogOut size={17} />
                            Check-out
                        </button>
                    )}

                    {["CHECKED_OUT", "CANCELLED", "NO_SHOW"].includes(
                        booking.booking_status
                    ) && (
                        <span className="bd-no-actions">
                            No further actions available.
                        </span>
                    )}

                </div>
            </div>

            
            {/* Guest Management */}
            <section className="bd-card">

                <div className="bd-guest-management-header">
                    <div className="bd-section-heading">
                        <Users size={19} />
                        <h3>Guest Management ({guests.length})</h3>
                    </div>

                    {["PENDING", "CONFIRMED"].includes(booking.booking_status) && (
                        <span className="bd-guest-management-hint">
                            Manage booking guests
                        </span>
                    )}
                </div>

                {/* Add Guest */}
                {["PENDING", "CONFIRMED"].includes(booking.booking_status) && (
                    <div className="bd-add-guest">

                        <div className="bd-add-guest-title">
                            <UserPlus size={18} />
                            <strong>Add Existing Guest</strong>
                        </div>

                        <div className="bd-add-guest-controls">
                            <select
                                value={selectedGuestId}
                                onChange={(e) => setSelectedGuestId(e.target.value)}
                                disabled={guestLoading}
                            >
                                <option value="">Select Guest</option>

                                {availableGuests
                                    .filter((guest) =>
                                        !guests.some(
                                            (bookingGuest) =>
                                                Number(bookingGuest.guest_id) ===
                                                Number(guest.id)
                                        )
                                    )
                                    .map((guest) => (
                                        <option key={guest.id} value={guest.id}>
                                            {guest.full_name} - {guest.mobile}
                                        </option>
                                    ))}
                            </select>

                            <button
                                type="button"
                                className="bd-add-guest-btn"
                                onClick={handleAddGuest}
                                disabled={guestLoading || !selectedGuestId}
                            >
                                <UserPlus size={16} />
                                {guestLoading ? "Processing..." : "Add Guest"}
                            </button>
                        </div>
                    </div>
                )}

                {/* Guests Table */}
                <div className="bd-table-wrapper">
                    <table className="bd-table">
                        <thead>
                            <tr>
                                <th>Guest Name</th>
                                <th>Mobile</th>
                                <th>ID Type</th>
                                <th>Role</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {guests.length > 0 ? (
                                guests.map((guest) => {
                                    const isPrimary = Number(guest.is_primary) === 1;

                                    return (
                                        <tr key={guest.booking_guest_id}>
                                            <td>
                                                <strong>{guest.full_name}</strong>
                                                <small>{guest.guest_code}</small>
                                            </td>

                                            <td>{guest.mobile || "—"}</td>

                                            <td>{guest.id_type || "—"}</td>

                                            <td>
                                                <span className={`bd-guest-role ${isPrimary ? "primary" : ""}`}>
                                                    {isPrimary ? "Primary" : "Additional"}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="bd-guest-actions">

                                                    {!isPrimary &&
                                                        ["PENDING", "CONFIRMED"].includes(booking.booking_status) && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="bd-guest-action-btn make-primary"
                                                                    title="Make Primary Guest"
                                                                    disabled={guestLoading}
                                                                    onClick={() => handleMakePrimary(guest)}
                                                                >
                                                                    <Star size={15} />
                                                                    Primary
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="bd-guest-action-btn remove-guest"
                                                                    title="Remove Guest"
                                                                    disabled={guestLoading}
                                                                    onClick={() => handleRemoveGuest(guest)}
                                                                >
                                                                    <Trash2 size={15} />
                                                                    Remove
                                                                </button>
                                                            </>
                                                        )}

                                                    {isPrimary && (
                                                        <span className="bd-primary-protected">
                                                            <Star size={14} />
                                                            Protected
                                                        </span>
                                                    )}

                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="bd-empty">
                                        No guests found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

            </section>


            {/* Primary Guest */}
            <section className="bd-card">
                <div className="bd-section-heading">
                    <UserRound size={19} />
                    <h3>Primary Guest</h3>
                </div>

                <div className="bd-guest-profile">
                    <div className="bd-guest-avatar">
                        {(primaryGuest.full_name || booking.primary_guest_name || "G")
                            .charAt(0).toUpperCase()}
                    </div>

                    <div className="bd-guest-main">
                        <h4>{primaryGuest.full_name || booking.primary_guest_name || "—"}</h4>
                        <span>{primaryGuest.guest_code || booking.primary_guest_code || "—"}</span>
                    </div>
                </div>

                <div className="bd-info-grid">
                    <div className="bd-info-item">
                        <span><Phone size={14} /> Mobile</span>
                        <strong>{primaryGuest.mobile || booking.primary_guest_mobile || "—"}</strong>
                    </div>

                    <div className="bd-info-item">
                        <span><Mail size={14} /> Email</span>
                        <strong>{primaryGuest.email || booking.primary_guest_email || "—"}</strong>
                    </div>

                    <div className="bd-info-item">
                        <span><MapPin size={14} /> Address</span>
                        <strong>
                            {[
                                primaryGuest.address || booking.primary_guest_address,
                                primaryGuest.city || booking.primary_guest_city,
                                primaryGuest.state || booking.primary_guest_state,
                                primaryGuest.country || booking.primary_guest_country
                            ].filter(Boolean).join(", ") || "—"}
                        </strong>
                    </div>

                    <div className="bd-info-item">
                        <span><CreditCard size={14} /> ID Proof</span>
                        <strong>
                            {primaryGuest.id_type || booking.primary_guest_id_type || "—"}
                            {" "}
                            {primaryGuest.id_number || booking.primary_guest_id_number || ""}
                        </strong>
                    </div>
                </div>
            </section>

            {/* All Guests */}
            <section className="bd-card">
                <div className="bd-section-heading">
                    <Users size={19} />
                    <h3>Guests ({guests.length})</h3>
                </div>

                <div className="bd-table-wrapper">
                    <table className="bd-table">
                        <thead>
                            <tr>
                                <th>Guest Name</th>
                                <th>Mobile</th>
                                <th>ID Type</th>
                                <th>Role</th>
                            </tr>
                        </thead>

                        <tbody>
                            {guests.length > 0 ? guests.map((guest) => (
                                <tr key={guest.booking_guest_id}>
                                    <td>
                                        <strong>{guest.full_name}</strong>
                                        <small>{guest.guest_code}</small>
                                    </td>
                                    <td>{guest.mobile || "—"}</td>
                                    <td>{guest.id_type || "—"}</td>
                                    <td>
                                        <span className={`bd-guest-role ${Number(guest.is_primary) === 1 ? "primary" : ""}`}>
                                            {Number(guest.is_primary) === 1 ? "Primary" : "Additional"}
                                        </span>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="bd-empty">
                                        No guests found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Assigned Rooms */}
            <section className="bd-card">
                <div className="bd-room-management-header">
                    <div className="bd-section-heading">
                        <BedDouble size={19} />
                        <h3>Assigned Rooms ({rooms.filter(
                            (room) => room.room_booking_status !== "CANCELLED"
                        ).length})</h3>
                    </div>

                    {["PENDING", "CONFIRMED"].includes(booking.booking_status) && (
                        <button
                            type="button"
                            className="bd-add-room-btn"
                            onClick={openAddRoomModal}
                            disabled={roomLoading}
                        >
                            <Plus size={17} />
                            Add Room
                        </button>
                    )}
                </div>
                {roomModalOpen && (
                    <div className="bd-modal-overlay">
                        <div className="bd-room-modal">

                            <div className="bd-modal-header">
                                <div>
                                    <h3>{editingRoom ? "Change Room" : "Add Room"}</h3>
                                    <p>
                                        {editingRoom
                                            ? `Replace Room ${editingRoom.room_number}`
                                            : "Assign another room to this booking."}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="bd-modal-close"
                                    onClick={() => setRoomModalOpen(false)}
                                    disabled={roomLoading}
                                >
                                    <X size={19} />
                                </button>
                            </div>

                            <form onSubmit={handleSaveRoom}>

                                <div className="bd-modal-field">
                                    <label>Room Type *</label>

                                    <select
                                        value={roomForm.room_type_id}
                                        onChange={(e) =>
                                            updateRoomForm("room_type_id", e.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Select Room Type</option>

                                        {roomTypes.map((type) => (
                                            <option key={type.id} value={type.id}>
                                                {type.type_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="bd-modal-field">
                                    <label>Billing Type *</label>

                                    <select
                                        value={roomForm.billing_type}
                                        onChange={(e) =>
                                            updateRoomForm("billing_type", e.target.value)
                                        }
                                    >
                                        <option value="DAILY">Daily</option>
                                        <option value="HOURLY">Hourly</option>
                                    </select>
                                </div>

                                <div className="bd-modal-field">
                                    <label>Room Availability</label>

                                    <button
                                        type="button"
                                        className="bd-check-availability-btn"
                                        onClick={checkRoomAvailability}
                                        disabled={roomChecking}
                                    >
                                        <RefreshCw
                                            size={16}
                                            className={roomChecking ? "spin" : ""}
                                        />
                                        {roomChecking ? "Checking..." : "Check Availability"}
                                    </button>
                                </div>

                                <div className="bd-modal-field">
                                    <label>Available Room *</label>

                                    <select
                                        value={roomForm.room_id}
                                        onChange={(e) =>
                                            updateRoomForm("room_id", e.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Select Room</option>

                                        {availableRooms.map((room) => (
                                            <option key={room.id} value={room.id}>
                                                Room {room.room_number}
                                                {room.floor_number
                                                    ? ` - Floor ${room.floor_number}`
                                                    : ""}
                                            </option>
                                        ))}
                                    </select>

                                    {!availableRooms.length && (
                                        <small>Check availability to load rooms.</small>
                                    )}
                                </div>

                                <div className="bd-modal-field">
                                    <label>Tariff *</label>

                                    <select
                                        value={roomForm.tariff_id}
                                        onChange={(e) =>
                                            updateRoomForm("tariff_id", e.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Select Tariff</option>

                                        {getRoomTariffs().map((tariff) => (
                                            <option key={tariff.id} value={tariff.id}>
                                                {tariff.tariff_name} - ₹
                                                {roomForm.billing_type === "HOURLY"
                                                    ? `${tariff.hourly_rate}/hour`
                                                    : `${tariff.daily_rate}/day`}
                                            </option>
                                        ))}
                                    </select>

                                    {roomForm.room_type_id &&
                                        getRoomTariffs().length === 0 && (
                                            <small>
                                                No active tariff available for this selection.
                                            </small>
                                        )}
                                </div>

                                <div className="bd-modal-footer">
                                    <button
                                        type="button"
                                        className="bd-modal-cancel"
                                        onClick={() => setRoomModalOpen(false)}
                                        disabled={roomLoading}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="bd-modal-submit"
                                        disabled={
                                            roomLoading ||
                                            !roomForm.room_id ||
                                            !roomForm.tariff_id
                                        }
                                    >
                                        {roomLoading
                                            ? "Saving..."
                                            : editingRoom
                                                ? "Change Room"
                                                : "Assign Room"}
                                    </button>
                                </div>

                            </form>
                        </div>
                    </div>
                )}
                {rooms.length > 0 ? (
                    <div className="bd-room-list">
                        {rooms.map((room) => (
                            <div className="bd-room-card" key={room.booking_room_id}>
                                <div className="bd-room-header">
                                    <div>
                                        <span className="bd-label">Room Number</span>
                                        <h3>{room.room_number}</h3>
                                        <p>{room.room_type_name || "Room Type"}</p>
                                    </div>

                                    <span className={`bd-room-status bd-room-${room.room_booking_status?.toLowerCase()}`}>
                                        {formatStatus(room.room_booking_status)}
                                    </span>
                                </div>
                                {room.room_booking_status === "RESERVED" &&
                                    ["PENDING", "CONFIRMED"].includes(booking.booking_status) && (
                                        <div className="bd-room-actions">
                                            <button
                                                type="button"
                                                className="bd-room-action-btn change"
                                                onClick={() => openChangeRoomModal(room)}
                                                disabled={roomLoading}
                                            >
                                                <Pencil size={15} />
                                                Change Room
                                            </button>

                                            <button
                                                type="button"
                                                className="bd-room-action-btn remove"
                                                onClick={() => handleRemoveRoom(room)}
                                                disabled={roomLoading}
                                            >
                                                <Trash2 size={15} />
                                                Remove Room
                                            </button>
                                        </div>
                                    )}
                                <div className="bd-info-grid">
                                    <div className="bd-info-item">
                                        <span>Floor</span>
                                        <strong>{room.floor_number || "—"}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Tariff</span>
                                        <strong>{room.tariff_name || "—"}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Billing Type</span>
                                        <strong>{formatStatus(room.billing_type)}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Hourly Rate</span>
                                        <strong>₹{Number(room.hourly_rate || 0).toFixed(2)}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Daily Rate</span>
                                        <strong>₹{Number(room.daily_rate || 0).toFixed(2)}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Expected Check-in</span>
                                        <strong>{formatDate(room.expected_checkin)}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Expected Check-out</span>
                                        <strong>{formatDate(room.expected_checkout)}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Actual Check-in</span>
                                        <strong>{formatDate(room.actual_checkin)}</strong>
                                    </div>

                                    <div className="bd-info-item">
                                        <span>Actual Check-out</span>
                                        <strong>{formatDate(room.actual_checkout)}</strong>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="bd-empty">No rooms assigned to this booking.</p>
                )}
            </section>

            {/* Notes */}
            <section className="bd-card">
                <div className="bd-section-heading">
                    <FileText size={19} />
                    <h3>Additional Information</h3>
                </div>

                <div className="bd-notes-grid">
                    <div>
                        <span>Special Requests</span>
                        <p>{booking.special_requests || "No special requests."}</p>
                    </div>

                    <div>
                        <span>Notes</span>
                        <p>{booking.notes || "No additional notes."}</p>
                    </div>
                </div>
            </section>

        </div>
    );
}

export default BookingDetails;
