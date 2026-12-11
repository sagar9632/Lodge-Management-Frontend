
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Hotel, LockKeyhole, UserRound } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Login.css";

const Login = () => {
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) {
        return navigate("/dashboard", { replace: true });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!username.trim() || !password) {
            setError("Please enter username and password.");
            return;
        }

        try {
            setSubmitting(true);

            await login(username.trim(), password);

            navigate("/dashboard", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to login. Please check your credentials."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-decoration login-decoration-one" />
            <div className="login-decoration login-decoration-two" />

            <div className="login-card">
                <div className="login-brand">
                    <div className="login-logo">
                        <Hotel size={30} />
                    </div>

                    <h1>Lodge<span>Ease</span></h1>
                    <p>Hotel Management System</p>
                </div>

                <div className="login-heading">
                    <h2>Welcome Back</h2>
                    <p>Sign in to access your management dashboard.</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="login-field">
                        <label htmlFor="username">Username</label>

                        <div className="login-input-wrapper">
                            <UserRound size={19} />

                            <input
                                id="username"
                                type="text"
                                placeholder="Enter your username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>
                    </div>

                    <div className="login-field">
                        <label htmlFor="password">Password</label>

                        <div className="login-input-wrapper">
                            <LockKeyhole size={19} />

                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword
                                    ? <EyeOff size={19} />
                                    : <Eye size={19} />
                                }
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="login-error" role="alert">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="login-submit"
                        disabled={submitting}
                    >
                        {submitting ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <div className="login-footer">
                    Secure access to your hotel operations
                </div>
            </div>

            <div className="login-copyright">
                © {new Date().getFullYear()} LodgeEase. All rights reserved.
            </div>
        </div>
    );
};

export default Login;
