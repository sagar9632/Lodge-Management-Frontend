
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    FileText,
    Search,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    Eye,
    IndianRupee,
    Wallet,
    CreditCard,
    Receipt
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Invoices.css";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again.";

const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);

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

const formatStatus = (status) =>
    String(status || "UNKNOWN").replaceAll("_", " ");

const getPaymentStatus = (invoice) => {
    const paid = Number(invoice.paid_amount) || 0;
    const total = Number(invoice.grand_total) || 0;

    if (paid >= total) return "PAID";
    if (paid > 0) return "PARTIALLY_PAID";
    return "UNPAID";
};

function Invoices() {
    const [invoices, setInvoices] = useState([]);
    const [search, setSearch] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const fetchInvoices = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/invoices");

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to load invoices."
                );
            }

            setInvoices(
                Array.isArray(response.data.data)
                    ? response.data.data
                    : []
            );
        } catch (err) {
            setError(getErrorMessage(err));
            setInvoices([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchInvoices();
    }, [fetchInvoices]);

    const filteredInvoices = useMemo(() => {
        const searchText = search.trim().toLowerCase();

        return invoices.filter((invoice) => {
            const matchesSearch =
                !searchText ||
                [
                    invoice.invoice_no,
                    invoice.booking_no,
                    invoice.guest_name,
                    invoice.guest_mobile
                ].some((value) =>
                    String(value || "").toLowerCase().includes(searchText)
                );

            const paymentStatus = getPaymentStatus(invoice);

            const matchesPayment =
                paymentFilter === "ALL" ||
                paymentStatus === paymentFilter;

            return matchesSearch && matchesPayment;
        });
    }, [invoices, search, paymentFilter]);

    const statistics = useMemo(() => {
        return invoices.reduce(
            (total, invoice) => {
                total.billed += Number(invoice.grand_total) || 0;
                total.received += Number(invoice.paid_amount) || 0;
                total.outstanding += Number(invoice.balance_amount) || 0;

                return total;
            },
            {
                billed: 0,
                received: 0,
                outstanding: 0
            }
        );
    }, [invoices]);

    const getStatusClass = (status) =>
        String(status || "unknown")
            .toLowerCase()
            .replaceAll("_", "-");

    return (
        <div className="invoices-page">

            {/* Page Header */}
            <div className="invoices-page-header">
                <div>
                    <span className="invoices-eyebrow">
                        BILLING MANAGEMENT
                    </span>

                    <h1>Invoice Management</h1>

                    <p>
                        View invoices, track payments and manage outstanding balances.
                    </p>
                </div>

                <button
                    type="button"
                    className="invoices-btn invoices-btn-secondary"
                    onClick={fetchInvoices}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "invoices-refresh-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* Statistics */}
            <div className="invoices-stats">

                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon blue">
                        <Receipt size={21} />
                    </div>

                    <div>
                        <span>Total Invoices</span>
                        <strong>{invoices.length}</strong>
                    </div>
                </div>

                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon purple">
                        <IndianRupee size={21} />
                    </div>

                    <div>
                        <span>Total Billed</span>
                        <strong>{formatCurrency(statistics.billed)}</strong>
                    </div>
                </div>

                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon green">
                        <Wallet size={21} />
                    </div>

                    <div>
                        <span>Total Received</span>
                        <strong>{formatCurrency(statistics.received)}</strong>
                    </div>
                </div>

                <div className="invoices-stat-card">
                    <div className="invoices-stat-icon orange">
                        <CreditCard size={21} />
                    </div>

                    <div>
                        <span>Outstanding</span>
                        <strong>{formatCurrency(statistics.outstanding)}</strong>
                    </div>
                </div>

            </div>

            {/* Invoice Content */}
            <div className="invoices-content-card">

                <div className="invoices-toolbar">

                    <div className="invoices-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search invoice, booking or guest..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>

                    <div className="invoices-filters">
                        <select
                            value={paymentFilter}
                            onChange={(event) =>
                                setPaymentFilter(event.target.value)
                            }
                            aria-label="Filter invoices by payment status"
                        >
                            <option value="ALL">All Payments</option>
                            <option value="PAID">Paid</option>
                            <option value="PARTIALLY_PAID">Partially Paid</option>
                            <option value="UNPAID">Unpaid</option>
                        </select>
                    </div>

                </div>

                {error && (
                    <div className="invoices-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={fetchInvoices}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="invoices-table-wrap">
                    <table className="invoices-table">

                        <thead>
                            <tr>
                                <th>INVOICE / BOOKING</th>
                                <th>GUEST DETAILS</th>
                                <th>INVOICE DATE</th>
                                <th>GRAND TOTAL</th>
                                <th>PAID</th>
                                <th>BALANCE</th>
                                <th>PAYMENT STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="invoices-empty">
                                        <LoaderCircle
                                            className="invoices-spinner"
                                            size={25}
                                        />
                                        <span>Loading invoices...</span>
                                    </td>
                                </tr>
                            ) : filteredInvoices.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="invoices-empty">
                                        <FileText size={32} />

                                        <strong>No invoices found</strong>

                                        <span>
                                            Try changing your search or payment filter.
                                        </span>
                                    </td>
                                </tr>
                            ) : (
                                filteredInvoices.map((invoice) => {
                                    const paymentStatus =
                                        getPaymentStatus(invoice);

                                    return (
                                        <tr key={invoice.id}>

                                            <td>
                                                <div className="invoice-primary-info">
                                                    <strong>
                                                        {invoice.invoice_no}
                                                    </strong>

                                                    <span>
                                                        {invoice.booking_no || "—"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="invoice-guest-info">
                                                    <strong>
                                                        {invoice.guest_name || "—"}
                                                    </strong>

                                                    <span>
                                                        {invoice.guest_mobile || "—"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="invoice-date">
                                                    {formatDate(invoice.invoice_date)}
                                                </span>
                                            </td>

                                            <td>
                                                <strong className="invoice-amount">
                                                    {formatCurrency(invoice.grand_total)}
                                                </strong>
                                            </td>

                                            <td>
                                                <span className="invoice-paid-amount">
                                                    {formatCurrency(invoice.paid_amount)}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="invoice-balance-amount">
                                                    {formatCurrency(invoice.balance_amount)}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`invoice-status ${getStatusClass(paymentStatus)}`}
                                                >
                                                    {formatStatus(paymentStatus)}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="invoice-actions">
                                                    <button
                                                        type="button"
                                                        className="invoice-action-btn view"
                                                        title="View Invoice Details"
                                                        onClick={() =>
                                                            navigate(`/invoices/${invoice.id}`)
                                                        }
                                                    >
                                                        <Eye size={16} />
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

                <div className="invoices-table-footer">
                    <span>
                        Showing {filteredInvoices.length} of {invoices.length} invoices
                    </span>
                </div>

            </div>
        </div>
    );
}

export default Invoices;
