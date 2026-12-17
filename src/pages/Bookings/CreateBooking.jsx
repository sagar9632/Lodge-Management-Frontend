
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Plus,
    Trash2,
    Users,
    CalendarDays,
    BedDouble,
    Save,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    X
} from "lucide-react";

import api from "../../services/api";
import "./CreateBooking.css";

const EMPTY_ROOM = {
    room_type_id: "",
    billing_type: "DAILY",
    room_id: "",
    tariff_id: ""
};

const getArray = (response, keys = []) => {
    const data = response?.data?.data ?? response?.data;

    if (Array.isArray(data)) return data;

    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
    }

    return [];
};

const formatDateTime = (value) => {
    if (!value) return "";

    // datetime-local value ko MySQL-friendly datetime format mein bhejo
    return value.length === 16 ? `${value}:00` : value;
};

function CreateBooking() {
    const navigate = useNavigate();

    const [guests, setGuests] = useState([]);
    const [roomTypes, setRoomTypes] = useState([]);
    const [tariffs, setTariffs] = useState([]);

    const [form, setForm] = useState({
        primary_guest_id: "",
        additional_guest_ids: [],
        booking_source: "WALK_IN",
        expected_checkin: "",
        expected_checkout: "",
        adults: 1,
        children: 0,
        special_requests: "",
        notes: ""
    });

    const [rooms, setRooms] = useState([{ ...EMPTY_ROOM }]);
    const [availableRooms, setAvailableRooms] = useState({});
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [checkingIndex, setCheckingIndex] = useState(null);
    const [toast, setToast] = useState(null);

    useEffect(() => {
        loadInitialData();
    }, []);

    // Show toast notification
    const showToast = (type, message) => {
        setToast({
            type,
            message
        });
    };

    // Automatically hide toast after 3 seconds
    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => {
            setToast(null);
        }, 3000);

        return () => clearTimeout(timer);
    }, [toast]);
    const loadInitialData = async () => {
        setInitialLoading(true);
        setToast(null);

        try {
            const [guestRes, typeRes, tariffRes] = await Promise.all([
                api.get("/guests"),
                api.get("/room-types"),
                api.get("/tariffs")
            ]);

            setGuests(
                getArray(guestRes, ["guests", "items"])
            );

            setRoomTypes(
                getArray(typeRes, ["room_types", "roomTypes", "items"])
            );

            setTariffs(
                getArray(tariffRes, ["tariffs", "items"])
            );
        } catch (err) {
            showToast(
                "error",
                err.response?.data?.message ||
                "Unable to load guests, room types or tariffs."
            );
        } finally {
            setInitialLoading(false);
        }
    };

    const updateForm = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const updateRoom = (index, field, value) => {
        setRooms((prev) =>
            prev.map((room, i) =>
                i === index
                    ? {
                        ...room,
                        [field]: value,
                        ...(field === "room_type_id" || field === "billing_type"
                            ? { room_id: "", tariff_id: "" }
                            : {})
                    }
                    : room
            )
        );

        if (field === "room_type_id" || field === "billing_type") {
            setAvailableRooms((prev) => ({
                ...prev,
                [index]: []
            }));
        }
    };

    const addRoom = () => {
        setRooms((prev) => [
            ...prev,
            { ...EMPTY_ROOM }
        ]);
    };

    const removeRoom = (index) => {
        if (rooms.length === 1) return;

        setRooms((prev) =>
            prev.filter((_, i) => i !== index)
        );

        setAvailableRooms({});
    };

    const checkAvailability = async (index) => {
        const room = rooms[index];

        if (!form.expected_checkin || !form.expected_checkout) {
            showToast("error", "Please select check-in and check-out first.");
            return;
        }

        if (new Date(form.expected_checkout) <= new Date(form.expected_checkin)) {
            showToast("error","Check-out must be later than check-in.");
            return;
        }

        if (!room.room_type_id) {
            showToast("error", `Please select room type for Room ${index + 1}.`);
            return;
        }

        setToast(null);
        setCheckingIndex(index);

        try {
            const response = await api.get("/rooms/availability", {
                params: {
                    check_in: formatDateTime(form.expected_checkin),
                    check_out: formatDateTime(form.expected_checkout),
                    billing_type: room.billing_type,
                    room_type_id: room.room_type_id
                }
            });

            const data = response.data?.data ?? response.data;

            const list = Array.isArray(data)
                ? data
                : data?.available_rooms ??
                  data?.rooms ??
                  data?.items ??
                  [];

            setAvailableRooms((prev) => ({
                ...prev,
                [index]: list
            }));

            if (!list.length) {
                showToast('error', `No available rooms found for Room ${index + 1}.`);
            }
        } catch (err) {
            showToast(
                'error',
                err.response?.data?.message ||
                "Unable to check room availability."
            );
        } finally {
            setCheckingIndex(null);
        }
    };

    const getRoomTariffs = (room) => {
        return tariffs.filter((tariff) => {
            const sameType =
                Number(tariff.room_type_id) === Number(room.room_type_id);

            const active =
                tariff.is_active === undefined ||
                tariff.is_active === 1 ||
                tariff.is_active === true;

            return sameType && active;
        });
    };

    const getGuestName = (guest) => {
        return guest.full_name || guest.name || `Guest #${guest.id}`;
    };

   
    const handleAdditionalGuests = (guestId, checked) => {
        setForm((prev) => ({
            ...prev,
            additional_guest_ids: checked
                ? [...prev.additional_guest_ids, Number(guestId)]
                : prev.additional_guest_ids.filter(
                    (id) => Number(id) !== Number(guestId)
                )
        }));
    };

    const validateForm = () => {
        if (!form.primary_guest_id) {
            return "Please select primary guest.";
        }

        if (!form.expected_checkin || !form.expected_checkout) {
            return "Please select check-in and check-out date/time.";
        }

        if (new Date(form.expected_checkout) <= new Date(form.expected_checkin)) {
            return "Check-out must be later than check-in.";
        }

        if (Number(form.adults) < 1) {
            return "At least one adult is required.";
        }

        if (!rooms.length) {
            return "Please add at least one room.";
        }

        for (let i = 0; i < rooms.length; i++) {
            const room = rooms[i];

            if (!room.room_type_id) {
                return `Please select room type for Room ${i + 1}.`;
            }

            if (!room.room_id) {
                return `Please select an available room for Room ${i + 1}.`;
            }

            if (!room.tariff_id) {
                return `Please select tariff for Room ${i + 1}.`;
            }
        }

        const roomIds = rooms.map((room) => Number(room.room_id));

        if (new Set(roomIds).size !== roomIds.length) {
            return "Same room cannot be selected more than once.";
        }

        return "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            showToast("error", validationError);
            return;
        }

        setLoading(true);
        setToast(null);
        setToast(null);

        const payload = {
            primary_guest_id: Number(form.primary_guest_id),
            additional_guest_ids: form.additional_guest_ids.map(Number),
            booking_source: form.booking_source,
            expected_checkin: formatDateTime(form.expected_checkin),
            expected_checkout: formatDateTime(form.expected_checkout),
            adults: Number(form.adults),
            children: Number(form.children),
            special_requests: form.special_requests.trim(),
            notes: form.notes.trim(),
            rooms: rooms.map((room) => ({
                room_id: Number(room.room_id),
                tariff_id: Number(room.tariff_id),
                billing_type: room.billing_type
            }))
        };

        try {
            const response = await api.post("/bookings", payload);

            if (response.data?.success) {
                showToast("Booking created successfully.");

                const bookingId = response.data.data?.id;

                setTimeout(() => {
                    if (bookingId) {
                        navigate(`/bookings/${bookingId}`);
                    } else {
                        navigate("/bookings");
                    }
                }, 800);
            } else {
                showToast(
                    "error",
                    response.data?.message || "Booking creation failed."
                );
            }
        } catch (err) {
            showToast('error', (
                err.response?.data?.message ||
                "Unable to create booking."
            ));
        } finally {
            setLoading(false);
        }
    };

    if (initialLoading) {
        return (
            <div className="create-booking-loading">
                <RefreshCw className="spin" size={22} />
                <span>Loading booking form...</span>
            </div>
        );
    }

    return (
        <div className="create-booking-page">

            <div className="create-booking-header">
                <div>
                    <button
                        type="button"
                        className="cb-back-btn"
                        onClick={() => navigate("/bookings")}
                    >
                        <ArrowLeft size={17} />
                        Back to Bookings
                    </button>

                    <h1>Create New Booking</h1>
                    <p>Create a new guest reservation and assign rooms.</p>
                </div>
            </div>

            {toast && (
                <div
                   className={`cb-toast cb-toast-${toast.type}`}
                    role="alert"
                >
                    <div className="cb-toast-icon">
                        {toast.type === "success"
                            ? <CheckCircle2 size={20} />
                            : <AlertCircle size={20} />
                        }
                    </div>

                    <div className="cb-toast-content">
                        <strong>
                            {toast.type === "success" ? "Success" : "Validation Error"}
                        </strong>
                        <span>{toast.message}</span>
                    </div>

                    <button
                        type="button"
                        className="cb-toast-close"
                        onClick={() => setToast(null)}
                        aria-label="Close notification"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit}>

                {/* GUEST INFORMATION */}
                <section className="cb-card">
                    <div className="cb-section-heading">
                        <Users size={20} />
                        <div>
                            <h2>Guest Information</h2>
                            <p>Select primary guest and additional guests.</p>
                        </div>
                    </div>

                    <div className="cb-grid">
                        <div className="cb-field">
                            <label>Primary Guest *</label>

                            <select
                                value={form.primary_guest_id}
                                onChange={(e) => {
                                    updateForm("primary_guest_id", e.target.value);

                                    setForm((prev) => ({
                                        ...prev,
                                        primary_guest_id: e.target.value,
                                        additional_guest_ids:
                                            prev.additional_guest_ids.filter(
                                                (id) => Number(id) !== Number(e.target.value)
                                            )
                                    }));
                                }}
                                required
                            >
                                <option value="">Select Primary Guest</option>

                                {guests.map((guest) => (
                                    <option key={guest.id} value={guest.id}>
                                        {getGuestName(guest)} - {guest.mobile}
                                    </option>
                                ))}
                            </select>

                            {guests.length === 0 && (
                                <small>No guests found. Add a guest first.</small>
                            )}
                        </div>

                        <div className="cb-field">
                            <label>Booking Source *</label>

                            <select
                                value={form.booking_source}
                                onChange={(e) =>
                                    updateForm("booking_source", e.target.value)
                                }
                            >
                                <option value="WALK_IN">Walk In</option>
                                <option value="PHONE">Phone</option>
                                <option value="WEBSITE">Website</option>
                                <option value="AGENT">Agent</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>
                    </div>

                    <div className="cb-field cb-additional-guests">
                        <label>Additional Guests</label>

                        <div className="cb-guest-list">
                            {guests
                                .filter(
                                    (guest) =>
                                        Number(guest.id) !==
                                        Number(form.primary_guest_id)
                                )
                                .map((guest) => (
                                    <label
                                        className="cb-guest-option"
                                        key={guest.id}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={form.additional_guest_ids.includes(
                                                Number(guest.id)
                                            )}
                                            onChange={(e) =>
                                                handleAdditionalGuests(
                                                    guest.id,
                                                    e.target.checked
                                                )
                                            }
                                        />

                                        <span>{getGuestName(guest)}</span>
                                        <small>{guest.mobile}</small>
                                    </label>
                                ))}
                        </div>
                    </div>
                </section>

                {/* BOOKING DETAILS */}
                <section className="cb-card">
                    <div className="cb-section-heading">
                        <CalendarDays size={20} />
                        <div>
                            <h2>Booking Details</h2>
                            <p>Select expected arrival and departure.</p>
                        </div>
                    </div>

                    <div className="cb-grid">
                        <div className="cb-field">
                            <label>Expected Check-in *</label>
                            <input
                                type="datetime-local"
                                value={form.expected_checkin}
                                onChange={(e) =>
                                    updateForm("expected_checkin", e.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="cb-field">
                            <label>Expected Check-out *</label>
                            <input
                                type="datetime-local"
                                value={form.expected_checkout}
                                onChange={(e) =>
                                    updateForm("expected_checkout", e.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="cb-field">
                            <label>Adults *</label>
                            <input
                                type="number"
                                min="1"
                                value={form.adults}
                                onChange={(e) =>
                                    updateForm("adults", e.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="cb-field">
                            <label>Children</label>
                            <input
                                type="number"
                                min="0"
                                value={form.children}
                                onChange={(e) =>
                                    updateForm("children", e.target.value)
                                }
                            />
                        </div>
                    </div>

                    <div className="cb-field">
                        <label>Special Requests</label>
                        <textarea
                            rows="3"
                            value={form.special_requests}
                            onChange={(e) =>
                                updateForm("special_requests", e.target.value)
                            }
                            placeholder="Any special guest requirements..."
                        />
                    </div>

                    <div className="cb-field">
                        <label>Internal Notes</label>
                        <textarea
                            rows="2"
                            value={form.notes}
                            onChange={(e) =>
                                updateForm("notes", e.target.value)
                            }
                            placeholder="Internal booking notes..."
                        />
                    </div>
                </section>

                {/* ROOM ASSIGNMENT */}
                <section className="cb-card">
                    <div className="cb-section-heading cb-room-heading">
                        <div className="cb-heading-left">
                            <BedDouble size={20} />
                            <div>
                                <h2>Room Assignment</h2>
                                <p>Add rooms and check availability.</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="cb-add-room-btn"
                            onClick={addRoom}
                        >
                            <Plus size={17} />
                            Add Room
                        </button>
                    </div>

                    {rooms.map((room, index) => {
                        const roomTariffs = getRoomTariffs(room);
                        const roomList = availableRooms[index] || [];

                        return (
                            <div className="cb-room-box" key={index}>
                                <div className="cb-room-title">
                                    <strong>Room {index + 1}</strong>

                                    {rooms.length > 1 && (
                                        <button
                                            type="button"
                                            className="cb-remove-room"
                                            onClick={() => removeRoom(index)}
                                        >
                                            <Trash2 size={16} />
                                            Remove
                                        </button>
                                    )}
                                </div>

                                <div className="cb-grid cb-room-grid">
                                    <div className="cb-field">
                                        <label>Room Type *</label>

                                        <select
                                            value={room.room_type_id}
                                            onChange={(e) =>
                                                updateRoom(
                                                    index,
                                                    "room_type_id",
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="">Select Room Type</option>

                                            {roomTypes.map((type) => (
                                                <option
                                                    key={type.id}
                                                    value={type.id}
                                                >
                                                    {type.type_name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="cb-field">
                                        <label>Billing Type *</label>

                                        <select
                                            value={room.billing_type}
                                            onChange={(e) =>
                                                updateRoom(
                                                    index,
                                                    "billing_type",
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="DAILY">Daily</option>
                                            <option value="HOURLY">Hourly</option>
                                        </select>
                                    </div>

                                    <div className="cb-field cb-availability-field">
                                        <label>Room Availability</label>

                                        <button
                                            type="button"
                                            className="cb-check-btn"
                                            onClick={() => checkAvailability(index)}
                                            disabled={checkingIndex === index}
                                        >
                                            <RefreshCw
                                                size={16}
                                                className={
                                                    checkingIndex === index
                                                        ? "spin"
                                                        : ""
                                                }
                                            />
                                            {checkingIndex === index
                                                ? "Checking..."
                                                : "Check Availability"}
                                        </button>
                                    </div>

                                    <div className="cb-field">
                                        <label>Available Room *</label>

                                        <select
                                            value={room.room_id}
                                            onChange={(e) =>
                                                updateRoom(
                                                    index,
                                                    "room_id",
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="">Select Room</option>

                                            {roomList.map((availableRoom) => (
                                                <option
                                                    key={availableRoom.id}
                                                    value={availableRoom.id}
                                                >
                                                    Room {availableRoom.room_number}
                                                    {availableRoom.floor_number
                                                        ? ` - Floor ${availableRoom.floor_number}`
                                                        : ""}
                                                </option>
                                            ))}
                                        </select>

                                        {roomList.length === 0 && (
                                            <small>
                                                Check availability to load rooms.
                                            </small>
                                        )}
                                    </div>

                                    <div className="cb-field">
                                        <label>Tariff *</label>

                                        <select
                                            value={room.tariff_id}
                                            onChange={(e) =>
                                                updateRoom(
                                                    index,
                                                    "tariff_id",
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="">Select Tariff</option>

                                            {roomTariffs.map((tariff) => (
                                                <option
                                                    key={tariff.id}
                                                    value={tariff.id}
                                                >
                                                    {tariff.tariff_name}
                                                    {" - "}
                                                    {room.billing_type === "HOURLY"
                                                        ? `₹${tariff.hourly_rate}/hour`
                                                        : `₹${tariff.daily_rate}/day`}
                                                </option>
                                            ))}
                                        </select>

                                        {room.room_type_id && roomTariffs.length === 0 && (
                                            <small>No active tariff found for this room type.</small>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </section>

                {/* FOOTER */}
                <div className="cb-form-footer">
                    <button
                        type="button"
                        className="cb-cancel-btn"
                        onClick={() => navigate("/bookings")}
                        disabled={loading}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="cb-submit-btn"
                        disabled={loading || guests.length === 0}
                    >
                        <Save size={17} />
                        {loading ? "Creating Booking..." : "Create Booking"}
                    </button>
                </div>

            </form>
        </div>
    );
}

export default CreateBooking;
