
import { useEffect, useState } from "react";

import {
  CalendarDays,
  Search,
  RefreshCw,
  Users,
  Clock3,
  CircleCheck,
  CalendarX,
  LoaderCircle,
  AlertCircle,
  UserRound,
  ClipboardList,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import AppointmentStatus from "../components/AppointmentStatus";
import api from "../services/api";

import {
  getClinicToday,
  formatClinicTime,
} from "../utils/clinicTime";

const filters = [
  { label: "All Appointments", value: "all" },
  { label: "Booked", value: "booked" },
  { label: "Checked In", value: "checked_in" },
  { label: "In Consultation", value: "in_consultation" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "No Show", value: "no_show" },
];

const DoctorAppointments = () => {
  const [date, setDate] = useState(getClinicToday());
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchAppointments = async () => {
      try {
        setLoading(true);
        setError("");
        setAppointments([]);
        setStats(null);

        const response = await api.get(
          "/doctor/appointments",
          {
            params: { date },
            signal: controller.signal,
          }
        );

        setAppointments(
          response.data.appointments || []
        );

        setStats(response.data.stats);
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
  }, [date, retry]);

  const filteredAppointments = appointments.filter(
    (appointment) => {
      const matchesStatus =
        filter === "all" ||
        appointment.status === filter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        (appointment.patientName || "")
          .toLowerCase()
          .includes(query) ||
        (appointment.patientPhone || "")
          .includes(query) ||
        String(appointment.tokenNumber ?? "")
          .includes(query);

      return matchesStatus && matchesSearch;
    }
  );

  const getStat = (key) =>
    loading || error ? "—" : stats?.[key] ?? 0;

  return (
    <DashboardLayout title="Appointments">

      <div className="space-y-7 min-w-0">

        {/* Page banner */}

        <section className="relative overflow-hidden bg-gradient-to-br from-[#134E4A] to-[#0F766E] rounded-3xl p-6 sm:p-8 text-white">

          <div className="absolute -right-12 -top-16 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-5">

            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full text-xs mb-4">
                <ClipboardList size={15} />
                Clinical Management
              </div>

              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
                Patient Appointments
              </h2>

              <p className="text-sm text-teal-50/80 mt-3 max-w-xl">
                View and organize your daily patient
                appointments, consultation schedules
                and appointment statuses.
              </p>

            </div>

            <div className="hidden sm:flex w-24 h-24 shrink-0 rounded-3xl bg-white/10 items-center justify-center">
              <CalendarDays size={48} strokeWidth={1.4} />
            </div>

          </div>

        </section>

        {/* Statistics */}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            title="Total Appointments"
            value={getStat("total")}
            subtitle="All patient visits"
            icon={CalendarDays}
            color="teal"
          />

          <StatCard
            title="Booked"
            value={getStat("booked")}
            subtitle="Scheduled appointments"
            icon={Clock3}
            color="blue"
          />

          <StatCard
            title="Waiting Patients"
            value={getStat("waiting")}
            subtitle="Checked-in patients"
            icon={Users}
            color="orange"
          />

          <StatCard
            title="Completed"
            value={getStat("completed")}
            subtitle="Finished consultations"
            icon={CircleCheck}
            color="green"
          />

        </div>

        {/* Appointment management */}

        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm min-w-0">

          <div className="p-4 sm:p-6 border-b border-slate-100 space-y-5">

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

              <div>

                <h2 className="font-heading text-lg font-extrabold text-slate-900">
                  Appointment Records
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Search and filter your patient appointments.
                </p>

              </div>

              <button
                onClick={() => setRetry((prev) => prev + 1)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-primary text-sm font-semibold hover:bg-teal-50 transition disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

            </div>

            {/* Search and date */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

              <div className="flex items-center gap-3 border border-slate-200 rounded-xl px-4 py-3 focus-within:border-primary">

                <Search
                  size={19}
                  className="text-slate-400 shrink-0"
                />

                <input
                  type="text"
                  value={search}
                  aria-label="Search appointments"
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search patient, phone or token..."
                  className="w-full min-w-0 text-sm outline-none bg-transparent"
                />

              </div>

              <div className="flex items-center gap-3 border border-slate-200 rounded-xl px-4 py-3">

                <CalendarDays
                  size={19}
                  className="text-primary shrink-0"
                />

                <input
                  type="date"
                  value={date}
                  aria-label="Appointment date"
                  onChange={(e) =>
                    setDate(e.target.value || getClinicToday())
                  }
                  className="w-full min-w-0 text-sm text-slate-700 outline-none bg-transparent"
                />

              </div>

            </div>

            {/* Status filters */}

            <div className="flex flex-wrap gap-2">

              {filters.map((item) => (

                <button
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  aria-pressed={filter === item.value}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    filter === item.value
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-primary"
                  }`}
                >
                  {item.label}
                </button>

              ))}

            </div>

          </div>

          {/* Loading state */}

          {loading ? (

            <div className="py-20 flex flex-col items-center gap-3">

              <LoaderCircle
                size={32}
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
                className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
              >
                Try Again
              </button>

            </div>

          ) : filteredAppointments.length === 0 ? (

            <div className="py-16 px-5 text-center">

              <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 flex items-center justify-center mb-4">

                <CalendarX
                  size={30}
                  className="text-primary"
                />

              </div>

              <h3 className="font-bold text-slate-800">
                No appointments found
              </h3>

              <p className="text-sm text-slate-500 mt-2">
                Try selecting another date or changing your filters.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-4 text-sm font-semibold text-primary"
              >
                Clear Filters
              </button>

            </div>

          ) : (

            <>

              {/* Desktop table */}

              <div className="hidden lg:block overflow-x-auto">

                <table className="w-full text-left whitespace-nowrap">

                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">

                    <tr>
                      <th className="px-5 py-4">Patient</th>
                      <th className="px-5 py-4">Time</th>
                      <th className="px-5 py-4">Token</th>
                      <th className="px-5 py-4">Source</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>

                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {filteredAppointments.map((appointment) => (

                      <tr
                        key={appointment.id}
                        className="hover:bg-slate-50/70 transition"
                      >

                        <td className="px-5 py-4">

                          <div className="flex items-center gap-3">

                            <div className="w-10 h-10 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center">
                              <UserRound size={20} />
                            </div>

                            <div>

                              <p className="text-sm font-bold text-slate-800">
                                {appointment.patientName}
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                {appointment.patientPhone ||
                                  "Phone not provided"}
                              </p>

                            </div>

                          </div>

                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatClinicTime(appointment.startAt)}
                        </td>

                        <td className="px-5 py-4 text-sm font-bold text-primary">
                          {appointment.tokenNumber != null
                            ? `#${String(
                                appointment.tokenNumber
                              ).padStart(2, "0")}`
                            : "—"}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {appointment.source === "walk_in"
                            ? "Walk-in"
                            : "Online"}
                        </td>

                        <td className="px-5 py-4">
                          <AppointmentStatus
                            status={appointment.status}
                          />
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

              {/* Mobile appointment cards */}

              <div className="lg:hidden divide-y divide-slate-100">

                {filteredAppointments.map((appointment) => (

                  <article
                    key={appointment.id}
                    className="p-4 space-y-4"
                  >

                    <div className="flex flex-wrap items-center justify-between gap-3">

                      <div className="flex items-center gap-3 min-w-0">

                        <div className="w-11 h-11 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center">
                          <UserRound size={21} />
                        </div>

                        <div className="min-w-0">

                          <p className="font-bold text-sm text-slate-800 break-words">
                            {appointment.patientName}
                          </p>

                          <p className="text-xs text-slate-500 mt-1">
                            {appointment.patientPhone ||
                              "Phone not provided"}
                          </p>

                        </div>

                      </div>

                      <AppointmentStatus
                        status={appointment.status}
                      />

                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3">

                      <div>
                        <p className="text-xs text-slate-400">
                          Time
                        </p>
                        <p className="text-sm font-semibold text-slate-700 mt-1">
                          {formatClinicTime(appointment.startAt)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Token
                        </p>
                        <p className="text-sm font-semibold text-primary mt-1">
                          {appointment.tokenNumber != null
                            ? `#${String(
                                appointment.tokenNumber
                              ).padStart(2, "0")}`
                            : "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Source
                        </p>
                        <p className="text-sm font-semibold text-slate-700 mt-1">
                          {appointment.source === "walk_in"
                            ? "Walk-in"
                            : "Online"}
                        </p>
                      </div>

                    </div>

                  </article>

                ))}

              </div>

              {/* Results count */}

              <div className="px-5 py-4 border-t border-slate-100 text-xs text-slate-500">
                Showing {filteredAppointments.length} of{" "}
                {appointments.length} appointments
              </div>

            </>

          )}

        </section>

      </div>

    </DashboardLayout>
  );
};

export default DoctorAppointments;
