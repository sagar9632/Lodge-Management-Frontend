
import { useCallback, useEffect, useState } from "react";
import {
    ArrowLeft,
    Printer,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    FileText,
    User,
    CalendarDays,
    BedDouble,
    CreditCard,
    Wallet,
    Save,
    X
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import "./InvoiceDetails.css";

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

const formatDate = (value, includeTime = false) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        ...(includeTime && {
            hour: "2-digit",
            minute: "2-digit"
        })
    });
};

const formatLabel = (value) =>
    String(value || "—").replaceAll("_", " ");

function InvoiceDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [submittingPayment, setSubmittingPayment] = useState(false);
    const [paymentError, setPaymentError] = useState("");

    const [paymentForm, setPaymentForm] = useState({
        payment_method: "CASH",
        amount: "",
        transaction_reference: "",
        notes: ""
    });

    const fetchInvoice = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(`/invoices/${id}`);

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to load invoice."
                );
            }

            setInvoice(response.data.data);
        } catch (err) {
            setError(getErrorMessage(err));
            setInvoice(null);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchInvoice();
    }, [fetchInvoice]);

    const handlePrint = () => {
        window.print();
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmittingPayment(true);
            setPaymentError("");

            const amount = Number(paymentForm.amount);

            if (!amount || amount <= 0) {
                setPaymentError("Please enter a valid payment amount.");
                return;
            }

            const response = await api.post("/payments", {
                invoice_id: Number(id),
                payment_method: paymentForm.payment_method,
                amount,
                transaction_reference:
                    paymentForm.transaction_reference.trim() || null,
                notes: paymentForm.notes.trim() || null
            });

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Payment could not be recorded."
                );
            }

            setPaymentForm({
                payment_method: "CASH",
                amount: "",
                transaction_reference: "",
                notes: ""
            });

            setShowPaymentForm(false);

            await fetchInvoice();

        } catch (err) {
            setPaymentError(getErrorMessage(err));
        } finally {
            setSubmittingPayment(false);
        }
    };
    if (loading) {
        return (
            <div className="invoice-details-state">
                <LoaderCircle className="invoice-details-spinner" size={30} />
                <span>Loading invoice details...</span>
            </div>
        );
    }

    if (error || !invoice) {
        return (
            <div className="invoice-details-page">
                <div className="invoice-details-error">
                    <AlertCircle size={20} />
                    <span>{error || "Invoice not found."}</span>

                    <button type="button" onClick={fetchInvoice}>
                        Retry
                    </button>
                </div>

                <button
                    type="button"
                    className="invoice-details-secondary-btn"
                    onClick={() => navigate("/invoices")}
                >
                    <ArrowLeft size={17} />
                    Back to Invoices
                </button>
            </div>
        );
    }

    const summary = invoice.payment_summary || {};
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const payments = Array.isArray(invoice.payments)
        ? invoice.payments
        : [];

    const paidAmount = Number(summary.paid_amount) || 0;
    const balanceAmount = Number(summary.balance_amount) || 0;
    const grandTotal = Number(invoice.grand_total) || 0;

    const paymentStatus =
        balanceAmount <= 0
            ? "PAID"
            : paidAmount > 0
                ? "PARTIALLY_PAID"
                : "UNPAID";

    return (
        <div className="invoice-details-page">

            {/* Header */}
            <div className="invoice-details-header no-print">
                <div>
                    <span className="invoice-details-eyebrow">
                        BILLING MANAGEMENT
                    </span>

                    <h1>Invoice Details</h1>

                    <p>View invoice information and payment transactions.</p>
                </div>

                <div className="invoice-details-header-actions">
                    <button
                        type="button"
                        className="invoice-details-secondary-btn"
                        onClick={() => navigate("/invoices")}
                    >
                        <ArrowLeft size={17} />
                        Back
                    </button>

                    <button
                        type="button"
                        className="invoice-details-secondary-btn"
                        onClick={fetchInvoice}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="invoice-details-print-btn"
                        onClick={handlePrint}
                    >
                        <Printer size={17} />
                        Print Invoice
                    </button>
                </div>
            </div>

            {/* Printable Invoice */}
            <div className="invoice-print-area">

                {/* Invoice Title */}
                <div className="invoice-paper-header">
                    <div className="invoice-paper-brand">
                        <div className="invoice-paper-logo">
                            <FileText size={25} />
                        </div>

                        <div>
                            <h2>INVOICE</h2>
                            <span>LODGЕ / HOTEL MANAGEMENT</span>
                        </div>
                    </div>

                    <div className="invoice-paper-number">
                        <strong>{invoice.invoice_no}</strong>
                        <span>
                            Date: {formatDate(invoice.invoice_date)}
                        </span>
                        <span>
                            Status: {formatLabel(invoice.invoice_status)}
                        </span>
                    </div>
                </div>

                {/* Guest and Booking */}
                <div className="invoice-info-grid">

                    <div className="invoice-info-box">
                        <div className="invoice-info-heading">
                            <User size={17} />
                            <strong>Bill To</strong>
                        </div>

                        <h3>{invoice.guest_name || "—"}</h3>
                        <p>{invoice.guest_mobile || "—"}</p>
                        <p>{invoice.guest_email || "—"}</p>
                    </div>

                    <div className="invoice-info-box">
                        <div className="invoice-info-heading">
                            <CalendarDays size={17} />
                            <strong>Booking Information</strong>
                        </div>

                        <h3>{invoice.booking_no || "—"}</h3>
                        <p>
                            Booking Status: {formatLabel(invoice.booking_status)}
                        </p>
                        <p>
                            Booking ID: {invoice.booking_id}
                        </p>
                    </div>

                </div>

                {/* Invoice Items */}
                <div className="invoice-section">
                    <div className="invoice-section-heading">
                        <h3>Invoice Items</h3>
                        <span>{items.length} Items</span>
                    </div>

                    <div className="invoice-details-table-wrap">
                        <table className="invoice-details-table">
                            <thead>
                                <tr>
                                    <th>DESCRIPTION</th>
                                    <th>TYPE</th>
                                    <th>QTY</th>
                                    <th>UNIT PRICE</th>
                                    <th>DISCOUNT</th>
                                    <th>TAX</th>
                                    <th>TOTAL</th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="invoice-no-items">
                                            No invoice items found.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="invoice-item-description">
                                                    <BedDouble size={16} />
                                                    <span>{item.description}</span>
                                                </div>
                                            </td>

                                            <td>{formatLabel(item.item_type)}</td>
                                            <td>{item.quantity}</td>
                                            <td>{formatCurrency(item.unit_price)}</td>
                                            <td>{formatCurrency(item.discount_amount)}</td>
                                            <td>{formatCurrency(item.tax_amount)}</td>
                                            <td>
                                                <strong>
                                                    {formatCurrency(item.total_amount)}
                                                </strong>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Totals */}
                <div className="invoice-totals-wrapper">
                    <div className="invoice-totals">
                        <div>
                            <span>Subtotal</span>
                            <strong>{formatCurrency(invoice.subtotal)}</strong>
                        </div>

                        <div>
                            <span>
                                Discount
                                {invoice.discount_type
                                    ? ` (${formatLabel(invoice.discount_type)})`
                                    : ""}
                            </span>
                            <strong>
                                - {formatCurrency(invoice.discount_amount)}
                            </strong>
                        </div>

                        <div>
                            <span>Tax ({Number(invoice.tax_rate) || 0}%)</span>
                            <strong>{formatCurrency(invoice.tax_amount)}</strong>
                        </div>

                        <div className="invoice-grand-total">
                            <span>Grand Total</span>
                            <strong>{formatCurrency(grandTotal)}</strong>
                        </div>
                    </div>
                </div>

                {/* Payment Summary */}
                <div className="invoice-payment-summary">
                    <div className="invoice-section-heading">
                        <h3>Payment Summary</h3>

                        <div className="invoice-payment-heading-actions">
                            <span className={`invoice-detail-status ${paymentStatus.toLowerCase().replaceAll("_", "-")}`}>
                                {formatLabel(paymentStatus)}
                            </span>

                            {balanceAmount > 0 && (
                                <button
                                    type="button"
                                    className="invoice-receive-payment-btn no-print"
                                    onClick={() => {
                                        setPaymentError("");
                                        setPaymentForm({
                                            payment_method: "CASH",
                                            amount: String(balanceAmount),
                                            transaction_reference: "",
                                            notes: ""
                                        });
                                        setShowPaymentForm(true);
                                    }}
                                >
                                    <CreditCard size={16} />
                                    Receive Payment
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="invoice-payment-cards">
                        <div>
                            <Wallet size={19} />
                            <span>Total Amount</span>
                            <strong>{formatCurrency(grandTotal)}</strong>
                        </div>

                        <div>
                            <CreditCard size={19} />
                            <span>Paid Amount</span>
                            <strong className="invoice-paid-text">
                                {formatCurrency(paidAmount)}
                            </strong>
                        </div>

                        <div>
                            <FileText size={19} />
                            <span>Balance Amount</span>
                            <strong className="invoice-balance-text">
                                {formatCurrency(balanceAmount)}
                            </strong>
                        </div>
                    </div>
                </div>


                {/* Receive Payment Form */}
                {showPaymentForm && balanceAmount > 0 && (
                    <div className="invoice-receive-payment-card no-print">

                        <div className="invoice-receive-payment-header">
                            <div>
                                <h3>Receive Payment</h3>
                                <p>
                                    Outstanding Balance:{" "}
                                    <strong>{formatCurrency(balanceAmount)}</strong>
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowPaymentForm(false);
                                    setPaymentError("");
                                }}
                                disabled={submittingPayment}
                                className="invoice-payment-close-btn"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={handlePaymentSubmit}>

                            <div className="invoice-payment-form-grid">

                                <div className="invoice-payment-form-group">
                                    <label>Payment Amount *</label>
                                    <input
                                        type="number"
                                        min="0.01"
                                        max={balanceAmount}
                                        step="0.01"
                                        value={paymentForm.amount}
                                        onChange={(e) =>
                                            setPaymentForm((prev) => ({
                                                ...prev,
                                                amount: e.target.value
                                            }))
                                        }
                                        placeholder="Enter amount"
                                        required
                                    />
                                    <small>
                                        Maximum payable: {formatCurrency(balanceAmount)}
                                    </small>
                                </div>

                                <div className="invoice-payment-form-group">
                                    <label>Payment Method *</label>
                                    <select
                                        value={paymentForm.payment_method}
                                        onChange={(e) =>
                                            setPaymentForm((prev) => ({
                                                ...prev,
                                                payment_method: e.target.value
                                            }))
                                        }
                                        required
                                    >
                                        <option value="CASH">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="CARD">Card</option>
                                        <option value="BANK_TRANSFER">Bank Transfer</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </div>

                                <div className="invoice-payment-form-group">
                                    <label>Transaction Reference</label>
                                    <input
                                        type="text"
                                        value={paymentForm.transaction_reference}
                                        onChange={(e) =>
                                            setPaymentForm((prev) => ({
                                                ...prev,
                                                transaction_reference: e.target.value
                                            }))
                                        }
                                        placeholder="UPI ID / Transaction ID"
                                        maxLength={150}
                                    />
                                </div>

                                <div className="invoice-payment-form-group">
                                    <label>Notes</label>
                                    <input
                                        type="text"
                                        value={paymentForm.notes}
                                        onChange={(e) =>
                                            setPaymentForm((prev) => ({
                                                ...prev,
                                                notes: e.target.value
                                            }))
                                        }
                                        placeholder="Optional payment notes"
                                    />
                                </div>

                            </div>

                            {paymentError && (
                                <div className="invoice-payment-error">
                                    <AlertCircle size={17} />
                                    <span>{paymentError}</span>
                                </div>
                            )}

                            <div className="invoice-payment-form-actions">
                                <button
                                    type="button"
                                    className="invoice-payment-cancel-btn"
                                    onClick={() => {
                                        setShowPaymentForm(false);
                                        setPaymentError("");
                                    }}
                                    disabled={submittingPayment}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="invoice-payment-submit-btn"
                                    disabled={submittingPayment}
                                >
                                    {submittingPayment ? (
                                        <>
                                            <LoaderCircle
                                                size={17}
                                                className="invoice-details-spinner"
                                            />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={17} />
                                            Save Payment
                                        </>
                                    )}
                                </button>
                            </div>

                        </form>
                    </div>
                )}


                {/* Payment History */}
                <div className="invoice-section">
                    <div className="invoice-section-heading">
                        <h3>Payment History</h3>
                        <span>{payments.length} Transactions</span>
                    </div>

                    <div className="invoice-details-table-wrap">
                        <table className="invoice-details-table">
                            <thead>
                                <tr>
                                    <th>RECEIPT NO.</th>
                                    <th>PAYMENT DATE</th>
                                    <th>METHOD</th>
                                    <th>REFERENCE</th>
                                    <th>STATUS</th>
                                    <th>AMOUNT</th>
                                </tr>
                            </thead>

                            <tbody>
                                {payments.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="invoice-no-items">
                                            No payments recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    payments.map((payment) => (
                                        <tr key={payment.id}>
                                            <td>
                                                <strong>{payment.receipt_no}</strong>
                                            </td>

                                            <td>
                                                {formatDate(payment.payment_date, true)}
                                            </td>

                                            <td>
                                                {formatLabel(payment.payment_method)}
                                            </td>

                                            <td>
                                                {payment.transaction_reference || "—"}
                                            </td>

                                            <td>
                                                <span className={`invoice-detail-status ${String(payment.payment_status).toLowerCase()}`}>
                                                    {formatLabel(payment.payment_status)}
                                                </span>
                                            </td>

                                            <td>
                                                <strong>
                                                    {formatCurrency(payment.amount)}
                                                </strong>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Notes */}
                {invoice.notes && (
                    <div className="invoice-notes">
                        <strong>Notes</strong>
                        <p>{invoice.notes}</p>
                    </div>
                )}

                <div className="invoice-paper-footer">
                    <p>Thank you for your business!</p>
                    <span>Computer generated invoice.</span>
                </div>

            </div>
        </div>
    );
}

export default InvoiceDetails;
