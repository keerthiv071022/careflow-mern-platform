
import { useEffect, useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  Ticket,
  Users,
  Clock3,
  Activity,
  CalendarDays,
  CircleCheck,
  Stethoscope,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
  ClipboardCheck,
  ShieldCheck,
  CalendarCheck,
  CalendarX,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import AppointmentStatus from "../components/AppointmentStatus";

import api from "../services/api";

import {
  getClinicToday,
  formatClinicDate,
  formatClinicTime,
} from "../utils/clinicTime";

const formatToken = (token) =>
  token == null
    ? "—"
    : String(token).padStart(2, "0");

const MyQueue = () => {
  const [appointments, setAppointments] = useState([]);
  const [selectedId, setSelectedId] = useState("");

  const [queue, setQueue] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);

  const requestRef = useRef(null);
  const selectionRef = useRef("");

  // Fetch appointments and personal queue information

  const fetchQueue = useCallback(async (silent = false) => {
    // Prevent overlapping requests

    if (requestRef.current) return;

    const controller = new AbortController();
    requestRef.current = controller;

    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError("");
      }

      const response = await api.get(
        "/appointments/mine",
        {
          signal: controller.signal,
        }
      );

      if (controller.signal.aborted) return;

      const today = getClinicToday();

      const todaysAppointments = (
        response.data.appointments || []
      )
        .filter(
          (appointment) =>
            appointment.dateKey === today &&
            [
              "booked",
              "checked_in",
              "in_consultation",
              "completed",
            ].includes(appointment.status)
        )
        .sort(
          (a, b) =>
            new Date(a.startAt) - new Date(b.startAt)
        );

      const preferredAppointment =
        todaysAppointments.find(
          (appointment) =>
            appointment.status === "in_consultation"
        ) ||
        todaysAppointments.find(
          (appointment) =>
            appointment.status === "checked_in"
        ) ||
        todaysAppointments.find(
          (appointment) =>
            appointment.status === "booked"
        ) ||
        todaysAppointments[0];

      const selectedAppointment =
        todaysAppointments.find(
          (appointment) =>
            appointment.id === selectionRef.current
        ) || preferredAppointment;

      let queueData = null;

      if (selectedAppointment?.doctor?.id) {
        const queueResponse = await api.get(
          `/queues/${selectedAppointment.doctor.id}`,
          {
            params: {
              date: selectedAppointment.dateKey,
            },
            signal: controller.signal,
          }
        );

        queueData = queueResponse.data;
      }

      if (controller.signal.aborted) return;

      const nextSelectedId =
        selectedAppointment?.id || "";

      selectionRef.current = nextSelectedId;

      setAppointments(todaysAppointments);
      setSelectedId(nextSelectedId);
      setQueue(queueData);

      setLastUpdated(new Date());
      setError("");
      setRefreshError("");

    } catch (err) {
      if (controller.signal.aborted) return;

      const message =
        err.response?.data?.message ||
        "Unable to load your queue information.";

      if (silent) {
        setRefreshError(message);
      } else {
        setError(message);
      }

    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
      }

      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Initial load and automatic polling

  useEffect(() => {
    fetchQueue();

    const interval = setInterval(() => {
      fetchQueue(true);
    }, 15000);

    return () => {
      clearInterval(interval);
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [fetchQueue]);

  // Select another appointment

  const handleSelectAppointment = (id) => {
    if (id === selectedId) return;

    requestRef.current?.abort();
    requestRef.current = null;

    selectionRef.current = id;

    setSelectedId(id);
    setQueue(null);
    setRefreshing(false);
    setLoading(true);
    setRefreshError("");

    fetchQueue();
  };

  const appointment = appointments.find(
    (item) => item.id === selectedId
  );

  const personalQueue = queue?.myAppointments?.find(
    (item) => item.id === selectedId
  );

  const status =
    personalQueue?.status ||
    appointment?.status ||
    "booked";

  const myToken =
    personalQueue?.tokenNumber ??
    appointment?.tokenNumber ??
    null;

  const currentServingToken =
    queue?.currentServingToken ?? null;

  const patientsAhead =
    status === "checked_in"
      ? personalQueue?.patientsAhead ?? null
      : status === "in_consultation" ||
          status === "completed"
        ? 0
        : null;

  const consultationMinutes =
    queue?.doctor?.consultationMinutes ||
    appointment?.doctor?.consultationMinutes ||
    null;

  const estimatedWait =
    status === "checked_in" &&
    patientsAhead != null &&
    consultationMinutes != null
      ? patientsAhead * consultationMinutes
      : null;

  const progressSteps = [
    {
      title: "Appointment Booked",
      description: "Your appointment has been confirmed.",
      icon: CalendarCheck,
    },
    {
      title: "Checked In",
      description: "Reception has assigned your queue token.",
      icon: ClipboardCheck,
    },
    {
      title: "Waiting for Consultation",
      description: "Your token is in the waiting queue.",
      icon: Clock3,
    },
    {
      title: "In Consultation",
      description: "The doctor is attending to you.",
      icon: Stethoscope,
    },
    {
      title: "Visit Completed",
      description: "Your consultation has finished.",
      icon: CircleCheck,
    },
  ];

  const activeStep = {
    booked: 0,
    checked_in: 2,
    in_consultation: 3,
    completed: 4,
  }[status] ?? 0;

  const statusMessages = {
    booked: {
      title: "Awaiting Check-in",
      description:
        "Please visit the reception desk when you arrive at the clinic. Your token will be assigned after check-in.",
      color: "bg-blue-50 border-blue-100 text-blue-800",
      icon: CalendarDays,
    },
    checked_in: {
      title:
        patientsAhead === 0
          ? "You Are Up Next!"
          : "You Are in the Waiting Queue",
      description:
        patientsAhead === 0
          ? "Please stay near the consultation room and wait for your token to be called."
          : "Your queue position will update automatically as consultations progress.",
      color: "bg-amber-50 border-amber-100 text-amber-800",
      icon: Clock3,
    },
    in_consultation: {
      title: "It's Your Turn!",
      description:
        "Your token has been called. Please proceed according to the clinic staff's instructions.",
      color: "bg-teal-50 border-teal-100 text-teal-800",
      icon: Stethoscope,
    },
    completed: {
      title: "Consultation Completed",
      description:
        "Your visit has been completed. Thank you for choosing CareFlow.",
      color:
        "bg-emerald-50 border-emerald-100 text-emerald-800",
      icon: CircleCheck,
    },
  };

  const currentMessage =
    statusMessages[status] || statusMessages.booked;

  const MessageIcon = currentMessage.icon;

  return (
    <DashboardLayout title="My Queue">

      <div className="space-y-6 min-w-0">

        {/* Premium Header */}

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white"
        >

          <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-5">

            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-xs mb-4">
                <Activity size={15} />
                Smart Queue Tracking
              </div>

              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold">
                My Live Queue
              </h1>

              <p className="text-sm sm:text-base text-teal-50/80 mt-3 max-w-xl">
                Track your token, monitor your waiting
                position and stay informed throughout
                your clinic visit.
              </p>

              <div className="flex items-center gap-2 mt-5 text-xs text-teal-100">
                <CalendarDays size={16} />
                {formatClinicDate(getClinicToday())}
              </div>

            </div>

            <div className="hidden sm:flex w-28 h-28 shrink-0 rounded-3xl bg-white/10 border border-white/20 items-center justify-center">
              <Ticket size={56} strokeWidth={1.3} />
            </div>

          </div>

        </motion.section>

        {/* Refresh Warning */}

        {refreshError && (
          <div
            role="alert"
            className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800"
          >
            <AlertCircle size={19} className="shrink-0" />

            Queue refresh failed. The information shown
            may be outdated. Please refresh or confirm
            your token with reception.
          </div>
        )}

        {/* Loading State */}

        {loading ? (

          <div className="bg-white rounded-2xl py-24 flex flex-col items-center gap-4">

            <LoaderCircle
              size={36}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-slate-500">
              Loading your queue information...
            </p>

          </div>

        ) : error ? (

          <div className="bg-white rounded-2xl p-12 text-center">

            <AlertCircle
              size={38}
              className="text-red-400 mx-auto mb-4"
            />

            <p className="text-sm text-red-600">
              {error}
            </p>

            <button
              type="button"
              onClick={() => fetchQueue()}
              className="mt-5 bg-primary text-white rounded-xl px-5 py-3 text-sm font-bold"
            >
              Try Again
            </button>

          </div>

        ) : !appointment ? (

          /* Empty Queue */

          <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 sm:p-14 text-center">

            <div className="w-24 h-24 rounded-3xl bg-teal-50 flex items-center justify-center mx-auto mb-6">

              <CalendarX
                size={44}
                className="text-primary"
              />

            </div>

            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-slate-900">
              No Appointments Today
            </h2>

            <p className="text-sm text-slate-500 max-w-md mx-auto mt-3 leading-relaxed">
              You do not have any eligible appointments
              for today. Book a consultation or view
              your existing appointment history.
            </p>

            <div className="flex flex-wrap justify-center gap-3 mt-7">

              <Link
                to="/doctors"
                className="inline-flex items-center gap-2 bg-primary text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-primary-dark"
              >
                Find a Doctor
                <ArrowRight size={17} />
              </Link>

              <Link
                to="/patient/appointments"
                className="border border-slate-200 text-slate-600 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-slate-50"
              >
                My Appointments
              </Link>

            </div>

          </section>

        ) : (

          <>

            {/* Appointment Selection */}

            {appointments.length > 1 && (

              <section className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">

                <label
                  htmlFor="queue-appointment"
                  className="block text-sm font-bold text-slate-800 mb-3"
                >
                  Select Your Appointment
                </label>

                <select
                  id="queue-appointment"
                  value={selectedId}
                  onChange={(e) =>
                    handleSelectAppointment(e.target.value)
                  }
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-primary"
                >

                  {appointments.map((item) => (

                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.doctor?.name} —{" "}
                      {formatClinicTime(item.startAt)}
                    </option>

                  ))}

                </select>

              </section>

            )}

            {/* Doctor Information */}

            <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-6">

              <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="flex items-center gap-4 min-w-0">

                  {appointment.doctor?.image ? (

                    <img
                      src={appointment.doctor.image}
                      alt={appointment.doctor.name}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0"
                    />

                  ) : (

                    <div className="w-16 h-16 rounded-2xl bg-teal-50 flex items-center justify-center shrink-0">

                      <Stethoscope
                        size={30}
                        className="text-primary"
                      />

                    </div>

                  )}

                  <div className="min-w-0">

                    <h2 className="font-heading text-lg sm:text-xl font-extrabold text-slate-900 break-words">
                      {appointment.doctor?.name}
                    </h2>

                    <p className="text-sm text-primary font-semibold mt-1">
                      {appointment.doctor?.specialty}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-2">

                      <Clock3 size={14} />

                      Appointment at{" "}
                      {formatClinicTime(appointment.startAt)}

                    </div>

                  </div>

                </div>

                <AppointmentStatus status={status} />

              </div>

            </section>

            {/* Status Notification */}

            <motion.div
              key={`${selectedId}-${status}-${patientsAhead}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className={`flex items-start gap-4 rounded-2xl border p-5 ${currentMessage.color}`}
            >

              <MessageIcon
                size={26}
                className="shrink-0"
              />

              <div>

                <h3 className="font-heading font-extrabold text-base">
                  {currentMessage.title}
                </h3>

                <p className="text-sm mt-1 leading-relaxed opacity-80">
                  {currentMessage.description}
                </p>

              </div>

            </motion.div>

            {/* Token Cards */}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              {/* My Token */}

              <motion.section
                whileHover={{ y: -3 }}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] to-[#0D9488] p-7 sm:p-9 text-white text-center shadow-lg shadow-teal-900/10"
              >

                <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full" />

                <div className="absolute -left-10 -bottom-10 w-32 h-32 bg-white/5 rounded-full" />

                <div className="relative">

                  <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">

                    <Ticket size={28} />

                  </div>

                  <p className="text-xs tracking-widest font-semibold text-teal-100">
                    YOUR QUEUE TOKEN
                  </p>

                  <motion.p
                    key={myToken}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="font-heading text-7xl sm:text-8xl font-extrabold my-4"
                  >
                    {formatToken(myToken)}
                  </motion.p>

                  <p className="text-sm text-teal-100">
                    {myToken == null
                      ? "Assigned after check-in"
                      : "Keep this token ready"}
                  </p>

                </div>

              </motion.section>

              {/* Now Serving */}

              <motion.section
                whileHover={{ y: -3 }}
                className="bg-white border border-slate-100 rounded-3xl p-7 sm:p-9 text-center shadow-sm"
              >

                <div className="w-14 h-14 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-4">

                  <Activity
                    size={28}
                    className="text-primary"
                  />

                </div>

                <p className="text-xs tracking-widest font-semibold text-slate-500">
                  NOW SERVING
                </p>

                <motion.p
                  key={currentServingToken}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="font-heading text-7xl sm:text-8xl font-extrabold text-primary my-4"
                >
                  {formatToken(currentServingToken)}
                </motion.p>

                <p className="text-sm text-slate-500">
                  {currentServingToken == null
                    ? "No active consultation"
                    : status === "in_consultation"
                      ? "Your consultation is in progress"
                      : "Current consultation token"}
                </p>

              </motion.section>

            </div>

            {/* Queue Statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">

                <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mb-4">

                  <Users
                    size={23}
                    className="text-amber-600"
                  />

                </div>

                <p className="text-sm font-semibold text-slate-500">
                  Patients Ahead
                </p>

                <p className="font-heading text-3xl font-extrabold text-slate-900 mt-2">
                  {patientsAhead ?? "—"}
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  Includes any active consultation
                </p>

              </section>

              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">

                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4">

                  <Clock3
                    size={23}
                    className="text-blue-600"
                  />

                </div>

                <p className="text-sm font-semibold text-slate-500">
                  Estimated Waiting Time
                </p>

                <p className="font-heading text-3xl font-extrabold text-slate-900 mt-2">

                  {estimatedWait == null
                    ? "—"
                    : estimatedWait === 0
                      ? "Up next"
                      : `~${estimatedWait} min`}

                </p>

                <p className="text-xs text-slate-400 mt-2">
                  Approximate, not a guaranteed time
                </p>

              </section>

              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">

                <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mb-4">

                  <Stethoscope
                    size={23}
                    className="text-purple-600"
                  />

                </div>

                <p className="text-sm font-semibold text-slate-500">
                  Consultation Duration
                </p>

                <p className="font-heading text-3xl font-extrabold text-slate-900 mt-2">

                  {consultationMinutes
                    ? `${consultationMinutes} min`
                    : "—"}

                </p>

                <p className="text-xs text-slate-400 mt-2">
                  Scheduled duration per consultation
                </p>

              </section>

            </div>

            {/* Visit Progress and Information */}

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

              {/* Visit Timeline */}

              <section className="xl:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6">

                <h2 className="font-heading text-lg font-extrabold text-slate-900">
                  Your Visit Progress
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Follow each stage of your clinic visit.
                </p>

                <div className="mt-7">

                  {progressSteps.map((step, index) => {

                    const Icon = step.icon;

                    const isCompleted =
                      index < activeStep ||
                      status === "completed";

                    const isCurrent =
                      index === activeStep &&
                      status !== "completed";

                    return (

                      <div
                        key={step.title}
                        className="relative flex items-start gap-4 pb-7 last:pb-0"
                      >

                        {index !== progressSteps.length - 1 && (

                          <div
                            className={`absolute left-[21px] top-11 bottom-0 w-0.5 ${
                              index < activeStep
                                ? "bg-emerald-200"
                                : "bg-slate-100"
                            }`}
                          />

                        )}

                        <div
                          className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                            isCompleted
                              ? "bg-emerald-100 text-emerald-600"
                              : isCurrent
                                ? "bg-primary text-white ring-4 ring-teal-50"
                                : "bg-slate-100 text-slate-400"
                          }`}
                        >

                          {isCompleted ? (
                            <CircleCheck size={21} />
                          ) : (
                            <Icon size={20} />
                          )}

                        </div>

                        <div className="flex-1 min-w-0 pt-1">

                          <div className="flex flex-wrap items-center gap-2">

                            <h3
                              className={`text-sm font-bold ${
                                isCurrent
                                  ? "text-primary"
                                  : isCompleted
                                    ? "text-slate-800"
                                    : "text-slate-400"
                              }`}
                            >
                              {step.title}
                            </h3>

                            {isCurrent && (

                              <span className="text-[10px] font-bold bg-teal-50 text-primary px-2 py-1 rounded-full">
                                CURRENT STAGE
                              </span>

                            )}

                          </div>

                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {step.description}
                          </p>

                        </div>

                      </div>

                    );

                  })}

                </div>

              </section>

              {/* Helpful Information */}

              <div className="xl:col-span-2 space-y-5">

                <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6">

                  <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center mb-4">

                    <ShieldCheck
                      size={25}
                      className="text-primary"
                    />

                  </div>

                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    While You Wait
                  </h2>

                  <div className="space-y-4 mt-5">

                    {[
                      "Keep your queue token ready.",
                      "Stay near the designated waiting area.",
                      "Follow the reception staff's instructions.",
                      "Check this page for queue updates.",
                    ].map((tip) => (

                      <div
                        key={tip}
                        className="flex items-start gap-3"
                      >

                        <CircleCheck
                          size={17}
                          className="text-primary shrink-0 mt-0.5"
                        />

                        <p className="text-sm text-slate-600 leading-relaxed">
                          {tip}
                        </p>

                      </div>

                    ))}

                  </div>

                </section>

                <section className="bg-teal-50 border border-teal-100 rounded-2xl p-5">

                  <h3 className="font-heading font-extrabold text-primary">
                    Your Privacy Matters
                  </h3>

                  <p className="text-xs text-teal-800/80 leading-relaxed mt-2">
                    This page displays your own appointment
                    information and anonymous queue numbers.
                    Other patients' personal details are not
                    displayed.
                  </p>

                </section>

                <Link
                  to="/patient/appointments"
                  className="flex items-center justify-between gap-3 bg-white border border-slate-100 rounded-2xl shadow-sm p-5 hover:border-teal-200 transition"
                >

                  <div>

                    <p className="text-sm font-bold text-slate-800">
                      My Appointments
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      View your appointment history
                    </p>

                  </div>

                  <ArrowRight
                    size={20}
                    className="text-primary"
                  />

                </Link>

              </div>

            </div>

          </>

        )}

        {/* Refresh Controls */}

        {!loading && (

          <section className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div className="flex items-center gap-3">

                <span
                  className={`w-3 h-3 rounded-full ${
                    refreshError || error
                      ? "bg-amber-500"
                      : "bg-emerald-500 animate-pulse"
                  }`}
                />

                <div>

                  <p className="text-sm font-bold text-slate-700">

                    {refreshError || error
                      ? "Connection Interrupted"
                      : "Automatic Queue Updates"}

                  </p>

                  <p className="text-xs text-slate-400 mt-1">

                    Refreshes every 15 seconds

                    {lastUpdated &&
                      ` · Last updated ${formatClinicTime(
                        lastUpdated
                      )}`}

                  </p>

                </div>

              </div>

              <button
                type="button"
                disabled={refreshing || loading}
                onClick={() => fetchQueue(true)}
                className="flex items-center gap-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >

                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />

                {refreshing
                  ? "Refreshing..."
                  : "Refresh Now"}

              </button>

            </div>

          </section>

        )}

      </div>

    </DashboardLayout>
  );
};

export default MyQueue;
