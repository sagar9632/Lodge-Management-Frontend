
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    Pencil,
    X,
    Clock,
    CalendarDays,
    IndianRupee,
    CheckCircle2,
    AlertCircle,
    LoaderCircle,
    Power,
    BedDouble
} from "lucide-react";

import api from "../../services/api";
import "./Tariffs.css";

const EMPTY_FORM = {
    room_type_id: "",
    tariff_name: "",
    hourly_rate: "0",
    daily_rate: "0",
    minimum_hours: "1",
    extra_hour_rate: "0",
    grace_period_minutes: "0",
    effective_from: new Date().toISOString().slice(0, 10),
    effective_to: ""
};

const getList = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.tariffs)) return response.tariffs;
    if (Array.isArray(response?.room_types)) return response.room_types;
    return [];
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

const isActive = (value) =>
    value === true || value === 1 || value === "1";

function Tariffs() {
    const [tariffs, setTariffs] = useState([]);
    const [roomTypes, setRoomTypes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [typeFilter, setTypeFilter] = useState("ALL");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingTariff, setEditingTariff] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");

    const fetchTariffs = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {};

            if (statusFilter !== "ALL") {
                params.active = statusFilter === "ACTIVE" ? "true" : "false";
            }

            if (typeFilter !== "ALL") {
                params.room_type_id = typeFilter;
            }

            const response = await api.get("/tariffs", { params });
            setTariffs(getList(response.data));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, typeFilter]);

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
        fetchTariffs();
    }, [fetchTariffs]);

    useEffect(() => {
        fetchRoomTypes();
    }, [fetchRoomTypes]);

    const filteredTariffs = useMemo(() => {
        return tariffs.filter((tariff) =>
            String(tariff.tariff_name || "")
                .toLowerCase()
                .includes(search.trim().toLowerCase())
        );
    }, [tariffs, search]);

    const stats = useMemo(() => ({
        total: tariffs.length,
        active: tariffs.filter((item) => isActive(item.is_active)).length,
        inactive: tariffs.filter((item) => !isActive(item.is_active)).length
    }), [tariffs]);

    const openAddModal = () => {
        setEditingTariff(null);
        setForm({
            ...EMPTY_FORM,
            effective_from: new Date().toISOString().slice(0, 10)
        });
        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (tariff) => {
        setEditingTariff(tariff);

        setForm({
            room_type_id: String(tariff.room_type_id ?? ""),
            tariff_name: tariff.tariff_name ?? "",
            hourly_rate: String(tariff.hourly_rate ?? 0),
            daily_rate: String(tariff.daily_rate ?? 0),
            minimum_hours: String(tariff.minimum_hours ?? 1),
            extra_hour_rate: String(tariff.extra_hour_rate ?? 0),
            grace_period_minutes: String(tariff.grace_period_minutes ?? 0),
            effective_from: String(tariff.effective_from || "").slice(0, 10),
            effective_to: tariff.effective_to
                ? String(tariff.effective_to).slice(0, 10)
                : ""
        });

        setFormError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setEditingTariff(null);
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

        if (!form.room_type_id) {
            setFormError("Please select a room type.");
            return;
        }

        if (!form.tariff_name.trim()) {
            setFormError("Tariff name is required.");
            return;
        }

        const hourlyRate = Number(form.hourly_rate);
        const dailyRate = Number(form.daily_rate);
        const minimumHours = Number(form.minimum_hours);
        const extraHourRate = Number(form.extra_hour_rate);
        const gracePeriod = Number(form.grace_period_minutes);

        const numericValues = [
            hourlyRate,
            dailyRate,
            minimumHours,
            extraHourRate,
            gracePeriod
        ];

        if (numericValues.some((value) => !Number.isFinite(value) || value < 0)) {
            setFormError("Rates and other numeric values cannot be negative or invalid.");
            return;
        }

        if (hourlyRate === 0 && dailyRate === 0) {
            setFormError("Enter at least an hourly rate or a daily rate.");
            return;
        }

        if (!Number.isInteger(minimumHours) || minimumHours < 1) {
            setFormError("Minimum hours must be a whole number of at least 1.");
            return;
        }

        if (!Number.isInteger(gracePeriod)) {
            setFormError("Grace period must be a whole number.");
            return;
        }

        if (!form.effective_from) {
            setFormError("Effective from date is required.");
            return;
        }

        if (
            form.effective_to &&
            form.effective_to < form.effective_from
        ) {
            setFormError("Effective to date cannot be before effective from date.");
            return;
        }

        const payload = {
            room_type_id: Number(form.room_type_id),
            tariff_name: form.tariff_name.trim(),
            hourly_rate: hourlyRate,
            daily_rate: dailyRate,
            minimum_hours: minimumHours,
            extra_hour_rate: extraHourRate,
            grace_period_minutes: gracePeriod,
            effective_from: form.effective_from,
            effective_to: form.effective_to || null
        };

        try {
            setSaving(true);

            if (editingTariff) {
                await api.put(`/tariffs/${editingTariff.id}`, payload);
            } else {
                await api.post("/tariffs", payload);
            }

            setModalOpen(false);
            setEditingTariff(null);
            setForm(EMPTY_FORM);
            setFormError("");

            await fetchTariffs();
        } catch (err) {
            setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (tariff) => {
        const newStatus = !isActive(tariff.is_active);

        const confirmed = window.confirm(
            `${newStatus ? "Activate" : "Deactivate"} ${tariff.tariff_name}?`
        );

        if (!confirmed) return;

        try {
            setError("");

            await api.patch(`/tariffs/${tariff.id}/status`, {
                is_active: newStatus
            });

            await fetchTariffs();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    return (
        <div className="tariffs-page">
            <div className="tariffs-header">
                <div>
                    <span className="tariffs-eyebrow">PRICING CONFIGURATION</span>
                    <h1>Tariff Management</h1>
                    <p>Manage hourly and daily room pricing plans.</p>
                </div>

                <div className="tariffs-header-actions">
                    <button
                        type="button"
                        className="tf-btn tf-btn-secondary"
                        onClick={fetchTariffs}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="tf-btn tf-btn-primary"
                        onClick={openAddModal}
                    >
                        <Plus size={17} />
                        Add Tariff
                    </button>
                </div>
            </div>

            <div className="tariffs-stats">
                <div className="tf-stat-card">
                    <div className="tf-stat-icon blue">
                        <IndianRupee size={21} />
                    </div>
                    <div>
                        <span>Total Tariffs</span>
                        <strong>{stats.total}</strong>
                    </div>
                </div>

                <div className="tf-stat-card">
                    <div className="tf-stat-icon green">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                        <span>Active Tariffs</span>
                        <strong>{stats.active}</strong>
                    </div>
                </div>

                <div className="tf-stat-card">
                    <div className="tf-stat-icon orange">
                        <Power size={21} />
                    </div>
                    <div>
                        <span>Inactive Tariffs</span>
                        <strong>{stats.inactive}</strong>
                    </div>
                </div>
            </div>

            <div className="tariffs-card">
                <div className="tf-toolbar">
                    <div className="tf-search">
                        <Search size={18} />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search tariff..."
                        />
                    </div>

                    <div className="tf-filters">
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
                            aria-label="Filter by tariff status"
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>
                </div>

                {error && (
                    <div className="tf-error">
                        <AlertCircle size={17} />
                        <span>{error}</span>
                        <button type="button" onClick={() => setError("")}>
                            <X size={16} />
                        </button>
                    </div>
                )}

                <div className="tf-table-wrap">
                    <table className="tf-table">
                        <thead>
                            <tr>
                                <th>TARIFF</th>
                                <th>ROOM TYPE</th>
                                <th>HOURLY RATE</th>
                                <th>DAILY RATE</th>
                                <th>EFFECTIVE PERIOD</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="tf-empty">
                                        <LoaderCircle className="tf-spinner" size={24} />
                                        Loading tariffs...
                                    </td>
                                </tr>
                            ) : filteredTariffs.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="tf-empty">
                                        <IndianRupee size={30} />
                                        <strong>No tariffs found</strong>
                                        <span>Add a tariff or change your filters.</span>
                                    </td>
                                </tr>
                            ) : (
                                filteredTariffs.map((tariff) => {
                                    const active = isActive(tariff.is_active);

                                    return (
                                        <tr key={tariff.id}>
                                            <td>
                                                <div className="tf-name">
                                                    <span className="tf-name-icon">
                                                        <Clock size={17} />
                                                    </span>
                                                    <div>
                                                        <strong>{tariff.tariff_name}</strong>
                                                        <small>
                                                            Minimum {tariff.minimum_hours ?? 1} hour(s)
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>{tariff.room_type || tariff.type_name || "—"}</td>

                                            <td>
                                                {formatCurrency(tariff.hourly_rate)}
                                            </td>

                                            <td>
                                                {formatCurrency(tariff.daily_rate)}
                                            </td>

                                            <td>
                                                <div className="tf-period">
                                                    <CalendarDays size={15} />
                                                    <span>
                                                        {String(tariff.effective_from || "").slice(0, 10)}
                                                        {" – "}
                                                        {tariff.effective_to
                                                            ? String(tariff.effective_to).slice(0, 10)
                                                            : "No end date"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <span className={`tf-status ${active ? "active" : "inactive"}`}>
                                                    {active ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="tf-actions">
                                                    <button
                                                        type="button"
                                                        title="Edit tariff"
                                                        onClick={() => openEditModal(tariff)}
                                                    >
                                                        <Pencil size={16} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title={active ? "Deactivate" : "Activate"}
                                                        onClick={() => handleStatusChange(tariff)}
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

                <div className="tf-footer">
                    Showing {filteredTariffs.length} tariff(s)
                </div>
            </div>

            {modalOpen && (
                <div className="tf-modal-backdrop" onMouseDown={closeModal}>
                    <div
                        className="tf-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="tf-modal-title"
                        onMouseDown={(event) => event.stopPropagation()}
                    >
                        <div className="tf-modal-header">
                            <div>
                                <span className="tariffs-eyebrow">TARIFF CONFIGURATION</span>
                                <h2 id="tf-modal-title">
                                    {editingTariff ? "Edit Tariff" : "Add New Tariff"}
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="tf-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="tf-form-grid">
                                <label className="tf-full-field">
                                    Room Type 
                                    <select
                                        name="room_type_id"
                                        value={form.room_type_id}
                                        onChange={handleChange}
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

                                <label className="tf-full-field">
                                    Tariff Name
                                    <input
                                        name="tariff_name"
                                        value={form.tariff_name}
                                        onChange={handleChange}
                                        placeholder="e.g. Deluxe Standard Tariff"
                                        maxLength={100}
                                        required
                                    />
                                </label>

                                <label>
                                    Hourly Rate (₹)
                                    <input
                                        type="number"
                                        name="hourly_rate"
                                        min="0"
                                        step="0.01"
                                        value={form.hourly_rate}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label>
                                    Daily Rate (₹)
                                    <input
                                        type="number"
                                        name="daily_rate"
                                        min="0"
                                        step="0.01"
                                        value={form.daily_rate}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label>
                                    Minimum Hours
                                    <input
                                        type="number"
                                        name="minimum_hours"
                                        min="1"
                                        step="1"
                                        value={form.minimum_hours}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label>
                                    Extra Hour Rate (₹)
                                    <input
                                        type="number"
                                        name="extra_hour_rate"
                                        min="0"
                                        step="0.01"
                                        value={form.extra_hour_rate}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label>
                                    Grace Period (Minutes)
                                    <input
                                        type="number"
                                        name="grace_period_minutes"
                                        min="0"
                                        step="1"
                                        value={form.grace_period_minutes}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label>
                                    Effective From 
                                    <input
                                        type="date"
                                        name="effective_from"
                                        value={form.effective_from}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                <label className="tf-full-field">
                                    Effective To
                                    <input
                                        type="date"
                                        name="effective_to"
                                        value={form.effective_to}
                                        min={form.effective_from}
                                        onChange={handleChange}
                                    />
                                    <small>Leave blank if the tariff has no end date.</small>
                                </label>
                            </div>

                            {formError && (
                                <div className="tf-form-error">
                                    <AlertCircle size={16} />
                                    {formError}
                                </div>
                            )}

                            <div className="tf-modal-footer">
                                <button
                                    type="button"
                                    className="tf-btn tf-btn-secondary"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="tf-btn tf-btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <LoaderCircle className="tf-spinner" size={17} />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={17} />
                                            {editingTariff ? "Update Tariff" : "Create Tariff"}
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

export default Tariffs;
