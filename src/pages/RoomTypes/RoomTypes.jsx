
import { useCallback, useEffect, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    Pencil,
    X,
    BedDouble,
    Users,
    CheckCircle2,
    AlertCircle,
    LoaderCircle,
    Power
} from "lucide-react";

import api from "../../services/api";
import "./RoomTypes.css";

const EMPTY_FORM = {
    type_name: "",
    description: "",
    max_adults: 2,
    max_children: 0,
    amenities: ""
};

const getList = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.roomTypes)) return response.roomTypes;
    if (Array.isArray(response?.room_types)) return response.room_types;
    return [];
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

function RoomTypes() {
    const [roomTypes, setRoomTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingType, setEditingType] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");

    const fetchRoomTypes = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {};

            if (statusFilter !== "ALL") {
                params.active = statusFilter === "ACTIVE" ? "true" : "false";
            }

            const response = await api.get("/room-types", { params });
            setRoomTypes(getList(response.data));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        fetchRoomTypes();
    }, [fetchRoomTypes]);

    const filteredTypes = roomTypes.filter((type) =>
        String(type.type_name || "")
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    const stats = {
        total: roomTypes.length,
        active: roomTypes.filter((type) => Boolean(Number(type.is_active))).length,
        inactive: roomTypes.filter((type) => !Boolean(Number(type.is_active))).length
    };

    const openAddModal = () => {
        setEditingType(null);
        setForm(EMPTY_FORM);
        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (type) => {
        setEditingType(type);
        setForm({
            type_name: type.type_name || "",
            description: type.description || "",
            max_adults: type.max_adults ?? 2,
            max_children: type.max_children ?? 0,
            amenities: type.amenities || ""
        });
        setFormError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setEditingType(null);
        setForm(EMPTY_FORM);
        setFormError("");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError("");

        if (!form.type_name.trim()) {
            setFormError("Room type name is required.");
            return;
        }

        const maxAdults = Number(form.max_adults);
        const maxChildren = Number(form.max_children);

        if (!Number.isInteger(maxAdults) || maxAdults < 1) {
            setFormError("Maximum adults must be at least 1.");
            return;
        }

        if (!Number.isInteger(maxChildren) || maxChildren < 0) {
            setFormError("Maximum children cannot be negative.");
            return;
        }

        const payload = {
            type_name: form.type_name.trim(),
            description: form.description.trim() || null,
            max_adults: maxAdults,
            max_children: maxChildren,
            amenities: form.amenities.trim() || null
        };

        try {
            setSaving(true);

            if (editingType) {
                await api.put(`/room-types/${editingType.id}`, payload);
            } else {
                await api.post("/room-types", payload);
            }

            setModalOpen(false);
            setEditingType(null);
            setForm(EMPTY_FORM);
            setFormError("");

            await fetchRoomTypes();
        } catch (err) {
            setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (type) => {
        const currentlyActive = Boolean(Number(type.is_active));
        const newStatus = !currentlyActive;

        const confirmed = window.confirm(
            `${newStatus ? "Activate" : "Deactivate"} ${type.type_name}?`
        );

        if (!confirmed) return;

        try {
            setError("");

            await api.patch(`/room-types/${type.id}/status`, {
                is_active: newStatus
            });

            await fetchRoomTypes();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    return (
        <div className="room-types-page">
            <div className="room-types-header">
                <div>
                    <span className="room-types-eyebrow">PROPERTY CONFIGURATION</span>
                    <h1>Room Types</h1>
                    <p>Manage room categories, capacity and amenities.</p>
                </div>

                <div className="room-types-header-actions">
                    <button
                        type="button"
                        className="rt-btn rt-btn-secondary"
                        onClick={fetchRoomTypes}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="rt-btn rt-btn-primary"
                        onClick={openAddModal}
                    >
                        <Plus size={17} />
                        Add Room Type
                    </button>
                </div>
            </div>

            <div className="room-types-stats">
                <div className="rt-stat-card">
                    <div className="rt-stat-icon blue">
                        <BedDouble size={21} />
                    </div>
                    <div>
                        <span>Total Types</span>
                        <strong>{stats.total}</strong>
                    </div>
                </div>

                <div className="rt-stat-card">
                    <div className="rt-stat-icon green">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                        <span>Active Types</span>
                        <strong>{stats.active}</strong>
                    </div>
                </div>

                <div className="rt-stat-card">
                    <div className="rt-stat-icon orange">
                        <Power size={21} />
                    </div>
                    <div>
                        <span>Inactive Types</span>
                        <strong>{stats.inactive}</strong>
                    </div>
                </div>
            </div>

            <div className="room-types-card">
                <div className="rt-toolbar">
                    <div className="rt-search">
                        <Search size={18} />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search room type..."
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        aria-label="Filter room types by status"
                    >
                        <option value="ALL">All Types</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </div>

                {error && (
                    <div className="rt-error">
                        <AlertCircle size={17} />
                        <span>{error}</span>
                        <button type="button" onClick={() => setError("")}>
                            <X size={16} />
                        </button>
                    </div>
                )}

                <div className="rt-table-wrap">
                    <table className="rt-table">
                        <thead>
                            <tr>
                                <th>ROOM TYPE</th>
                                <th>MAX ADULTS</th>
                                <th>MAX CHILDREN</th>
                                <th>AMENITIES</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="rt-empty">
                                        <LoaderCircle className="rt-spinner" size={24} />
                                        Loading room types...
                                    </td>
                                </tr>
                            ) : filteredTypes.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="rt-empty">
                                        <BedDouble size={30} />
                                        <strong>No room types found</strong>
                                        <span>Add a room type or change your search.</span>
                                    </td>
                                </tr>
                            ) : (
                                filteredTypes.map((type) => {
                                    const active = Boolean(Number(type.is_active));

                                    return (
                                        <tr key={type.id}>
                                            <td>
                                                <div className="rt-name">
                                                    <span className="rt-name-icon">
                                                        <BedDouble size={17} />
                                                    </span>
                                                    <div>
                                                        <strong>{type.type_name}</strong>
                                                        <small>{type.description || "No description"}</small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="rt-capacity">
                                                    <Users size={15} />
                                                    {type.max_adults}
                                                </span>
                                            </td>

                                            <td>{type.max_children}</td>

                                            <td className="rt-amenities">
                                                {type.amenities || "—"}
                                            </td>

                                            <td>
                                                <span className={`rt-status ${active ? "active" : "inactive"}`}>
                                                    {active ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="rt-actions">
                                                    <button
                                                        type="button"
                                                        title="Edit room type"
                                                        onClick={() => openEditModal(type)}
                                                    >
                                                        <Pencil size={16} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title={active ? "Deactivate" : "Activate"}
                                                        onClick={() => handleStatusChange(type)}
                                                    >
                                                        <Power size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="rt-footer">
                    Showing {filteredTypes.length} room type{filteredTypes.length === 1 ? "" : "s"}
                </div>
            </div>

            {modalOpen && (
                <div className="rt-modal-backdrop" onMouseDown={closeModal}>
                    <div
                        className="rt-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="rt-modal-title"
                        onMouseDown={(event) => event.stopPropagation()}
                    >
                        <div className="rt-modal-header">
                            <div>
                                <span className="room-types-eyebrow">ROOM CONFIGURATION</span>
                                <h2 id="rt-modal-title">
                                    {editingType ? "Edit Room Type" : "Add Room Type"}
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="rt-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="rt-form-grid">
                                <label className="rt-full-field">
                                    Room Type Name 
                                    <input
                                        name="type_name"
                                        value={form.type_name}
                                        onChange={handleChange}
                                        placeholder="e.g. Deluxe Room"
                                        maxLength={100}
                                        required
                                    />
                                </label>

                                <label>
                                    Maximum Adults
                                    <input
                                        type="number"
                                        name="max_adults"
                                        min="1"
                                        value={form.max_adults}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                <label>
                                    Maximum Children
                                    <input
                                        type="number"
                                        name="max_children"
                                        min="0"
                                        value={form.max_children}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label className="rt-full-field">
                                    Description
                                    <textarea
                                        name="description"
                                        value={form.description}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="Describe this room category..."
                                    />
                                </label>

                                <label className="rt-full-field">
                                    Amenities
                                    <textarea
                                        name="amenities"
                                        value={form.amenities}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="WiFi, AC, TV, Attached Bathroom..."
                                    />
                                </label>
                            </div>

                            {formError && (
                                <div className="rt-form-error">
                                    <AlertCircle size={16} />
                                    {formError}
                                </div>
                            )}

                            <div className="rt-modal-footer">
                                <button
                                    type="button"
                                    className="rt-btn rt-btn-secondary"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rt-btn rt-btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <LoaderCircle className="rt-spinner" size={17} />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={17} />
                                            {editingType ? "Update Room Type" : "Create Room Type"}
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

export default RoomTypes;
