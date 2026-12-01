import { useEffect, useState, useRef } from "react";
import toast from "react-hot-toast";
import CheckInModal from "../components/CheckInModal";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ClipboardList,
  Search,
  RefreshCw,
  Users,
  CircleCheck,
  Clock3,
  UserPlus,
  LoaderCircle,
  AlertCircle,
  CalendarX,
  Phone,
  ClipboardCheck,
  Stethoscope,
  Ticket,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import AppointmentStatus from "../components/AppointmentStatus";
import api from "../services/api";
import {
  getClinicToday,
  formatClinicTime,
} from "../utils/clinicTime";
const statusFilters = [
  { label: "All Appointments", value: "all" },
  { label: "Booked", value: "booked" },
  { label: "Checked In", value: "checked_in" },
  { label: "In Consultation", value: "in_consultation" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "No Show", value: "no_show" },
];
const StaffAppointments = () => {
  const [date, setDate] = useState(getClinicToday());
  const [doctorId, setDoctorId] = useState("all");
  const [status, setStatus] = useState("all");
  const [source, setSource] = useState("all");
  const [search, setSearch] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [checkInAppointment, setCheckInAppointment] =
    useState(null);
  const [checkInResult, setCheckInResult] =
    useState(null);
  const [checkInLoading, setCheckInLoading] =
    useState(false);
  const [checkInError, setCheckInError] =
    useState("");
  const checkInSubmittingRef = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    const fetchAppointments = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get(
          "/staff/appointments",
          {
            params: { date, doctorId },
            signal: controller.signal,
          }
        );
        setAppointments(
          response.data.appointments || []
        );
        setDoctors(response.data.doctors || []);
        setStats(response.data.stats || {});
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err.response?.data?.message ||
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
  }, [date, doctorId, retry]);
  const filteredAppointments = appointments.filter(
    (appointment) => {
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        appointment.patientName
          ?.toLowerCase()
          .includes(query) ||
        appointment.patientPhone?.includes(query) ||
        appointment.doctor?.name
          ?.toLowerCase()
          .includes(query) ||
        appointment.doctor?.specialty
          ?.toLowerCase()
          .includes(query) ||
        (
          appointment.tokenNumber != null &&
          String(appointment.tokenNumber).includes(query)
        );
      const matchesStatus =
        status === "all" ||
        appointment.status === status;
      const matchesSource =
        source === "all" ||
        appointment.source === source;
      return (
        matchesSearch &&
        matchesStatus &&
        matchesSource
      );
    }
  );
  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setSource("all");
    setDoctorId("all");
    setDate(getClinicToday());
  };
  const openCheckInModal = (appointment) => {
    setCheckInAppointment(appointment);
    setCheckInResult(null);
    setCheckInError("");
  };
  const closeCheckInModal = () => {
    if (checkInSubmittingRef.current) return;
    setCheckInAppointment(null);
    setCheckInResult(null);
    setCheckInError("");
  };
  const handleCheckIn = async () => {
    if (
      !checkInAppointment ||
      checkInSubmittingRef.current
    ) {
      return;
    }
    try {
      checkInSubmittingRef.current = true;
      setCheckInLoading(true);
      setCheckInError("");
      const response = await api.patch(
        `/appointments/${checkInAppointment.id}/check-in`
      );
      const updatedAppointment =
        response.data.appointment;
      // Update appointment records immediately
      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment.id === updatedAppointment.id
            ? {
                ...appointment,
                status: updatedAppointment.status,
                tokenNumber:
                  updatedAppointment.tokenNumber,
                checkedInAt:
                  updatedAppointment.checkedInAt,
              }
            : appointment
        )
      );
      // Display generated token
      setCheckInResult(response.data);
      toast.success(response.data.message);
      // Refresh appointment records and statistics
      setRetry((previous) => previous + 1);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Unable to confirm check-in. Please retry.";
      setCheckInError(message);
      toast.error(message);
    } finally {
      checkInSubmittingRef.current = false;
      setCheckInLoading(false);
    }
  };
  const renderCheckInAction = (appointment) => {
    const isToday = appointment.dateKey === getClinicToday();
    if (appointment.status === "booked" && isToday) {
      return (
        <button type="button" onClick={() => openCheckInModal(appointment)}
          className="inline-flex items-center justify-center gap-1.5 bg-primary text-white rounded-lg px-3 py-2 text-xs font-semibold hover:bg-primary-dark transition whitespace-nowrap">
          <ClipboardCheck size={15} /> Check In
        </button>
      );
    }
    if (appointment.status === "checked_in") {
      return <span className="inline-flex items-center gap-1.5 text-emerald-600 text-xs font-semibold whitespace-nowrap"><CircleCheck size={15} /> Checked In</span>;
    }
    if (appointment.status === "booked" && !isToday) {
      return <span className="text-xs text-slate-400">Check-in on visit date</span>;
    }
    return <span className="text-xs text-slate-400">—</span>;
  };
  const renderToken = (appointment) => {
    if (appointment.tokenNumber == null) {
      return (
        <span className="text-xs text-slate-400">
          Not assigned
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-teal-50 text-primary px-2.5 py-1.5 rounded-lg text-xs font-bold">
        <Ticket size={14} />
        #{String(appointment.tokenNumber).padStart(2, "0")}
      </span>
    );
  };
  const renderSource = (appointment) => (
    <span
      className={`inline-flex rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
        appointment.source === "walk_in"
          ? "bg-purple-50 text-purple-700"
          : "bg-blue-50 text-blue-700"
      }`}
    >
      {appointment.source === "walk_in"
        ? "Walk-in"
        : "Online"}
    </span>
  );
  return (
    <DashboardLayout title="Appointments">
      <div className="space-y-7 min-w-0">
        {/* Header Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white">
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />
          <div className="relative flex items-center justify-between gap-5">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-xs mb-4">
                <ClipboardList size={15} />
                Reception Management
              </div>
              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold">
                Manage Appointments
              </h1>
              <p className="text-sm sm:text-base text-teal-50/80 mt-3 max-w-xl">
                View patient bookings, monitor appointment
                statuses and coordinate clinic visits
                from one place.
              </p>
              <Link
                to="/staff/walk-ins"
                className="inline-flex items-center gap-2 bg-white text-primary px-4 py-3 rounded-xl text-sm font-bold mt-5 hover:bg-teal-50 transition"
              >
                <UserPlus size={18} />
                Register Walk-in
              </Link>
            </div>
            <div className="hidden sm:flex w-28 h-28 shrink-0 rounded-3xl bg-white/10 border border-white/20 items-center justify-center">
              <CalendarDays size={56} strokeWidth={1.3} />
            </div>
          </div>
        </section>
        {/* Statistics */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Total Appointments"
              value={stats.total || 0}
              subtitle="Selected date and doctor"
              icon={CalendarDays}
              color="teal"
            />
            <StatCard
              title="Scheduled Bookings"
              value={stats.booked || 0}
              subtitle="Awaiting patient arrival"
              icon={Clock3}
              color="blue"
            />
            <StatCard
              title="Waiting Patients"
              value={stats.waiting || 0}
              subtitle="Checked-in patients"
              icon={Users}
              color="orange"
            />
            <StatCard
              title="Completed Visits"
              value={stats.completed || 0}
              subtitle="Finished consultations"
              icon={CircleCheck}
              color="green"
            />
          </div>
        )}
        {/* Filters */}
        <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-slate-900">
                Find Appointments
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Search and filter clinic appointment records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRetry((prev) => prev + 1)}
              disabled={loading}
              className="flex items-center gap-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Search */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                Search Patient
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  aria-label="Search appointments"
                  placeholder="Name, phone or token..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full min-w-0 border border-slate-200 rounded-xl pl-10 pr-3 py-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            {/* Date */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                Appointment Date
              </label>
              <input
                type="date"
                aria-label="Appointment date"
                value={date}
                onChange={(e) =>
                  setDate(e.target.value || getClinicToday())
                }
                className="w-full min-w-0 border border-slate-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-primary"
              />
            </div>
            {/* Doctor */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                Select Doctor
              </label>
              <select
                aria-label="Select doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full min-w-0 border border-slate-200 rounded-xl px-3 py-3 text-sm bg-white outline-none focus:border-primary"
              >
                <option value="all">All Doctors</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.name}
                  </option>
                ))}
              </select>
            </div>
            {/* Booking Source */}
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                Booking Source
              </label>
              <select
                aria-label="Booking source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-3 text-sm bg-white outline-none focus:border-primary"
              >
                <option value="all">All Sources</option>
                <option value="online">Online Booking</option>
                <option value="walk_in">Walk-in</option>
              </select>
            </div>
          </div>
          {/* Status Filters */}
          <div className="flex flex-wrap gap-2 mt-6">
            {statusFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatus(filter.value)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  status === filter.value
                    ? "bg-primary text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-primary"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 text-xs font-semibold text-primary hover:underline"
          >
            Reset All Filters
          </button>
        </section>
        {/* Appointment Records */}
        <section className="bg-white border border-slate-100 rounded-2xl shadow-sm min-w-0">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-slate-900">
                Appointment Records
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                All appointment timings are displayed in IST.
              </p>
            </div>
            {!loading && !error && (
              <span className="bg-teal-50 text-primary rounded-full px-3 py-1.5 text-xs font-bold">
                {filteredAppointments.length} records
              </span>
            )}
          </div>
          {loading ? (
            <div className="py-20 flex flex-col items-center gap-3">
              <LoaderCircle
                size={34}
                className="animate-spin text-primary"
              />
              <p className="text-sm text-slate-500">
                Loading appointments...
              </p>
            </div>
          ) : error ? (
            <div className="py-16 px-5 text-center">
              <AlertCircle
                size={36}
                className="mx-auto text-red-400 mb-3"
              />
              <p className="text-sm text-red-600">
                {error}
              </p>
              <button
                onClick={() => setRetry((prev) => prev + 1)}
                className="mt-5 bg-primary text-white rounded-xl px-5 py-3 text-sm font-semibold"
              >
                Try Again
              </button>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="py-20 px-5 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                <CalendarX
                  size={30}
                  className="text-slate-400"
                />
              </div>
              <h3 className="font-bold text-slate-800">
                No appointments found
              </h3>
              <p className="text-sm text-slate-500 mt-2">
                Try changing the selected date or filters.
              </p>
              <button
                onClick={resetFilters}
                className="mt-5 text-primary text-sm font-semibold hover:underline"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        Patient
                      </th>
                      <th className="px-5 py-4 font-semibold">
                        Doctor
                      </th>
                      <th className="px-5 py-4 font-semibold">
                        Time
                      </th>
                      <th className="px-5 py-4 font-semibold">
                        Source
                      </th>
                      <th className="px-5 py-4 font-semibold">
                        Token
                      </th>
                      <th className="px-5 py-4 font-semibold">
                        Status
                      </th>
                      <th className="px-5 py-4 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAppointments.map((appointment) => (
                      <tr
                        key={appointment.id}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center font-bold">
                              {appointment.patientName
                                ?.charAt(0)
                                .toUpperCase() || "P"}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">
                                {appointment.patientName}
                              </p>
                              <p className="text-xs text-slate-400 mt-1">
                                {appointment.patientPhone ||
                                  "Phone not provided"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-5">
                          <p className="text-sm font-semibold text-slate-700">
                            {appointment.doctor?.name}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {appointment.doctor?.specialty}
                          </p>
                        </td>
                        <td className="px-5 py-5 text-sm text-slate-600 whitespace-nowrap">
                          {formatClinicTime(appointment.startAt)}
                        </td>
                        <td className="px-5 py-5">
                          {renderSource(appointment)}
                        </td>
                        <td className="px-5 py-5">
                          {renderToken(appointment)}
                        </td>
                        <td className="px-5 py-5">
                          <AppointmentStatus
                            status={appointment.status}
                          />
                        </td>
                        <td className="px-5 py-5">{renderCheckInAction(appointment)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobile Appointment Cards */}
              <div className="lg:hidden p-4 space-y-4">
                {filteredAppointments.map((appointment) => (
                  <article
                    key={appointment.id}
                    className="border border-slate-100 rounded-2xl p-4 bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center font-bold">
                          {appointment.patientName
                            ?.charAt(0)
                            .toUpperCase() || "P"}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-800 break-words">
                            {appointment.patientName}
                          </h3>
                          <div className="flex items-center gap-1 text-xs text-slate-400 mt-1">
                            <Phone size={12} />
                            {appointment.patientPhone ||
                              "Not provided"}
                          </div>
                        </div>
                      </div>
                      <AppointmentStatus
                        status={appointment.status}
                      />
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 mt-4 space-y-3">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Stethoscope
                          size={17}
                          className="text-primary shrink-0"
                        />
                        <span>
                          {appointment.doctor?.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Clock3
                          size={17}
                          className="text-primary"
                        />
                        {formatClinicTime(appointment.startAt)}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {renderSource(appointment)}
                        {renderToken(appointment)}
                      </div>
                      <div className="border-t border-slate-200 pt-3 flex justify-end">
                        {renderCheckInAction(appointment)}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <div className="border-t border-slate-100 px-5 py-4">
                <p className="text-xs text-slate-500">
                  Showing {filteredAppointments.length} of{" "}
                  {appointments.length} appointments
                </p>
              </div>
            </>
          )}
        </section>
      </div>
      {checkInAppointment && (
        <CheckInModal
          appointment={checkInAppointment}
          result={checkInResult}
          loading={checkInLoading}
          error={checkInError}
          onConfirm={handleCheckIn}
          onClose={closeCheckInModal}
        />
      )}
    </DashboardLayout>
  );
};
export default StaffAppointments;
