
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Verify existing login session
  
useEffect(() => {
    let isMounted = true;

    const verifyUser = async () => {
        const token = localStorage.getItem("lodge_token");

        if (!token) {
            if (isMounted) setLoading(false);
            return;
        }

        try {
            const response = await api.get("/auth/me");

            const loggedInUser =
                response.data.user ||
                response.data.data ||
                null;

            if (!loggedInUser) {
                throw new Error("User data not found");
            }

            if (isMounted) {
                setUser(loggedInUser);
            }
        } catch (error) {
            console.error(
                "Session verification failed:",
                error.response?.data || error.message
            );

            localStorage.removeItem("lodge_token");

            if (isMounted) {
                setUser(null);
            }
        } finally {
            if (isMounted) {
                setLoading(false);
            }
        }
    };

    verifyUser();

    return () => {
        isMounted = false;
    };
}, []);


    // Login
    const login = async (username, password) => {
        const response = await api.post("/auth/login", {
            username,
            password
        });

        const { token, user: loggedInUser } = response.data;

        if (!token || !loggedInUser) {
            throw new Error("Invalid login response from server");
        }

        localStorage.setItem("lodge_token", token);
        setUser(loggedInUser);

        return loggedInUser;
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("lodge_token");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
};
