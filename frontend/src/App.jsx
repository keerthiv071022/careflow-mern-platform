
import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import {
  HeartPulse,
  Loader2,
  ArrowLeft,
} from "lucide-react";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./routes/ProtectedRoute";

// ========================================
// PUBLIC PAGES
// ========================================

const Home = lazy(() =>
  import("./pages/Home")
);

const Login = lazy(() =>
  import("./pages/Login")
);

const Register = lazy(() =>
  import("./pages/Register")
);

const Doctors = lazy(() =>
  import("./pages/Doctors")
);

const DoctorDetails = lazy(() =>
  import("./pages/DoctorDetails")
);

// ========================================
// PATIENT PAGES
// ========================================

const PatientDashboard = lazy(() =>
  import("./pages/PatientDashboard")
);

const MyAppointments = lazy(() =>
  import("./pages/MyAppointments")
);

const MyQueue = lazy(() =>
  import("./pages/MyQueue")
);

const PatientProfile = lazy(() =>
  import("./pages/PatientProfile")
);

// ========================================
// DOCTOR PAGES
// ========================================

const DoctorDashboard = lazy(() =>
  import("./pages/DoctorDashboard")
);

const DoctorAppointments = lazy(() =>
  import("./pages/DoctorAppointments")
);

const DoctorAvailability = lazy(() =>
  import("./pages/DoctorAvailability")
);

const DoctorQueue = lazy(() =>
  import("./pages/DoctorQueue")
);

// ========================================
// STAFF PAGES
// ========================================

const StaffDashboard = lazy(() =>
  import("./pages/StaffDashboard")
);

const StaffAppointments = lazy(() =>
  import("./pages/StaffAppointments")
);

const StaffWalkIns = lazy(() =>
  import("./pages/StaffWalkIns")
);

const StaffQueue = lazy(() =>
  import("./pages/StaffQueue")
);

const StaffReports = lazy(() =>
  import("./pages/StaffReports")
);

// ========================================
// PREMIUM PAGE LOADER
// ========================================

const PageLoader = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative min-h-screen overflow-hidden flex items-center justify-center bg-linear-to-br from-teal-50 via-white to-slate-50 px-4"
    >

      <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-100/60 blur-3xl" />

      <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-100/50 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center text-center">

        <div className="relative">

          <div className="h-20 w-20 rounded-3xl bg-linear-to-br from-teal-600 to-emerald-500 flex items-center justify-center shadow-xl shadow-teal-200">

            <HeartPulse
              size={40}
              className="text-white"
            />

          </div>

          <div className="absolute -bottom-2 -right-2 h-9 w-9 rounded-full bg-white shadow-md flex items-center justify-center">

            <Loader2
              size={21}
              className="animate-spin text-teal-600"
            />

          </div>

        </div>

        <h1 className="mt-7 text-3xl font-bold tracking-tight text-teal-800">
          CareFlow<span className="text-teal-500">.</span>
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Healthcare, simplified.
        </p>

        <div className="mt-7 flex items-center gap-2">

          {[0, 1, 2].map((item) => (
            <span
              key={item}
              className="h-2.5 w-2.5 rounded-full bg-teal-500 animate-bounce"
              style={{
                animationDelay: `${item * 150}ms`,
              }}
            />
          ))}

        </div>

        <p className="mt-5 text-xs font-medium text-slate-400">
          Preparing your experience...
        </p>

      </div>
    </div>
  );
};

// ========================================
// 404 PAGE
// ========================================

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-teal-50 via-white to-slate-100 px-4">

      <div className="max-w-md text-center">

        <div className="mx-auto h-20 w-20 rounded-3xl bg-teal-100 flex items-center justify-center text-teal-700">

          <HeartPulse size={40} />

        </div>

        <h1 className="mt-6 text-8xl font-bold text-teal-700 tracking-tight">
          404
        </h1>

        <h2 className="mt-4 text-2xl font-bold text-slate-800">
          Page Not Found
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          The page you are looking for may have
          been moved or is no longer available.
        </p>

        <Link
          to="/"
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800 transition shadow-lg shadow-teal-100"
        >

          <ArrowLeft size={18} />

          Back to Home

        </Link>

      </div>
    </div>
  );
};

// ========================================
// MAIN APPLICATION
// ========================================

const App = () => {
  return (
    <BrowserRouter>

      <AuthProvider>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: "12px",
              padding: "14px",
            },
          }}
        />

        <Suspense fallback={<PageLoader />}>

          <Routes>

            {/* PUBLIC ROUTES */}

            <Route
              path="/"
              element={<Home />}
            />

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/register"
              element={<Register />}
            />

            <Route
              path="/doctors"
              element={<Doctors />}
            />

            <Route
              path="/doctors/:id"
              element={<DoctorDetails />}
            />

            {/* PATIENT ROUTES */}

            <Route
              path="/patient/dashboard"
              element={
                <ProtectedRoute roles={["patient"]}>
                  <PatientDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient/appointments"
              element={
                <ProtectedRoute roles={["patient"]}>
                  <MyAppointments />
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient/queue"
              element={
                <ProtectedRoute roles={["patient"]}>
                  <MyQueue />
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient/profile"
              element={
                <ProtectedRoute roles={["patient"]}>
                  <PatientProfile />
                </ProtectedRoute>
              }
            />

            {/* DOCTOR ROUTES */}

            <Route
              path="/doctor/dashboard"
              element={
                <ProtectedRoute roles={["doctor"]}>
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/appointments"
              element={
                <ProtectedRoute roles={["doctor"]}>
                  <DoctorAppointments />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/availability"
              element={
                <ProtectedRoute roles={["doctor"]}>
                  <DoctorAvailability />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/queue"
              element={
                <ProtectedRoute roles={["doctor"]}>
                  <DoctorQueue />
                </ProtectedRoute>
              }
            />

            {/* STAFF ROUTES */}

            <Route
              path="/staff/dashboard"
              element={
                <ProtectedRoute roles={["staff"]}>
                  <StaffDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/staff/appointments"
              element={
                <ProtectedRoute roles={["staff"]}>
                  <StaffAppointments />
                </ProtectedRoute>
              }
            />

            <Route
              path="/staff/walk-ins"
              element={
                <ProtectedRoute roles={["staff"]}>
                  <StaffWalkIns />
                </ProtectedRoute>
              }
            />

            <Route
              path="/staff/queue"
              element={
                <ProtectedRoute roles={["staff"]}>
                  <StaffQueue />
                </ProtectedRoute>
              }
            />

            <Route
              path="/staff/reports"
              element={
                <ProtectedRoute roles={["staff"]}>
                  <StaffReports />
                </ProtectedRoute>
              }
            />

            {/* FALLBACK ROUTE */}

            <Route
              path="*"
              element={<NotFound />}
            />

          </Routes>

        </Suspense>

      </AuthProvider>

    </BrowserRouter>
  );
};

export default App;
