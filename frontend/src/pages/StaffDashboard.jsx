
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  CalendarDays,
  Users,
  UserPlus,
  Stethoscope,
  CircleCheck,
  Clock3,
  RefreshCw,
  ArrowUpRight,
  ClipboardList,
  Activity,
  BarChart3,
  LoaderCircle,
  AlertCircle,
  CalendarX,
  LayoutDashboard,
  Globe,
  Footprints,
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

const StaffDashboard = () => {
  const { user } = useAuth();

  const [date, setDate] = useState(getClinicToday());
  const [doctorId, setDoctorId] = useState("all");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          "/staff/appointments",
          {
            params: {
              date,
              doctorId,
            },
            signal: controller.signal,
          }
        );

        setData(response.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
          "Unable to load staff dashboard."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => controller.abort();
  }, [date, doctorId, retry]);

  const stats = data?.stats || {};
  const appointments = data?.appointments || [];
  const doctors = data?.doctors || [];

  const total = stats.total || 0;

  const percentage = (value) => {
    return total > 0
      ? Math.round(((value || 0) / total) * 100)
      : 0;
  };

  const quickActions = [
    {
      title: "Manage Appointments",
      description: "View and manage patient bookings",
      icon: ClipboardList,
      path: "/staff/appointments",
      color: "bg-teal-50 text-teal-700",
    },
    {
      title: "Register Walk-in",
      description: "Register patients at reception",
      icon: UserPlus,
      path: "/staff/walk-ins",
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Queue Management",
      description: "Monitor patient tokens and queues",
      icon: Activity,
      path: "/staff/queue",
      color: "bg-purple-50 text-purple-600",
    },
    {
      title: "Daily Reports",
      description: "Review clinic performance",
      icon: BarChart3,
      path: "/staff/reports",
      color: "bg-orange-50 text-orange-600",
    },
  ];

  const statusOverview = [
    {
      label: "Booked",
      value: stats.booked || 0,
      color: "bg-blue-500",
    },
    {
      label: "Waiting",
      value: stats.waiting || 0,
      color: "bg-amber-500",
    },
    {
      label: "In Consultation",
      value: stats.inConsultation || 0,
      color: "bg-purple-500",
    },
    {
      label: "Completed",
      value: stats.completed || 0,
      color: "bg-emerald-500",
    },
    {
      label: "Cancelled",
      value: stats.cancelled || 0,
      color: "bg-red-400",
    },
    {
      label: "No Show",
      value: stats.noShow || 0,
      color: "bg-slate-400",
    },
  ];

  return (
    <DashboardLayout title="Staff Dashboard">

      <div className="space-y-7 min-w-0">

        {/* Welcome Banner */}

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white"
        >

          <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full bg-white/5 pointer-events-none" />

          <div className="absolute right-20 -bottom-28 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-6">

            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/10 rounded-full px-3 py-1.5 text-xs mb-4">

                <LayoutDashboard size={14} />

                Reception Management

              </div>

              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">

                Welcome, {user?.name || "Receptionist"}!

              </h1>

              <p className="mt-3 text-sm sm:text-base text-teal-50/80 max-w-xl">

                Manage appointments, coordinate patient
                arrivals and keep your clinic operations
                running smoothly.

              </p>

              <div className="flex flex-wrap gap-3 mt-6">

                <Link
                  to="/staff/walk-ins"
                  className="inline-flex items-center gap-2 bg-white text-primary px-4 py-3 rounded-xl text-sm font-bold hover:bg-teal-50 transition"
                >

                  <UserPlus size={18} />

                  Register Walk-in

                </Link>

                <Link
                  to="/staff/queue"
                  className="inline-flex items-center gap-2 border border-white/30 bg-white/10 px-4 py-3 rounded-xl text-sm font-semibold hover:bg-white/20 transition"
                >

                  <Activity size={18} />

                  Manage Queue

                </Link>

              </div>

            </div>

            <div className="hidden lg:flex shrink-0 w-36 h-36 rounded-[32px] bg-white/10 border border-white/20 items-center justify-center">

              <ClipboardList size={75} strokeWidth={1.2} />

            </div>

          </div>

        </motion.section>

        {/* Dashboard Filters */}

        <section className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

            <div>

              <h2 className="font-heading text-lg font-extrabold text-slate-900">

                Clinic Overview

              </h2>

              <p className="text-sm text-slate-500 mt-1">

                View clinic activity for the selected date.

              </p>

            </div>

            <div className="flex flex-col sm:flex-row gap-3">

              <input
                type="date"
                aria-label="Appointment date"
                value={date}
                onChange={(e) =>
                  setDate(e.target.value || getClinicToday())
                }
                className="min-w-0 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary"
              />

              <select
                aria-label="Filter by doctor"
                value={doctorId}
                onChange={(e) =>
                  setDoctorId(e.target.value)
                }
                className="min-w-0 max-w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary bg-white"
              >

                <option value="all">All Doctors</option>

                {doctors.map((doctor) => (

                  <option
                    key={doctor.id}
                    value={doctor.id}
                  >

                    {doctor.name}

                  </option>

                ))}

              </select>

              <button
                type="button"
                onClick={() => setRetry((prev) => prev + 1)}
                disabled={loading}
                className="flex items-center justify-center gap-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition"
              >

                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />

                Refresh

              </button>

            </div>

          </div>

        </section>

        {loading ? (

          <div className="bg-white rounded-2xl py-24 flex flex-col items-center gap-3">

            <LoaderCircle
              size={36}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-slate-500">

              Loading clinic overview...

            </p>

          </div>

        ) : error ? (

          <div className="bg-white rounded-2xl p-10 text-center">

            <AlertCircle
              size={38}
              className="mx-auto text-red-400 mb-3"
            />

            <h3 className="font-bold text-slate-800">

              Unable to load dashboard

            </h3>

            <p className="text-sm text-red-500 mt-2">

              {error}

            </p>

            <button
              onClick={() => setRetry((prev) => prev + 1)}
              className="mt-5 bg-primary text-white rounded-xl px-5 py-3 text-sm font-semibold"
            >

              Try Again

            </button>

          </div>

        ) : (

          <>

            {/* Statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

              <StatCard
                title="Total Appointments"
                value={stats.total || 0}
                subtitle="Selected date"
                icon={CalendarDays}
                color="teal"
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
                subtitle="Consultations completed"
                icon={CircleCheck}
                color="green"
              />

              <StatCard
                title="Active Doctors"
                value={stats.activeDoctors || 0}
                subtitle="Enabled doctor profiles"
                icon={Stethoscope}
                color="blue"
              />

            </div>

            {/* Analytics */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

              {/* Appointment Status */}

              <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-6">

                <div className="flex items-center gap-3 mb-6">

                  <div className="w-11 h-11 rounded-xl bg-teal-50 text-primary flex items-center justify-center">

                    <Activity size={22} />

                  </div>

                  <div>

                    <h2 className="font-heading font-extrabold text-slate-900">

                      Appointment Status

                    </h2>

                    <p className="text-xs text-slate-500 mt-1">

                      Distribution of patient appointments

                    </p>

                  </div>

                </div>

                <div className="space-y-5">

                  {statusOverview.map((item) => (

                    <div key={item.label}>

                      <div className="flex items-center justify-between gap-3 mb-2">

                        <span className="text-sm font-medium text-slate-600">

                          {item.label}

                        </span>

                        <span className="text-sm font-bold text-slate-800">

                          {item.value}

                        </span>

                      </div>

                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">

                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${percentage(item.value)}%`,
                          }}
                          transition={{ duration: 0.6 }}
                          className={`h-full rounded-full ${item.color}`}
                        />

                      </div>

                    </div>

                  ))}

                </div>

              </section>

              {/* Booking Sources */}

              <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-6">

                <div className="flex items-center gap-3 mb-6">

                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">

                    <BarChart3 size={22} />

                  </div>

                  <div>

                    <h2 className="font-heading font-extrabold text-slate-900">

                      Booking Sources

                    </h2>

                    <p className="text-xs text-slate-500 mt-1">

                      Online bookings and walk-in patients

                    </p>

                  </div>

                </div>

                {/* Donut Chart */}

                <div className="flex justify-center py-4">

                  <div
                    role="img"
                    aria-label={`${percentage(stats.onlineBookings)} percent online bookings, ${percentage(stats.walkIns)} percent walk-in bookings`}
                    className="relative w-44 h-44 rounded-full flex items-center justify-center"
                    style={{
                      background: total
                        ? `conic-gradient(
                            #0f766e 0% ${percentage(stats.onlineBookings)}%,
                            #60a5fa ${percentage(stats.onlineBookings)}% 100%
                          )`
                        : "#e2e8f0",
                    }}
                  >

                    <div className="w-32 h-32 bg-white rounded-full flex flex-col items-center justify-center">

                      <span className="font-heading text-3xl font-extrabold text-slate-900">

                        {total}

                      </span>

                      <span className="text-xs text-slate-500 mt-1">

                        Total Bookings

                      </span>

                    </div>

                  </div>

                </div>

                <div className="space-y-3 mt-5">

                  <div className="flex items-center justify-between gap-3 bg-teal-50 rounded-xl p-4">

                    <div className="flex items-center gap-3">

                      <Globe
                        size={20}
                        className="text-primary"
                      />

                      <span className="text-sm font-semibold text-teal-800">

                        Online Bookings

                      </span>

                    </div>

                    <span className="font-bold text-primary">

                      {stats.onlineBookings || 0}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-3 bg-blue-50 rounded-xl p-4">

                    <div className="flex items-center gap-3">

                      <Footprints
                        size={20}
                        className="text-blue-600"
                      />

                      <span className="text-sm font-semibold text-blue-800">

                        Walk-in Patients

                      </span>

                    </div>

                    <span className="font-bold text-blue-600">

                      {stats.walkIns || 0}

                    </span>

                  </div>

                </div>

              </section>

            </div>

            {/* Appointment List */}

            <section className="bg-white border border-slate-100 rounded-2xl shadow-sm min-w-0">

              <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">

                <div>

                  <h2 className="font-heading text-lg font-extrabold text-slate-900">

                    Patient Appointments

                  </h2>

                  <p className="text-sm text-slate-500 mt-1">

                    Scheduled visits for the selected date.

                  </p>

                </div>

                <Link
                  to="/staff/appointments"
                  className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >

                  View All

                  <ArrowUpRight size={17} />

                </Link>

              </div>

              {appointments.length === 0 ? (

                <div className="py-16 px-5 text-center">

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

                    Try selecting another date or doctor.

                  </p>

                </div>

              ) : (

                <div className="divide-y divide-slate-100">

                  {appointments.slice(0, 6).map((appointment) => (

                    <div
                      key={appointment.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                    >

                      <div className="flex items-center gap-3 min-w-0">

                        <div className="w-12 h-12 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center font-bold text-lg">

                          {appointment.patientName
                            ?.charAt(0)
                            .toUpperCase() || "P"}

                        </div>

                        <div className="min-w-0">

                          <h3 className="font-bold text-sm text-slate-800 break-words">

                            {appointment.patientName}

                          </h3>

                          <p className="text-xs text-slate-500 mt-1">

                            {appointment.doctor?.name}

                          </p>

                          <p className="text-xs text-slate-400 mt-1">

                            {appointment.source === "walk_in"
                              ? "Walk-in patient"
                              : "Online booking"}

                          </p>

                        </div>

                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:justify-end">

                        <div className="flex items-center gap-1.5 text-xs text-slate-500">

                          <Clock3 size={15} />

                          {formatClinicTime(
                            appointment.startAt
                          )}

                        </div>

                        {appointment.tokenNumber != null && (

                          <span className="bg-teal-50 text-primary rounded-lg px-2.5 py-1.5 text-xs font-bold">

                            Token #{String(
                              appointment.tokenNumber
                            ).padStart(2, "0")}

                          </span>

                        )}

                        <AppointmentStatus
                          status={appointment.status}
                        />

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </section>

            {/* Doctor Overview */}

            <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-6">

              <h2 className="font-heading text-lg font-extrabold text-slate-900">

                Clinic Doctors

              </h2>

              <p className="text-sm text-slate-500 mt-1">

                Registered doctors and profile status.

              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-5">

                {doctors.map((doctor) => (

                  <div
                    key={doctor.id}
                    className="border border-slate-100 rounded-xl p-4 flex items-center gap-3 hover:border-teal-200 transition"
                  >

                    <div className="w-11 h-11 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center">

                      <Stethoscope size={22} />

                    </div>

                    <div className="flex-1 min-w-0">

                      <h3 className="text-sm font-bold text-slate-800 break-words">

                        {doctor.name}

                      </h3>

                      <p className="text-xs text-slate-500 mt-1">

                        {doctor.specialty}

                      </p>

                      <div className="flex items-center gap-1.5 mt-2">

                        <span
                          className={`w-2 h-2 rounded-full ${
                            doctor.active
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />

                        <span className="text-xs text-slate-500">

                          {doctor.active
                            ? "Active Profile"
                            : "Inactive Profile"}

                        </span>

                      </div>

                    </div>

                  </div>

                ))}

              </div>

            </section>

          </>

        )}

        {/* Quick Actions */}

        <section>

          <h2 className="font-heading text-xl font-extrabold text-slate-900">

            Quick Actions

          </h2>

          <p className="text-sm text-slate-500 mt-1">

            Access your reception management tools.

          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">

            {quickActions.map((action) => {

              const Icon = action.icon;

              return (

                <Link
                  key={action.path}
                  to={action.path}
                  className="group bg-white border border-slate-100 rounded-2xl shadow-sm p-5 hover:border-teal-200 hover:shadow-md transition-all"
                >

                  <div className="flex items-center justify-between">

                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${action.color}`}>

                      <Icon size={24} />

                    </div>

                    <ArrowUpRight
                      size={18}
                      className="text-slate-300 group-hover:text-primary transition"
                    />

                  </div>

                  <h3 className="font-bold text-sm text-slate-800 mt-4">

                    {action.title}

                  </h3>

                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">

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

export default StaffDashboard;
