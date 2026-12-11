import { useAuth } from "../context/AuthContext";

const DashboardPlaceholder = () => {
    const { user, logout } = useAuth();

    return (
        <div style={{ padding: 30 }}>
            <h1>Welcome to LodgeEase</h1>

            <p>Login successful!</p>

            <p>Name: {user?.full_name}</p>
            <p>Username: {user?.username}</p>
            <p>Role: {user?.role_name}</p>

            <button onClick={logout}>Logout</button>
        </div>
    );
};

export default DashboardPlaceholder;