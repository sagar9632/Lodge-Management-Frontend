import { Link } from "react-router-dom";

const Unauthorized = () => (
    <div style={{ textAlign: "center", padding: "80px 20px" }}>
        <h1>403 - Access Denied</h1>
        <p>You do not have permission to access this page.</p>
        <Link to="/dashboard">Back to Dashboard</Link>
    </div>
);

export default Unauthorized;