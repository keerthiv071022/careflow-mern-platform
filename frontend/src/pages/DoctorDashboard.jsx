
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  CalendarDays,
  Users,
  Stethoscope,
  CircleCheck,
  Clock3,
  RefreshCw,
  ArrowUpRight,
  ListOrdered,
  AlertCircle,
  LoaderCircle,
  UserRound,
  CalendarX,
  HeartPulse,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import AppointmentStatus from "../components/AppointmentStatus";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

import {
  getClinicToday,
  formatClinicTime,
} from "../utils/clinicTime";

const DoctorDashboard = () => {
  const { user } = useAuth();

  const [date, setDate] = useState(getClinicToday());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchAppointments = async () => {
      try {
        setLoading(true);
        setError("");
        setData(null);

        const response = await api.get(
          "/doctor/appointments",
          {
            params: { date },
            signal: controller.signal,
          }
        );

        setData(response.data);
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

  const doctor = data?.doctor;
  const stats = data?.stats;
  const appointments = data?.appointments || [];

  const getStat = (key) => {
    return loading || error
      ? "—"
      : stats?.[key] ?? 0;
  };

  return (
    <DashboardLayout title="Doctor Dashboard">

      <div className="space-y-7 min-w-0">

        {/* Welcome banner */}

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white"
        >
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />

          <div className="absolute right-20 -bottom-24 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">

            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-xs font-medium mb-4">
                <HeartPulse size={15} />
                Your clinical workspace
              </div>

              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold break-words">
                Welcome, {user?.name}
              </h2>

              <p className="mt-3 text-teal-50/80 max-w-xl text-sm sm:text-base">
                Manage your appointments, monitor patient
                queues and organize your consultation
                schedule from one place.
              </p>

              <div className="flex flex-wrap gap-3 mt-6">

                <a
                  href="#appointments"
                  className="inline-flex items-center gap-2 bg-white text-primary px-5 py-3 rounded-xl text-sm font-bold hover:bg-teal-50 transition"
                >
                  View Appointments
                  <ArrowUpRight size={17} />
                </a>

              </div>

            </div>

            <div className="hidden md:flex shrink-0 w-32 h-32 rounded-full bg-white/10 border border-white/20 items-center justify-center">

              <Stethoscope
                size={65}
                strokeWidth={1.3}
                className="text-white/80"
              />

            </div>

          </div>

        </motion.section>

        {/* Date filter */}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

          <div>
            <h2 className="font-heading text-xl font-extrabold text-slate-900">
              Clinical Overview
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Monitor your daily consultation activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">

            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5">

              <CalendarDays
                size={18}
                className="text-primary shrink-0"
              />

              <input
                type="date"
                aria-label="Appointment date"
                value={date}
                onChange={(e) =>
                  setDate(e.target.value || getClinicToday())
                }
                className="text-sm text-slate-700 outline-none bg-transparent"
              />

            </div>

            <button
              onClick={() => setRetry((prev) => prev + 1)}
              disabled={loading}
              className="p-3 bg-white border border-slate-200 rounded-xl text-primary hover:bg-teal-50 transition disabled:opacity-50 cursor-pointer"
              aria-label="Refresh appointments"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>

          </div>

        </div>

        {/* Statistics */}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            title="Total Appointments"
            value={getStat("total")}
            subtitle="All scheduled visits"
            icon={CalendarDays}
            color="teal"
          />

          <StatCard
            title="Waiting Patients"
            value={getStat("waiting")}
            subtitle="Checked-in patients"
            icon={Users}
            color="orange"
          />

          <StatCard
            title="In Consultation"
            value={getStat("inConsultation")}
            subtitle="Currently consulting"
            icon={Stethoscope}
            color="purple"
          />

          <StatCard
            title="Completed Visits"
            value={getStat("completed")}
            subtitle="Finished consultations"
            icon={CircleCheck}
            color="green"
          />

        </div>

        {/* Appointments and profile */}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Appointment list */}

          <section
            id="appointments"
            className="xl:col-span-2 min-w-0 bg-white border border-slate-100 rounded-2xl shadow-sm scroll-mt-28"
          >

            <div className="p-5 sm:p-6 border-b border-slate-100">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    Patient Appointments
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Appointments for the selected date
                  </p>
                </div>

                <span className="bg-teal-50 text-primary text-xs font-bold px-3 py-1.5 rounded-full">
                  {loading || error
                    ? "—"
                    : appointments.length} Records
                </span>

              </div>

            </div>

            {loading ? (

              <div className="py-20 flex flex-col items-center justify-center gap-3">

                <LoaderCircle
                  size={30}
                  className="animate-spin text-primary"
                />

                <p className="text-sm text-slate-500">
                  Loading appointments...
                </p>

              </div>

            ) : error ? (

              <div className="p-8 text-center">

                <AlertCircle
                  size={36}
                  className="mx-auto text-red-400 mb-3"
                />

                <p className="text-sm text-red-600">
                  {error}
                </p>

                <button
                  onClick={() => setRetry((prev) => prev + 1)}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-medium"
                >
                  Try Again
                </button>

              </div>

            ) : appointments.length === 0 ? (

              <div className="py-16 px-5 text-center">

                <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 flex items-center justify-center mb-4">

                  <CalendarX
                    size={30}
                    className="text-primary"
                  />

                </div>

                <h3 className="font-bold text-slate-800">
                  No appointments scheduled
                </h3>

                <p className="text-sm text-slate-500 mt-2">
                  There are no patient appointments
                  for this date.
                </p>

              </div>

            ) : (

              <div className="divide-y divide-slate-100">

                {appointments.map((appointment) => (

                  <div
                    key={appointment.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                  >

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

                        <p className="text-xs text-primary capitalize mt-1">
                          {appointment.source === "walk_in"
                            ? "Walk-in patient"
                            : "Online booking"}
                        </p>

                      </div>

                    </div>

                    <div className="flex flex-wrap items-center gap-3">

                      <div className="text-sm text-slate-600">

                        <div className="flex items-center gap-1.5">
                          <Clock3 size={15} />

                          {formatClinicTime(
                            appointment.startAt
                          )}
                        </div>

                        <p className="text-xs text-slate-400 mt-1">
                          Token:{" "}
                          {appointment.tokenNumber != null
                            ? `#${String(
                                appointment.tokenNumber
                              ).padStart(2, "0")}`
                            : "Not assigned"}
                        </p>

                      </div>

                      <AppointmentStatus
                        status={appointment.status}
                      />

                    </div>

                  </div>

                ))}

              </div>

            )}

          </section>

          {/* Right sidebar */}

          <div className="space-y-6 min-w-0">

            {/* Doctor profile */}

            <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6">

              <h2 className="font-heading font-extrabold text-slate-900 mb-5">
                Doctor Profile
              </h2>

              <div className="text-center">

                <div className="w-24 h-24 mx-auto rounded-2xl bg-teal-50 overflow-hidden flex items-center justify-center">

                  {doctor?.image ? (

                    <img
                      src={doctor.image}
                      alt={doctor.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          "/images/hero-doctor.jpg";
                      }}
                    />

                  ) : (

                    <Stethoscope
                      size={36}
                      className="text-primary"
                    />

                  )}

                </div>

                <h3 className="font-bold text-slate-900 mt-4">
                  {user?.name}
                </h3>

                <p className="text-sm text-primary mt-1">
                  {doctor?.specialty || "Doctor"}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {doctor?.qualification}
                </p>

              </div>

              <div className="mt-5 pt-5 border-t border-slate-100">

                <div className="flex items-center justify-between gap-2">

                  <span className="text-sm text-slate-500">
                    Consultation
                  </span>

                  <span className="text-sm font-bold text-slate-800">
                    {doctor?.consultationMinutes
                      ? `${doctor.consultationMinutes} min`
                      : "—"}
                  </span>

                </div>

              </div>

            </section>

            {/* Daily summary */}

            <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6">

              <h2 className="font-heading font-extrabold text-slate-900 mb-5">
                Appointment Summary
              </h2>

              <div className="space-y-4">

                {[
                  {
                    label: "Booked",
                    key: "booked",
                    color: "bg-blue-500",
                  },
                  {
                    label: "Waiting",
                    key: "waiting",
                    color: "bg-amber-500",
                  },
                  {
                    label: "In Consultation",
                    key: "inConsultation",
                    color: "bg-purple-500",
                  },
                  {
                    label: "Completed",
                    key: "completed",
                    color: "bg-green-500",
                  },
                  {
                    label: "Cancelled",
                    key: "cancelled",
                    color: "bg-red-500",
                  },
                  {
                    label: "No Show",
                    key: "noShow",
                    color: "bg-slate-400",
                  },
                ].map((item) => (

                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2"
                  >

                    <div className="flex items-center gap-2">

                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.color}`}
                      />

                      <span className="text-sm text-slate-600">
                        {item.label}
                      </span>

                    </div>

                    <span className="font-bold text-sm text-slate-900">
                      {getStat(item.key)}
                    </span>

                  </div>

                ))}

              </div>

            </section>

          </div>

        </div>

        {/* Quick actions */}

        <section>

          <h2 className="font-heading text-xl font-extrabold text-slate-900 mb-4">
            Quick Actions
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {[
              {
                title: "Manage Appointments",
                description: "Review patient appointments",
                icon: CalendarDays,
                path: "/doctor/appointments",
              },
              {
                title: "Patient Queue",
                description: "Manage consultation flow",
                icon: ListOrdered,
                path: "/doctor/queue",
              },
              {
                title: "Manage Availability",
                description: "Update consultation schedules",
                icon: Clock3,
                path: "/doctor/availability",
              },
            ].map((action) => {

              const Icon = action.icon;

              return (

                <Link
                  key={action.path}
                  to={action.path}
                  className="group bg-white border border-slate-100 rounded-2xl p-5 hover:border-teal-200 hover:shadow-md transition-all"
                >

                  <div className="flex items-center justify-between">

                    <div className="w-12 h-12 rounded-xl bg-teal-50 text-primary flex items-center justify-center">
                      <Icon size={23} />
                    </div>

                    <ArrowUpRight
                      size={19}
                      className="text-slate-400 group-hover:text-primary transition"
                    />

                  </div>

                  <h3 className="font-bold text-slate-800 mt-4">
                    {action.title}
                  </h3>

                  <p className="text-sm text-slate-500 mt-1">
                    {action.description}
                  </p>

                </Link>

              );

            })}

          </div>

        </section>

      </div>

    </DashboardLayout>
  );
};

export default DoctorDashboard;
