import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  CalendarDays,
  CalendarCheck,
  Ticket,
  Stethoscope,
  ArrowRight,
  Clock3,
  UserRound,
  Plus,
  HeartPulse,
  RefreshCw,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import AppointmentStatus from "../components/AppointmentStatus";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

import {
  formatClinicDate,
  formatClinicTime,
  getClinicToday,
} from "../utils/clinicTime";

const PatientDashboard = () => {
  const { user } = useAuth();

  const [appointments, setAppointments] =
    useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  // Fetch real appointment data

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
          "Unable to load dashboard information."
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

  // Upcoming appointments

  const upcomingAppointments = appointments
    .filter(
      (appointment) =>
        appointment.status === "booked" &&
        new Date(appointment.startAt).getTime() >
          Date.now()
    )
    .sort(
      (a, b) =>
        new Date(a.startAt) -
        new Date(b.startAt)
    );

  // Completed appointments

  const completedAppointments = appointments.filter(
    (appointment) =>
      appointment.status === "completed"
  );

  // Next scheduled appointment

  const nextAppointment =
    upcomingAppointments[0] || null;

  // Today's active queue appointment

  const activeQueueAppointment = appointments.find(
    (appointment) =>
      appointment.dateKey === getClinicToday() &&
      ["checked_in", "in_consultation"].includes(
        appointment.status
      ) &&
      appointment.tokenNumber != null
  );

  const queueToken =
    activeQueueAppointment?.tokenNumber != null
      ? String(
          activeQueueAppointment.tokenNumber
        ).padStart(2, "0")
      : "—";

  const displayValue = (value) =>
    loading || error ? "—" : value;

  const firstName =
    user?.name?.split(" ")[0] || "Patient";

  const stats = [
    {
      title: "Upcoming Appointments",
      value: displayValue(
        upcomingAppointments.length
      ),
      subtitle: "Scheduled consultations",
      icon: CalendarDays,
      color: "teal",
    },
    {
      title: "Completed Visits",
      value: displayValue(
        completedAppointments.length
      ),
      subtitle: "Successful consultations",
      icon: CalendarCheck,
      color: "green",
    },
    {
      title: "Current Queue Token",
      value: displayValue(queueToken),
      subtitle: activeQueueAppointment
        ? "Your active queue token"
        : "Assigned at clinic check-in",
      icon: Ticket,
      color: "orange",
    },
    {
      title: "Total Appointments",
      value: displayValue(appointments.length),
      subtitle: "All appointment records",
      icon: HeartPulse,
      color: "blue",
    },
  ];

  const quickActions = [
    {
      title: "Find a Doctor",
      description: "Explore our specialists",
      icon: Stethoscope,
      path: "/doctors",
      color: "bg-teal-50 text-teal-700",
    },
    {
      title: "My Appointments",
      description: "Manage your consultations",
      icon: CalendarDays,
      path: "/patient/appointments",
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Track My Queue",
      description: "View your queue status",
      icon: Ticket,
      path: "/patient/queue",
      color: "bg-orange-50 text-orange-600",
    },
    {
      title: "My Profile",
      description: "View account information",
      icon: UserRound,
      path: "/patient/profile",
      color: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <DashboardLayout title="Patient Dashboard">

      {/* Welcome banner */}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064e3b] via-[#0f766e] to-[#14b8a6] p-7 lg:p-10 text-white"
      >

        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full border-[35px] border-white/10" />

        <div className="absolute -right-10 -bottom-32 w-80 h-80 rounded-full bg-white/5" />

        <div className="relative z-10 max-w-2xl">

          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-2 text-xs font-semibold">

            <HeartPulse size={16} />

            YOUR HEALTH, OUR PRIORITY

          </div>

          <h1 className="mt-5 font-heading text-3xl lg:text-4xl font-extrabold">

            Welcome back, {firstName}!

          </h1>

          <p className="mt-3 text-teal-100 text-sm lg:text-base leading-relaxed">

            Manage your appointments, connect with
            specialists and experience a smarter
            healthcare journey.

          </p>

          <Link
            to="/doctors"
            className="mt-6 inline-flex items-center gap-2 bg-white text-primary rounded-xl px-5 py-3.5 font-bold text-sm hover:bg-teal-50 transition"
          >

            <Plus size={19} />

            Book Appointment

            <ArrowRight size={17} />

          </Link>

        </div>

      </motion.section>

      {/* Overview heading */}

      <div className="mt-9 mb-5 flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="font-heading text-xl font-extrabold text-slate-900">
            Your health overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            A quick look at your appointment activity.
          </p>

        </div>

        <button
          disabled={loading}
          onClick={() =>
            setRetry((previous) => previous + 1)
          }
          className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-primary cursor-pointer disabled:opacity-50"
        >

          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          Refresh

        </button>

      </div>

      {/* Error message */}

      {error && (

        <div className="mb-5 flex items-center gap-3 bg-red-50 border border-red-100 text-red-600 rounded-xl p-4 text-sm">

          <AlertCircle size={20} />

          {error}

        </div>

      )}

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        {stats.map((stat) => (

          <StatCard
            key={stat.title}
            {...stat}
          />

        ))}

      </div>

      {/* Appointment and queue sections */}

      <div className="mt-8 grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Next appointment */}

        <section className="xl:col-span-2 bg-white border border-slate-100 shadow-sm rounded-3xl p-6">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="font-heading text-xl font-extrabold text-slate-900">
                Upcoming Appointment
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your next scheduled consultation
              </p>

            </div>

            <Link
              to="/patient/appointments"
              className="inline-flex items-center gap-1 text-primary font-semibold text-sm"
            >

              View all

              <ArrowRight size={17} />

            </Link>

          </div>

          {loading ? (

            <div className="py-16 text-center">

              <LoaderCircle
                size={32}
                className="animate-spin mx-auto text-primary"
              />

              <p className="mt-3 text-sm text-slate-500">
                Loading appointments...
              </p>

            </div>

          ) : error ? (

            <div className="py-14 text-center text-sm text-slate-500">
              Appointment information is unavailable.
              Please refresh.
            </div>

          ) : nextAppointment ? (

            <div className="mt-6 bg-slate-50 rounded-2xl p-5">

              <div className="flex flex-wrap items-center gap-4">

                <div className="w-20 h-20 rounded-2xl bg-teal-100 overflow-hidden shrink-0">

                  {nextAppointment.doctor?.image ? (

                    <img
                      src={nextAppointment.doctor.image}
                      alt={nextAppointment.doctor.name}
                      className="w-full h-full object-cover object-top"
                    />

                  ) : (

                    <div className="w-full h-full flex items-center justify-center text-primary">

                      <Stethoscope size={32} />

                    </div>

                  )}

                </div>

                <div className="flex-1">

                  <h3 className="font-heading text-lg font-extrabold text-slate-900">

                    {nextAppointment.doctor?.name ||
                      "Doctor"}

                  </h3>

                  <p className="mt-1 text-sm text-primary font-semibold">

                    {nextAppointment.doctor?.specialty}

                  </p>

                  <p className="mt-1 text-xs text-slate-500">

                    {nextAppointment.doctor?.qualification}

                  </p>

                </div>

                <AppointmentStatus
                  status={nextAppointment.status}
                />

              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div className="bg-white rounded-xl p-4 flex items-start gap-3">

                  <CalendarDays
                    size={21}
                    className="text-primary shrink-0"
                  />

                  <div>

                    <p className="text-xs text-slate-500">
                      Appointment date
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-800">

                      {formatClinicDate(
                        nextAppointment.startAt
                      )}

                    </p>

                  </div>

                </div>

                <div className="bg-white rounded-xl p-4 flex items-start gap-3">

                  <Clock3
                    size={21}
                    className="text-primary shrink-0"
                  />

                  <div>

                    <p className="text-xs text-slate-500">
                      Consultation time
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-800">

                      {formatClinicTime(
                        nextAppointment.startAt
                      )}

                      {" – "}

                      {formatClinicTime(
                        nextAppointment.endAt
                      )}

                    </p>

                  </div>

                </div>

              </div>

              <Link
                to="/patient/appointments"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
              >

                Manage appointment

                <ArrowRight size={16} />

              </Link>

            </div>

          ) : (

            <div className="py-12 text-center">

              <div className="w-20 h-20 mx-auto rounded-full bg-teal-50 text-primary flex items-center justify-center">

                <CalendarDays size={36} />

              </div>

              <h3 className="mt-4 font-heading font-bold text-slate-800">
                No upcoming appointments
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Schedule your next consultation today.
              </p>

              <Link
                to="/doctors"
                className="mt-5 inline-flex items-center gap-2 bg-primary text-white rounded-xl px-5 py-3 text-sm font-semibold"
              >

                <Plus size={17} />

                Book Appointment

              </Link>

            </div>

          )}

        </section>

        {/* Queue card */}

        <section className="bg-white border border-slate-100 shadow-sm rounded-3xl p-6">

          <div className="flex items-center gap-3">

            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">

              <Ticket size={24} />

            </div>

            <div>

              <h2 className="font-heading font-extrabold text-slate-900">
                My Queue
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Consultation status
              </p>

            </div>

          </div>

          <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#115e59] text-white text-center p-7">

            <p className="text-xs uppercase tracking-widest text-teal-200">
              Your Token
            </p>

            <p className="mt-3 font-heading text-5xl font-extrabold">

              {displayValue(queueToken)}

            </p>

            <p className="mt-3 text-sm text-teal-100">

              {loading
                ? "Loading..."
                : error
                ? "Status unavailable"
                : activeQueueAppointment
                ? activeQueueAppointment.doctor?.name
                : "Awaiting clinic check-in"}

            </p>

          </div>

          <p className="mt-5 text-sm text-slate-500 leading-relaxed">

            Your queue token will be assigned by
            reception when you arrive at the clinic.

          </p>

          <Link
            to="/patient/queue"
            className="mt-5 flex items-center justify-center gap-2 w-full border border-teal-200 text-primary rounded-xl py-3 text-sm font-semibold hover:bg-teal-50 transition"
          >

            View Queue Status

            <ArrowRight size={17} />

          </Link>

        </section>

      </div>

      {/* Quick actions */}

      <section className="mt-8">

        <h2 className="font-heading text-xl font-extrabold text-slate-900">
          Quick Actions
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Everything you need, in one place.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

          {quickActions.map((action) => {

            const Icon = action.icon;

            return (

              <Link
                key={action.title}
                to={action.path}
                className="group bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:border-teal-200 hover:shadow-md transition"
              >

                <div className="flex items-center justify-between">

                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${action.color}`}
                  >

                    <Icon size={24} />

                  </div>

                  <ArrowRight
                    size={18}
                    className="text-slate-300 group-hover:text-primary transition"
                  />

                </div>

                <h3 className="mt-4 font-bold text-slate-900">

                  {action.title}

                </h3>

                <p className="mt-1 text-xs text-slate-500">

                  {action.description}

                </p>

              </Link>

            );

          })}

        </div>

      </section>

      {/* Demo notice */}

      <div className="mt-8 bg-teal-50 border border-teal-100 rounded-2xl p-5 flex items-start gap-3">

        <HeartPulse
          size={22}
          className="text-primary shrink-0"
        />

        <div>

          <p className="font-bold text-sm text-primary">
            CareFlow Academic Project
          </p>

          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            This platform is an academic demonstration
            using fictional clinic and doctor information.
            It is not intended for real medical services.
          </p>

        </div>

      </div>

    </DashboardLayout>
  );
};

export default PatientDashboard;