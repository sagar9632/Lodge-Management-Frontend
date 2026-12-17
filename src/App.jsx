
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";

import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import MainLayout from "./layouts/MainLayout";

import Login from "./pages/Login";
import Unauthorized from "./pages/Unauthorized";
import Dashboard from "./pages/Dashboard/Dashboard";
import ModulePlaceholder from "./pages/ModulePlaceholder";
import Rooms from "./pages/Rooms/Rooms";
import RoomTypes from "./pages/RoomTypes/RoomTypes";
import Tariffs from "./pages/Tariffs/Tariffs";
import RoomAvailability from "./pages/RoomAvailability/RoomAvailability";
import Bookings from "./pages/Bookings/Bookings";
import CreateBooking from "./pages/Bookings/CreateBooking";
import BookingDetails from "./pages/Bookings/BookingDetails";
import Invoices from "./pages/Invoices/Invoices";
import InvoiceDetails from "./pages/Invoices/InvoiceDetails";
import Payments from "./pages/Payments/Payments";
function App() {
    return (
        <BrowserRouter>
            <ThemeProvider>
                <AuthProvider>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/unauthorized" element={<Unauthorized />} />

                        <Route element={<ProtectedRoute />}>
                            <Route element={<MainLayout />}>

                               <Route path="dashboard" element={<Dashboard />} />

                               <Route path="rooms" element={<Rooms />} />
                                <Route path="room-types" element={<RoomTypes />} />
                                <Route path="tariffs" element={<Tariffs />} />
                                <Route
                                    path="room-availability"
                                    element={<RoomAvailability />}
                                />
                              <Route path="bookings" element={<Bookings />} />
                              <Route path="bookings/create" element={<CreateBooking />} />
                              <Route path="bookings/:id" element={<BookingDetails />} />
                                <Route
                                    path="guests"
                                    element={<ModulePlaceholder title="Guest Management" />}
                                />

                                <Route
                                    path="invoices"
                                    element={<Invoices />} />
                              <Route
                                    path="/invoices/:id"
                                    element={<InvoiceDetails />}
                                />

                                <Route
                                    path="payments"
                                    element={<Payments />} />
                                

                                <Route element={
                                    <RoleRoute allowedRoles={["ADMIN", "MANAGER"]} />
                                }>
                                    <Route
                                        path="expenses"
                                        element={<ModulePlaceholder title="Expense Management" />}
                                    />

                                    <Route
                                        path="reports"
                                        element={<ModulePlaceholder title="Reports & Analytics" />}
                                    />

                                    <Route
                                        path="settings"
                                        element={<ModulePlaceholder title="Settings" />}
                                    />
                                </Route>

                                <Route element={
                                    <RoleRoute allowedRoles={["ADMIN"]} />
                                }>
                                    <Route
                                        path="users"
                                        element={<ModulePlaceholder title="User Management" />}
                                    />
                                </Route>

                            </Route>
                        </Route>

                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </AuthProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}

export default App;
