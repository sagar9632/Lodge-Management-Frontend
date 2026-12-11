
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    Pencil,
    X,
    DoorOpen,
    CheckCircle2,
    AlertCircle,
    Wrench,
    LoaderCircle
} from "lucide-react";

import api from "../../services/api";
import "./Rooms.css";

const EMPTY_FORM = {
    room_type_id: "",
    room_number: "",
    floor_number: "",
    operational_status: "CLEAN",
    notes: ""
};

const STATUS_OPTIONS = [
    "CLEAN",
    "DIRTY",
    "MAINTENANCE",
    "INACTIVE"
];

const getList = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.rooms)) return response.rooms;
    return [];
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

function Rooms() {
    const [rooms, setRooms] = useState([]);
    const [statsRooms, setStatsRooms] = useState([]);
    const [roomTypes, setRoomTypes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [typeFilter, setTypeFilter] = useState("ALL");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");

    const fetchRooms = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {};
            if (search.trim()) params.search = search.trim();
            if (statusFilter !== "ALL") params.status = statusFilter;
            if (typeFilter !== "ALL") params.room_type_id = typeFilter;

            const response = await api.get("/rooms", { params });
            setRooms(getList(response.data));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter, typeFilter]);

    const fetchRoomStats = useCallback(async () => {
        try {
            const response = await api.get("/rooms");
            setStatsRooms(getList(response.data));
        } catch (err) {
            console.error("Room statistics fetch error:", err);
        }
    }, []);

    const fetchRoomTypes = useCallback(async () => {
        try {
            const response = await api.get("/room-types", {
                params: { active: true }
            });
            setRoomTypes(getList(response.data));
        } catch (err) {
            console.error("Room types fetch error:", err);
        }
    }, []);

    useEffect(() => {
        fetchRooms();
    }, [fetchRooms]);

    useEffect(() => {
        fetchRoomStats();
    }, [fetchRoomStats]);

    useEffect(() => {
        fetchRoomTypes();
    }, [fetchRoomTypes]);

    const stats = useMemo(() => ({
        total: statsRooms.length,

        clean: statsRooms.filter((room) =>
            room.operational_status === "CLEAN" &&
            !Boolean(Number(room.is_occupied))
        ).length,

        occupied: statsRooms.filter((room) =>
            Boolean(Number(room.is_occupied))
        ).length,

        maintenance: statsRooms.filter((room) =>
            room.operational_status === "MAINTENANCE"
        ).length
    }), [statsRooms]);

    const openAddModal = () => {
        setEditingRoom(null);
        setForm(EMPTY_FORM);
        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (room) => {
        setEditingRoom(room);
        setForm({
            room_type_id: String(room.room_type_id ?? ""),
            room_number: room.room_number ?? "",
            floor_number: room.floor_number ?? "",
            operational_status: room.operational_status ?? "CLEAN",
            notes: room.notes ?? ""
        });
        setFormError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;
        setModalOpen(false);
        setEditingRoom(null);
        setForm(EMPTY_FORM);
        setFormError("");
    };

    const handleFormChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({
            ...current,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError("");

        if (!form.room_type_id) {
            setFormError("Please select a room type.");
            return;
        }

        if (!form.room_number.trim()) {
            setFormError("Room number is required.");
            return;
        }

        const payload = {
            room_type_id: Number(form.room_type_id),
            room_number: form.room_number.trim(),
            floor_number: form.floor_number.trim() || null,
            operational_status: form.operational_status,
            notes: form.notes.trim() || null
        };

        try {
            setSaving(true);

            if (editingRoom) {
                await api.put(`/rooms/${editingRoom.id}`, payload);
            } else {
                await api.post("/rooms", payload);
            }

            setModalOpen(false);
            setEditingRoom(null);
            setForm(EMPTY_FORM);
            setFormError("");

            await Promise.all([
                fetchRooms(),
                fetchRoomStats()
            ]);

        } catch (err) {
            setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (room, newStatus) => {
        const confirmed = window.confirm(
            `Change room ${room.room_number} status to ${newStatus}?`
        );

        if (!confirmed) return;

        try {
            await api.patch(`/rooms/${room.id}/status`, {
                operational_status: newStatus
            });
            await Promise.all([
                fetchRooms(),
                fetchRoomStats()
            ]);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const statusClass = (status) =>
        String(status || "").toLowerCase().replaceAll("_", "-");

    return (
        <div className="rooms-page">
            <div className="rooms-page-header">
                <div>
                    <span className="rooms-eyebrow">PROPERTY MANAGEMENT</span>
                    <h1>Room Management</h1>
                    <p>Manage rooms, room status and floor information.</p>
                </div>

                <div className="rooms-header-actions">
                    <button
                        className="rooms-btn rooms-btn-secondary"
                        onClick={fetchRooms}
                        disabled={loading}
                        type="button"
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    <button
                        className="rooms-btn rooms-btn-primary"
                        onClick={openAddModal}
                        type="button"
                    >
                        <Plus size={18} />
                        Add Room
                    </button>
                </div>
            </div>

            <div className="rooms-stats">
                <div className="rooms-stat-card">
                    <div className="rooms-stat-icon blue">
                        <DoorOpen size={21} />
                    </div>
                    <div>
                        <span>Total Rooms</span>
                        <strong>{stats.total}</strong>
                    </div>
                </div>

                <div className="rooms-stat-card">
                    <div className="rooms-stat-icon green">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                       <span>Clean / Vacant</span>
                        <strong>{stats.clean}</strong>
                    </div>
                </div>

                <div className="rooms-stat-card">
                    <div className="rooms-stat-icon orange">
                        <AlertCircle size={21} />
                    </div>
                    <div>
                        <span>Occupied</span>
                        <strong>{stats.occupied}</strong>
                    </div>
                </div>

                <div className="rooms-stat-card">
                    <div className="rooms-stat-icon red">
                        <Wrench size={21} />
                    </div>
                    <div>
                        <span>Maintenance</span>
                        <strong>{stats.maintenance}</strong>
                    </div>
                </div>
            </div>

            <div className="rooms-content-card">
                <div className="rooms-toolbar">
                    <div className="rooms-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search room number..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>

                    <div className="rooms-filters">
                        <select
                            value={typeFilter}
                            onChange={(event) => setTypeFilter(event.target.value)}
                            aria-label="Filter by room type"
                        >
                            <option value="ALL">All Room Types</option>
                            {roomTypes.map((type) => (
                                <option key={type.id} value={type.id}>
                                    {type.type_name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            aria-label="Filter by room status"
                        >
                            <option value="ALL">All Statuses</option>
                            {STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                    {status.replace("_", " ")}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {error && (
                    <div className="rooms-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                        <button type="button" onClick={() => setError("")}>
                            <X size={16} />
                        </button>
                    </div>
                )}

                <div className="rooms-table-wrap">
                    <table className="rooms-table">
                        <thead>
                            <tr>
                                <th>ROOM</th>
                                <th>ROOM TYPE</th>
                                <th>FLOOR</th>
                                <th>OPERATIONAL STATUS</th>
                                <th>OCCUPANCY</th>
                                <th className="rooms-action-heading">ACTION</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="rooms-empty">
                                        <LoaderCircle className="rooms-spinner" size={24} />
                                        <span>Loading rooms...</span>
                                    </td>
                                </tr>
                            ) : rooms.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="rooms-empty">
                                        <DoorOpen size={30} />
                                        <strong>No rooms found</strong>
                                        <span>Try changing your filters or add a room.</span>
                                    </td>
                                </tr>
                            ) : (
                                rooms.map((room) => (
                                    <tr key={room.id}>
                                        <td>
                                            <div className="rooms-room-number">
                                                <span className="rooms-room-icon">
                                                    <DoorOpen size={17} />
                                                </span>
                                                <strong>{room.room_number}</strong>
                                            </div>
                                        </td>

                                        <td>{room.room_type || room.type_name || "—"}</td>
                                        <td>{room.floor_number || "—"}</td>

                                        <td>
                                            <span className={`rooms-status ${statusClass(room.operational_status)}`}>
                                                {room.operational_status?.replace("_", " ") || "UNKNOWN"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`rooms-occupancy ${room.is_occupied ? "occupied" : "vacant"}`}>
                                                {room.is_occupied ? "Occupied" : "Not occupied"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="rooms-row-actions">
                                                <button
                                                    type="button"
                                                    title="Edit room"
                                                    onClick={() => openEditModal(room)}
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <select
                                                    value={room.operational_status}
                                                    onChange={(event) =>
                                                        handleStatusChange(room, event.target.value)
                                                    }
                                                    disabled={Boolean(room.is_occupied)}
                                                    aria-label={`Change status for room ${room.room_number}`}
                                                >
                                                    {STATUS_OPTIONS.map((status) => (
                                                        <option key={status} value={status}>
                                                            {status.replace("_", " ")}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="rooms-table-footer">
                    Showing {rooms.length} room{rooms.length === 1 ? "" : "s"}
                </div>
            </div>

            {modalOpen && (
                <div className="rooms-modal-backdrop" onMouseDown={closeModal}>
                    <div
                        className="rooms-modal"
                        onMouseDown={(event) => event.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="rooms-modal-title"
                    >
                        <div className="rooms-modal-header">
                            <div>
                                <span className="rooms-eyebrow">ROOM DETAILS</span>
                                <h2 id="rooms-modal-title">
                                    {editingRoom ? "Edit Room" : "Add New Room"}
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="rooms-modal-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="rooms-form-grid">
                                <label>
                                    Room Number <span>*</span>
                                    <input
                                        name="room_number"
                                        value={form.room_number}
                                        onChange={handleFormChange}
                                        placeholder="e.g. 101"
                                        maxLength={30}
                                        required
                                    />
                                </label>

                                <label>
                                    Room Type <span>*</span>
                                    <select
                                        name="room_type_id"
                                        value={form.room_type_id}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">Select room type</option>
                                        {roomTypes.map((type) => (
                                            <option key={type.id} value={type.id}>
                                                {type.type_name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Floor Number
                                    <input
                                        name="floor_number"
                                        value={form.floor_number}
                                        onChange={handleFormChange}
                                        placeholder="e.g. Ground / 1"
                                        maxLength={30}
                                    />
                                </label>

                                <label>
                                    Operational Status
                                    <select
                                        name="operational_status"
                                        value={form.operational_status}
                                        onChange={handleFormChange}
                                    >
                                        {STATUS_OPTIONS.map((status) => (
                                            <option key={status} value={status}>
                                                {status.replace("_", " ")}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="rooms-full-field">
                                    Notes
                                    <textarea
                                        name="notes"
                                        value={form.notes}
                                        onChange={handleFormChange}
                                        placeholder="Optional room notes..."
                                        rows={3}
                                    />
                                </label>
                            </div>

                            {formError && (
                                <div className="rooms-form-error">
                                    <AlertCircle size={16} />
                                    {formError}
                                </div>
                            )}

                            <div className="rooms-modal-footer">
                                <button
                                    type="button"
                                    className="rooms-btn rooms-btn-secondary"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rooms-btn rooms-btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <LoaderCircle className="rooms-spinner" size={17} />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={17} />
                                            {editingRoom ? "Update Room" : "Create Room"}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Rooms;
