
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CreditCard,
    Search,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    Wallet,
    IndianRupee,
    Receipt,
    Eye
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Payments.css";

const PAGE_LIMIT = 10;

const PAYMENT_METHODS = [
    "CASH",
    "UPI",
    "CARD",
    "BANK_TRANSFER",
    "OTHER"
];

const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const Payments = () => {
    const navigate = useNavigate();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [methodFilter, setMethodFilter] = useState("ALL");
    const [page, setPage] = useState(1);

    const fetchPayments = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/payments");

            if (response.data.success) {
                setPayments(response.data.data || []);
            } else {
                setError(
                    response.data.message || "Failed to fetch payments."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load payments. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    const filteredPayments = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return payments.filter((payment) => {
            const matchesSearch =
                !keyword ||
                [
                    payment.receipt_no,
                    payment.invoice_no,
                    payment.booking_no,
                    payment.guest_name,
                    payment.transaction_reference,
                    payment.payment_method
                ].some((value) =>
                    String(value || "").toLowerCase().includes(keyword)
                );

            const matchesMethod =
                methodFilter === "ALL" ||
                payment.payment_method === methodFilter;

            return matchesSearch && matchesMethod;
        });
    }, [payments, search, methodFilter]);

    const totalCollected = useMemo(
        () =>
            payments
                .filter((payment) => payment.payment_status === "SUCCESS")
                .reduce(
                    (sum, payment) => sum + Number(payment.amount || 0),
                    0
                ),
        [payments]
    );

    const successfulPayments = payments.filter(
        (payment) => payment.payment_status === "SUCCESS"
    ).length;

    const failedPayments = payments.filter(
        (payment) => payment.payment_status === "FAILED"
    ).length;

    const totalPages = Math.max(
        1,
        Math.ceil(filteredPayments.length / PAGE_LIMIT)
    );

    const paginatedPayments = filteredPayments.slice(
        (page - 1) * PAGE_LIMIT,
        page * PAGE_LIMIT
    );

    useEffect(() => {
        setPage(1);
    }, [search, methodFilter]);

    const getStatusClass = (status) => {
        switch (status) {
            case "SUCCESS":
                return "payment-status-success";
            case "FAILED":
                return "payment-status-failed";
            case "REFUNDED":
                return "payment-status-refunded";
            default:
                return "";
        }
    };

    return (
        <div className="payments-page">

            <div className="payments-header">
                <div>
                    <h1>Payments</h1>
                    <p>Manage and track all payment transactions.</p>
                </div>

                <button
                    type="button"
                    className="payments-refresh-btn"
                    onClick={fetchPayments}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "payments-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            <div className="payments-stats-grid">

                <div className="payments-stat-card">
                    <div className="payments-stat-icon blue">
                        <Receipt size={21} />
                    </div>
                    <div>
                        <span>Total Payments</span>
                        <h2>{payments.length}</h2>
                    </div>
                </div>

                <div className="payments-stat-card">
                    <div className="payments-stat-icon green">
                        <IndianRupee size={21} />
                    </div>
                    <div>
                        <span>Total Collected</span>
                        <h2>{formatCurrency(totalCollected)}</h2>
                    </div>
                </div>

                <div className="payments-stat-card">
                    <div className="payments-stat-icon purple">
                        <Wallet size={21} />
                    </div>
                    <div>
                        <span>Successful Payments</span>
                        <h2>{successfulPayments}</h2>
                    </div>
                </div>

                <div className="payments-stat-card">
                    <div className="payments-stat-icon red">
                        <AlertCircle size={21} />
                    </div>
                    <div>
                        <span>Failed Payments</span>
                        <h2>{failedPayments}</h2>
                    </div>
                </div>

            </div>

            <div className="payments-content-card">

                <div className="payments-toolbar">

                    <div className="payments-search-box">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search receipt, invoice, guest..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={methodFilter}
                        onChange={(e) => setMethodFilter(e.target.value)}
                    >
                        <option value="ALL">All Payment Methods</option>
                        {PAYMENT_METHODS.map((method) => (
                            <option key={method} value={method}>
                                {method.replace("_", " ")}
                            </option>
                        ))}
                    </select>

                </div>

                {error && (
                    <div className="payments-error">
                        <AlertCircle size={19} />
                        <span>{error}</span>
                        <button onClick={fetchPayments}>
                            Retry
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="payments-loading">
                        <LoaderCircle className="payments-spin" size={30} />
                        <p>Loading payments...</p>
                    </div>
                ) : !error && paginatedPayments.length === 0 ? (
                    <div className="payments-empty">
                        <CreditCard size={42} />
                        <h3>No Payments Found</h3>
                        <p>No payment records match your search.</p>
                    </div>
                ) : !error && (
                    <>
                        <div className="payments-table-wrapper">
                            <table className="payments-table">
                                <thead>
                                    <tr>
                                        <th>Receipt Details</th>
                                        <th>Invoice / Booking</th>
                                        <th>Guest</th>
                                        <th>Payment Date</th>
                                        <th>Method</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                        <th>Received By</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedPayments.map((payment) => (
                                        <tr key={payment.id}>
                                            <td>
                                                <strong>
                                                    {payment.receipt_no}
                                                </strong>
                                            </td>

                                            <td>
                                                <strong>
                                                    {payment.invoice_no || "-"}
                                                </strong>
                                                <small>
                                                    {payment.booking_no || "-"}
                                                </small>
                                            </td>

                                            <td>
                                                <strong>
                                                    {payment.guest_name || "-"}
                                                </strong>
                                            </td>

                                            <td>
                                                {formatDate(payment.payment_date)}
                                            </td>

                                            <td>
                                                <span className="payment-method-badge">
                                                    {payment.payment_method?.replace(
                                                        "_",
                                                        " "
                                                    ) || "-"}
                                                </span>
                                            </td>

                                            <td className="payment-amount">
                                                {formatCurrency(payment.amount)}
                                            </td>

                                            <td>
                                                <span
                                                    className={`payment-status-badge ${getStatusClass(
                                                        payment.payment_status
                                                    )}`}
                                                >
                                                    {payment.payment_status}
                                                </span>
                                            </td>

                                            <td>
                                                {payment.received_by_name || "-"}
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="payment-view-btn"
                                                    title="View Invoice"
                                                    onClick={() =>
                                                        navigate(
                                                            `/invoices/${payment.invoice_id}`
                                                        )
                                                    }
                                                >
                                                    <Eye size={17} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="payments-pagination">
                            <span>
                                Showing {filteredPayments.length === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1}
                                {" - "}
                                {Math.min(page * PAGE_LIMIT, filteredPayments.length)}
                                {" of "}
                                {filteredPayments.length} payments
                            </span>

                            <div>
                                <button
                                    disabled={page <= 1}
                                    onClick={() => setPage((prev) => prev - 1)}
                                >
                                    Previous
                                </button>

                                <span>
                                    {page} / {totalPages}
                                </span>

                                <button
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((prev) => prev + 1)}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                )}

            </div>
        </div>
    );
};

export default Payments;
