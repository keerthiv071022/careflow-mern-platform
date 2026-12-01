import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  CalendarDays,
  CalendarCheck,
  Clock3,
  Plus,
  RefreshCw,
  AlertCircle,
  LoaderCircle,
  Search,
  X,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import AppointmentCard from "../components/AppointmentCard";

import api from "../services/api";

import {
  formatClinicDate,
  formatClinicTime,
} from "../utils/clinicTime";

const filters = [
  { label: "All Appointments", value: "all" },
  { label: "Upcoming", value: "upcoming" },
  { label: "Checked In", value: "checked_in" },
  { label: "In Consultation", value: "in_consultation" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "No Show", value: "no_show" },
];

const isUpcoming = (appointment) =>
  appointment.status === "booked" &&
  new Date(appointment.startAt).getTime() >
    Date.now();

const MyAppointments = () => {
  const [appointments, setAppointments] =
    useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [filter, setFilter] = useState("all");

  const [search, setSearch] = useState("");

  const [retry, setRetry] = useState(0);

  const [cancelTarget, setCancelTarget] =
    useState(null);

  const [cancelling, setCancelling] =
    useState(false);

  // Fetch patient appointments

  useEffect(() => {
    const controller = new AbortController();

    const fetchAppointments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          "/appointments/mine",
          {
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setAppointments(
            response.data.appointments || []
          );
        }

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
          "Unable to load appointments."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAppointments();

    return () => controller.abort();

  }, [retry]);

  // Appointment statistics

  const upcomingCount = appointments.filter(
    isUpcoming
  ).length;

  const completedCount = appointments.filter(
    (appointment) =>
      appointment.status === "completed"
  ).length;

  const cancelledCount = appointments.filter(
    (appointment) =>
      appointment.status === "cancelled"
  ).length;

  // Search and filter

  const filteredAppointments = appointments
    .filter((appointment) => {
      const matchesStatus =
        filter === "all" ||
        (filter === "upcoming"
          ? isUpcoming(appointment)
          : appointment.status === filter);

      const doctorName =
        appointment.doctor?.name || "";

      const specialty =
        appointment.doctor?.specialty || "";

      const query = search.trim().toLowerCase();

      const matchesSearch =
        doctorName.toLowerCase().includes(query) ||
        specialty.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      if (filter === "upcoming") {
        return (
          new Date(a.startAt) -
          new Date(b.startAt)
        );
      }

      return (
        new Date(b.startAt) -
        new Date(a.startAt)
      );
    });

  // Cancel appointment

  const handleCancel = async () => {
    if (!cancelTarget || cancelling) return;

    try {
      setCancelling(true);

      const response = await api.patch(
        `/appointments/${cancelTarget.id}/cancel`
      );

      const updatedAppointment =
        response.data.appointment;

      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment.id === updatedAppointment.id
            ? updatedAppointment
            : appointment
        )
      );

      setCancelTarget(null);

      toast.success(
        "Appointment cancelled successfully."
      );

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to cancel appointment."
      );

      setCancelTarget(null);
      setRetry((previous) => previous + 1);

    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardLayout title="My Appointments">

      {/* Page heading */}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">

        <div>

          <h1 className="font-heading text-3xl font-extrabold text-slate-900">
            My Appointments
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            View and manage all your healthcare consultations.
          </p>

        </div>

        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 bg-primary text-white px-5 py-3.5 rounded-xl font-semibold text-sm hover:bg-primary-dark transition"
        >
          <Plus size={19} />
          Book Appointment
        </Link>

      </div>

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

        <StatCard
          title="Total Appointments"
          value={loading || error ? "—" : appointments.length}
          subtitle="All your appointments"
          icon={CalendarDays}
          color="teal"
        />

        <StatCard
          title="Upcoming"
          value={loading || error ? "—" : upcomingCount}
          subtitle="Scheduled consultations"
          icon={Clock3}
          color="blue"
        />

        <StatCard
          title="Completed"
          value={loading || error ? "—" : completedCount}
          subtitle="Successful consultations"
          icon={CalendarCheck}
          color="green"
        />

        <StatCard
          title="Cancelled"
          value={loading || error ? "—" : cancelledCount}
          subtitle="Cancelled appointments"
          icon={XCircle}
          color="orange"
        />

      </div>

      {/* Search and filters */}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-7">

        <div className="flex flex-wrap items-center gap-4">

          <div className="relative flex-1 min-w-[200px]">

            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search doctor or specialty..."
              aria-label="Search appointments"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 py-3 text-sm outline-none focus:border-primary"
            />

          </div>

          <button
            disabled={loading || cancelling}
            onClick={() =>
              setRetry((previous) => previous + 1)
            }
            className="inline-flex items-center gap-2 border border-slate-200 px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-primary cursor-pointer disabled:opacity-50"
          >

            <RefreshCw
              size={17}
              className={
                loading ? "animate-spin" : ""
              }
            />

            Refresh

          </button>

        </div>

        <div className="mt-5 flex flex-wrap gap-2">

          {filters.map((item) => (
            <button
              key={item.value}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={`px-4 py-2.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                filter === item.value
                  ? "bg-primary border-primary text-white"
                  : "bg-white border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
              }`}
            >
              {item.label}
            </button>
          ))}

        </div>

      </div>

      {/* Appointment list */}

      {loading ? (

        <div className="bg-white rounded-3xl p-16 text-center">

          <LoaderCircle
            size={38}
            className="mx-auto text-primary animate-spin"
          />

          <p className="mt-4 text-sm text-slate-500">
            Loading your appointments...
          </p>

        </div>

      ) : error ? (

        <div className="bg-white rounded-3xl p-14 text-center">

          <AlertCircle
            size={42}
            className="mx-auto text-red-400"
          />

          <h3 className="mt-4 text-lg font-bold text-slate-900">
            Unable to load appointments
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {error}
          </p>

          <button
            onClick={() =>
              setRetry((previous) => previous + 1)
            }
            className="mt-5 bg-primary text-white px-6 py-3 rounded-xl cursor-pointer"
          >
            Try again
          </button>

        </div>

      ) : filteredAppointments.length === 0 ? (

        <div className="bg-white rounded-3xl border border-slate-100 p-14 text-center">

          <div className="w-24 h-24 bg-teal-50 text-primary rounded-full mx-auto flex items-center justify-center">

            <CalendarDays size={42} />

          </div>

          <h3 className="mt-5 font-heading text-xl font-extrabold text-slate-900">
            No appointments found
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {appointments.length === 0
              ? "Book your first consultation with one of our specialists."
              : "Try changing your search or appointment filter."}
          </p>

          {appointments.length === 0 ? (

            <Link
              to="/doctors"
              className="mt-6 inline-flex items-center gap-2 bg-primary text-white rounded-xl px-6 py-3 font-semibold"
            >
              <Plus size={18} />
              Book Appointment
            </Link>

          ) : (

            <button
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
              className="mt-6 bg-primary text-white rounded-xl px-6 py-3 cursor-pointer"
            >
              Clear filters
            </button>

          )}

        </div>

      ) : (

        <>

          <p className="mb-4 text-sm text-slate-500">
            Showing {filteredAppointments.length} of{" "}
            {appointments.length} appointments
          </p>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {filteredAppointments.map(
              (appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  onCancel={setCancelTarget}
                />
              )
            )}

          </div>

        </>

      )}

      {/* Cancellation confirmation modal */}

      {cancelTarget && (

        <div className="fixed inset-0 z-[100] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-5">

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-7 max-w-md w-full shadow-2xl"
          >

            <div className="flex items-center justify-between">

              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">

                <XCircle size={28} />

              </div>

              <button
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                aria-label="Close cancellation dialog"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={23} />
              </button>

            </div>

            <h2
              id="cancel-title"
              className="mt-5 font-heading text-2xl font-extrabold text-slate-900"
            >
              Cancel appointment?
            </h2>

            <p className="mt-3 text-sm text-slate-500 leading-relaxed">
              Are you sure you want to cancel this appointment?
              Your reserved time slot will be released.
            </p>

            <div className="mt-5 bg-slate-50 rounded-2xl p-5 space-y-2">

              <p className="font-bold text-slate-800">
                {cancelTarget.doctor?.name}
              </p>

              <p className="text-sm text-slate-500">
                {formatClinicDate(
                  cancelTarget.startAt
                )}
              </p>

              <p className="text-sm text-slate-500">
                {formatClinicTime(
                  cancelTarget.startAt
                )}
              </p>

            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">

              <button
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="border border-slate-200 rounded-xl py-3 text-sm font-semibold text-slate-600 cursor-pointer"
              >
                Keep appointment
              </button>

              <button
                disabled={cancelling}
                onClick={handleCancel}
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >

                {cancelling ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    Cancelling...
                  </>
                ) : (
                  "Yes, cancel"
                )}

              </button>

            </div>

          </motion.div>

        </div>

      )}

    </DashboardLayout>
  );
};

export default MyAppointments;