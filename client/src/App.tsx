import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { GridSpotlight } from "@/components/layout/GridSpotlight";
import { Navbar } from "@/components/layout/Navbar";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import { queryClient } from "@/lib/queryClient";
import { AdminEventBookingsPage } from "@/pages/AdminEventBookingsPage";
import { AdminEventsPage } from "@/pages/AdminEventsPage";
import { EventsPage } from "@/pages/EventsPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { LoginPage } from "@/pages/LoginPage";
import { MyBookingsPage } from "@/pages/MyBookingsPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <GridSpotlight />
          <div className="relative z-10 flex min-h-screen flex-col bg-transparent">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/forgot-password"
                  element={<ForgotPasswordPage />}
                />
                <Route
                  path="/reset-password"
                  element={<ForgotPasswordPage initialStep="reset" />}
                />

                <Route element={<ProtectedRoute />}>
                  <Route path="/" element={<EventsPage />} />
                  <Route path="/bookings" element={<MyBookingsPage />} />
                </Route>

                <Route element={<ProtectedRoute requireAdmin />}>
                  <Route path="/admin" element={<AdminEventsPage />} />
                  <Route
                    path="/admin/events/:id/bookings"
                    element={<AdminEventBookingsPage />}
                  />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
          <Toaster richColors position="bottom-right" />
        </BrowserRouter>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
