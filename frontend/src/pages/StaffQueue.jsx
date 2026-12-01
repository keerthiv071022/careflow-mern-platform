
import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  Users,
  Ticket,
  Stethoscope,
  CircleCheck,
  RefreshCw,
  Clock3,
  Play,
  Phone,
  LoaderCircle,
  AlertCircle,
  CalendarDays,
  ListOrdered,
  UserPlus,
  ClipboardList,
  Activity,
  X,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import AppointmentStatus from "../components/AppointmentStatus";

import api from "../services/api";

import {
  getClinicToday,
  formatClinicTime,
  formatClinicDate,
} from "../utils/clinicTime";

const StaffQueue = () => {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(getClinicToday());

  const [queue, setQueue] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [doctorError, setDoctorError] = useState("");
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [confirmComplete, setConfirmComplete] = useState(null);

  const [doctorRetry, setDoctorRetry] = useState(0);

  const requestRef = useRef(null);
  const processingRef = useRef(false);

  // Load doctors

  useEffect(() => {
    const controller = new AbortController();

    const fetchDoctors = async () => {
      try {
        setLoadingDoctors(true);
        setDoctorError("");

        const response = await api.get(
          "/staff/appointments",
          {
            params: { date: getClinicToday() },
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const list = response.data.doctors || [];

        setDoctors(list);

        setDoctorId((previous) =>
          list.some((doctor) => doctor.id === previous)
            ? previous
            : list.find((doctor) => doctor.active)?.id ||
              list[0]?.id ||
              ""
        );
      } catch (err) {
        if (controller.signal.aborted) return;

        setDoctorError(
          err.response?.data?.message ||
            "Unable to load doctors."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDoctors(false);
        }
      }
    };

    fetchDoctors();

    return () => controller.abort();
  }, [doctorRetry]);

  // Load selected doctor's queue

  const fetchQueue = useCallback(
    async (silent = false) => {
      if (!doctorId) return;

      requestRef.current?.abort();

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
          `/queues/${doctorId}`,
          {
            params: { date },
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        setQueue(response.data);
        setLastUpdated(new Date());
        setError("");
        setRefreshError("");
      } catch (err) {
        if (controller.signal.aborted) return;

        const message =
          err.response?.data?.message ||
          "Unable to load patient queue.";

        if (silent) {
          setRefreshError(message);
        } else {
          setError(message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [doctorId, date]
  );

  // Automatic polling

  useEffect(() => {
    if (!doctorId) return;

    setQueue(null);
    setLastUpdated(null);
    setRefreshError("");

    fetchQueue();

    const interval = setInterval(() => {
      if (
        !processingRef.current &&
        !requestRef.current
      ) {
        fetchQueue(true);
      } else if (
        !processingRef.current &&
        requestRef.current?.signal.aborted
      ) {
        fetchQueue(true);
      }
    }, 15000);

    return () => {
      clearInterval(interval);
      requestRef.current?.abort();
    };
  }, [doctorId, fetchQueue]);

  // Refresh without overlapping requests

  useEffect(() => {
    if (!loading && !refreshing) {
      requestRef.current = null;
    }
  }, [loading, refreshing]);

  const selectedDoctor = doctors.find(
    (doctor) => doctor.id === doctorId
  );

  const currentPatient = queue?.currentPatient;
  const waitingPatients = queue?.waitingPatients || [];
  const completedPatients = queue?.completedPatients || [];
  const stats = queue?.stats || {};

  const isToday = date === getClinicToday();

  const queueMatchesSelection =
    queue?.doctor?.id === doctorId &&
    queue?.date === date;

  const canStart =
    queueMatchesSelection &&
    isToday &&
    !loading &&
    !refreshing &&
    !processing &&
    !refreshError &&
    !currentPatient &&
    waitingPatients.length > 0;

  const formatToken = (token) =>
    token == null
      ? "—"
      : String(token).padStart(2, "0");

  // Start next patient

  const handleStartNext = async () => {
    if (!canStart || processingRef.current) return;

    processingRef.current = true;
    setProcessing(true);

    try {
      const response = await api.post(
        `/queues/${doctorId}/start-next`,
        { date }
      );

      toast.success(
        response.data.message ||
          "Consultation started successfully"
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to start consultation."
      );
    } finally {
      await fetchQueue(true);

      processingRef.current = false;
      setProcessing(false);
    }
  };

  // Complete consultation

  const handleComplete = async () => {
    if (
      !confirmComplete ||
      processingRef.current ||
      !queueMatchesSelection ||
      currentPatient?.id !== confirmComplete.id
    ) {
      return;
    }

    processingRef.current = true;
    setProcessing(true);

    try {
      const response = await api.patch(
        `/appointments/${confirmComplete.id}/complete`
      );

      toast.success(
        response.data.message ||
          "Consultation completed successfully"
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to complete consultation."
      );
    } finally {
      setConfirmComplete(null);

      await fetchQueue(true);

      processingRef.current = false;
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout title="Queue Management">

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
                Reception Control Center
              </div>

              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold">
                Live Queue Management
              </h1>

              <p className="text-sm sm:text-base text-teal-50/80 mt-3 max-w-xl">
                Monitor doctor queues, coordinate patient
                consultations and manage clinic waiting times
                from one central dashboard.
              </p>

              <div className="flex flex-wrap gap-3 mt-6">

                <Link
                  to="/staff/appointments"
                  className="inline-flex items-center gap-2 bg-white text-primary px-4 py-3 rounded-xl text-sm font-bold hover:bg-teal-50 transition"
                >
                  <ClipboardList size={17} />
                  Check In Patients
                </Link>

                <Link
                  to="/staff/walk-ins"
                  className="inline-flex items-center gap-2 border border-white/30 bg-white/10 text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-white/20 transition"
                >
                  <UserPlus size={17} />
                  Register Walk-in
                </Link>

              </div>

            </div>

            <div className="hidden sm:flex w-28 h-28 shrink-0 rounded-3xl bg-white/10 border border-white/20 items-center justify-center">
              <ListOrdered size={55} strokeWidth={1.4} />
            </div>

          </div>
        </motion.section>

        {/* Doctor and Date Selection */}

        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6">

          <h2 className="font-heading text-lg font-extrabold text-slate-900">
            Select Doctor Queue
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Each doctor has an independent daily token sequence.
          </p>

          {doctorError && (
            <div className="bg-red-50 text-red-600 rounded-xl p-4 mt-4 text-sm">
              {doctorError}

              <button
                type="button"
                onClick={() => setDoctorRetry((prev) => prev + 1)}
                className="block mt-2 font-bold underline"
              >
                Try Again
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-5">

            <div>
              <label
                htmlFor="queue-doctor"
                className="block text-xs font-semibold text-slate-500 mb-2"
              >
                Consulting Doctor
              </label>

              <select
                id="queue-doctor"
                value={doctorId}
                disabled={
                  loadingDoctors ||
                  processing ||
                  !!confirmComplete
                }
                onChange={(e) => {
                  setQueue(null);
                  setLoading(true);
                  setDoctorId(e.target.value);
                }}
                className="w-full min-w-0 border border-slate-200 rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-primary disabled:opacity-50"
              >
                <option value="">
                  {loadingDoctors
                    ? "Loading doctors..."
                    : "Select a doctor"}
                </option>

                {doctors.map((doctor) => (
                  <option
                    key={doctor.id}
                    value={doctor.id}
                  >
                    {doctor.name} - {doctor.specialty}
                    {!doctor.active ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="queue-date"
                className="block text-xs font-semibold text-slate-500 mb-2"
              >
                Queue Date
              </label>

              <input
                id="queue-date"
                type="date"
                value={date}
                max={getClinicToday()}
                disabled={processing || !!confirmComplete}
                onChange={(e) => {
                  const nextDate =
                    e.target.value || getClinicToday();

                  if (nextDate !== date) {
                    setQueue(null);
                    setLoading(true);
                    setDate(nextDate);
                  }
                }}
                className="w-full min-w-0 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-end gap-2">

              <button
                type="button"
                disabled={processing || !!confirmComplete}
                onClick={() => {
                  if (date !== getClinicToday()) {
                    setQueue(null);
                    setLoading(true);
                    setDate(getClinicToday());
                  }
                }}
                className="flex-1 bg-teal-50 text-primary rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-50"
              >
                Today
              </button>

              <button
                type="button"
                disabled={
                  !doctorId ||
                  loading ||
                  refreshing ||
                  processing
                }
                onClick={() => fetchQueue(true)}
                className="flex-1 flex items-center justify-center gap-2 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

            </div>

          </div>

          {selectedDoctor && (
            <div className="flex flex-wrap items-center gap-3 bg-slate-50 rounded-xl p-4 mt-5">

              <div className="w-11 h-11 rounded-xl bg-teal-100 flex items-center justify-center">
                <Stethoscope
                  size={22}
                  className="text-primary"
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-slate-800">
                  {selectedDoctor.name}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {selectedDoctor.specialty}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CalendarDays size={16} />
                {formatClinicDate(date)}
              </div>

            </div>
          )}

        </section>

        {/* Connection Warning */}

        {refreshError && (
          <div
            role="alert"
            className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-sm"
          >
            <AlertCircle size={19} className="shrink-0" />

            Queue refresh failed. Information may be outdated.
            Refresh before managing consultations.
          </div>
        )}

        {/* Loading and Error States */}

        {loadingDoctors || (doctorId && loading) ? (

          <div className="bg-white rounded-2xl py-24 flex flex-col items-center gap-4">

            <LoaderCircle
              size={36}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-slate-500">
              Loading clinic queue...
            </p>

          </div>

        ) : !doctorId ? (

          <div className="bg-white rounded-2xl p-12 text-center">

            <Stethoscope
              size={38}
              className="mx-auto text-slate-300 mb-4"
            />

            <p className="font-bold text-slate-700">
              Select a doctor to view the queue
            </p>

          </div>

        ) : error ? (

          <div className="bg-white rounded-2xl p-12 text-center">

            <AlertCircle
              size={38}
              className="mx-auto text-red-400 mb-4"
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

        ) : queueMatchesSelection ? (

          <>

            {/* Statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

              <StatCard
                title="Tokens Issued"
                value={stats.totalIssued || 0}
                subtitle="Selected doctor's queue"
                icon={Ticket}
                color="teal"
              />

              <StatCard
                title="Waiting Patients"
                value={stats.waiting || 0}
                subtitle="Awaiting consultation"
                icon={Users}
                color="orange"
              />

              <StatCard
                title="In Consultation"
                value={stats.inConsultation || 0}
                subtitle="Currently consulting"
                icon={Stethoscope}
                color="purple"
              />

              <StatCard
                title="Completed Visits"
                value={stats.completed || 0}
                subtitle="Finished consultations"
                icon={CircleCheck}
                color="green"
              />

            </div>

            {/* Current and Waiting Queue */}

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

              {/* Current Consultation */}

              <section className="xl:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 min-w-0">

                <h2 className="font-heading text-lg font-extrabold text-slate-900 mb-5">
                  Current Consultation
                </h2>

                <div className="relative overflow-hidden bg-gradient-to-br from-[#134E4A] to-[#0D9488] rounded-2xl p-7 text-center text-white">

                  <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/5" />

                  <div className="relative">

                    <Ticket
                      size={28}
                      className="mx-auto text-teal-200 mb-3"
                    />

                    <p className="text-xs tracking-widest font-semibold text-teal-100">
                      NOW SERVING
                    </p>

                    <motion.p
                      key={queue.currentServingToken}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="font-heading text-7xl sm:text-8xl font-extrabold my-4"
                    >
                      {formatToken(queue.currentServingToken)}
                    </motion.p>

                    <p className="text-sm text-teal-100">
                      {currentPatient
                        ? "Consultation in progress"
                        : "No active consultation"}
                    </p>

                  </div>

                </div>

                {currentPatient ? (

                  <div className="mt-5 space-y-4">

                    <div className="bg-slate-50 rounded-xl p-4 space-y-3">

                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <p className="font-bold text-slate-800">
                          {currentPatient.patientName}
                        </p>

                        <AppointmentStatus
                          status={currentPatient.status}
                        />

                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">

                        <Phone
                          size={17}
                          className="text-primary shrink-0"
                        />

                        {currentPatient.patientPhone ||
                          "Phone not provided"}

                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">

                        <Clock3
                          size={17}
                          className="text-primary shrink-0"
                        />

                        Started at{" "}
                        {currentPatient.consultationStartedAt
                          ? formatClinicTime(
                              currentPatient.consultationStartedAt
                            )
                          : "—"}

                      </div>

                    </div>

                    <button
                      type="button"
                      disabled={
                        processing ||
                        refreshing ||
                        !!refreshError
                      }
                      onClick={() =>
                        setConfirmComplete(currentPatient)
                      }
                      className="w-full flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3.5 text-sm font-bold hover:bg-primary-dark disabled:opacity-50 transition"
                    >
                      <CircleCheck size={19} />
                      Complete Consultation
                    </button>

                  </div>

                ) : (

                  <div className="mt-5">

                    <div className="bg-slate-50 rounded-xl p-5 text-center">

                      <Stethoscope
                        size={30}
                        className="mx-auto text-slate-400 mb-3"
                      />

                      <p className="font-bold text-sm text-slate-700">
                        Ready for the next patient
                      </p>

                      <p className="text-xs text-slate-500 mt-2">
                        {waitingPatients.length > 0
                          ? `Next token: ${formatToken(
                              waitingPatients[0].tokenNumber
                            )}`
                          : "No waiting patients"}
                      </p>

                    </div>

                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={handleStartNext}
                      className="w-full mt-4 flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3.5 text-sm font-bold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {processing ? (
                        <LoaderCircle
                          size={19}
                          className="animate-spin"
                        />
                      ) : (
                        <Play size={18} />
                      )}

                      {processing
                        ? "Processing..."
                        : "Start Next Patient"}

                    </button>

                    {!isToday && (
                      <p className="text-xs text-slate-500 text-center mt-3">
                        Consultations can only be started
                        for today's queue.
                      </p>
                    )}

                  </div>

                )}

              </section>

              {/* Waiting Patients */}

              <section className="xl:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm min-w-0">

                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">

                  <div>
                    <h2 className="font-heading text-lg font-extrabold text-slate-900">
                      Waiting Patients
                    </h2>

                    <p className="text-sm text-slate-500 mt-1">
                      Ordered by assigned token number
                    </p>
                  </div>

                  <span className="bg-amber-50 text-amber-700 rounded-full px-3 py-1.5 text-xs font-bold">
                    {waitingPatients.length} Waiting
                  </span>

                </div>

                {waitingPatients.length === 0 ? (

                  <div className="py-20 px-5 text-center">

                    <div className="w-16 h-16 rounded-2xl bg-teal-50 flex items-center justify-center mx-auto mb-4">

                      <CircleCheck
                        size={30}
                        className="text-primary"
                      />

                    </div>

                    <h3 className="font-bold text-slate-800">
                      No waiting patients
                    </h3>

                    <p className="text-sm text-slate-500 mt-2">
                      Checked-in patients will appear here.
                    </p>

                    <Link
                      to="/staff/appointments"
                      className="inline-block mt-5 text-primary text-sm font-bold hover:underline"
                    >
                      Go to Appointments
                    </Link>

                  </div>

                ) : (

                  <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto">

                    {waitingPatients.map((patient, index) => (

                      <div
                        key={patient.id}
                        className="p-4 sm:p-5 hover:bg-slate-50/60 transition"
                      >

                        <div className="flex flex-wrap items-center gap-3 sm:gap-4">

                          <div className="w-14 h-14 shrink-0 rounded-2xl bg-teal-50 text-primary flex flex-col items-center justify-center">

                            <span className="text-[10px] font-semibold">
                              TOKEN
                            </span>

                            <span className="font-heading text-xl font-extrabold">
                              {formatToken(patient.tokenNumber)}
                            </span>

                          </div>

                          <div className="flex-1 min-w-[130px]">

                            <p className="font-bold text-sm text-slate-800 break-words">
                              {patient.patientName}
                            </p>

                            <p className="text-xs text-slate-400 mt-1">
                              {patient.patientPhone ||
                                "Phone not provided"}
                            </p>

                            <div className="flex flex-wrap items-center gap-2 mt-2">

                              <span
                                className={`text-[10px] font-semibold rounded-md px-2 py-1 ${
                                  patient.source === "walk_in"
                                    ? "bg-purple-50 text-purple-700"
                                    : "bg-blue-50 text-blue-700"
                                }`}
                              >
                                {patient.source === "walk_in"
                                  ? "Walk-in"
                                  : "Online"}
                              </span>

                              <span className="text-xs text-slate-400">
                                Checked in{" "}
                                {patient.checkedInAt
                                  ? formatClinicTime(
                                      patient.checkedInAt
                                    )
                                  : "—"}
                              </span>

                            </div>

                          </div>

                          <span
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                              index === 0
                                ? "bg-teal-50 text-primary"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {index === 0
                              ? "Up Next"
                              : "Waiting"}
                          </span>

                        </div>

                      </div>

                    ))}

                  </div>

                )}

              </section>

            </div>

            {/* Completed Consultations */}

            <section className="bg-white rounded-2xl border border-slate-100 shadow-sm min-w-0">

              <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    Completed Consultations
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Finished patient visits for the selected doctor
                  </p>
                </div>

                <span className="bg-emerald-50 text-emerald-700 rounded-full px-3 py-1.5 text-xs font-bold">
                  {completedPatients.length} Completed
                </span>

              </div>

              {completedPatients.length === 0 ? (

                <div className="py-12 text-center text-sm text-slate-500">
                  No completed consultations yet.
                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[700px] text-left">

                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Token</th>
                        <th className="px-5 py-4">Patient</th>
                        <th className="px-5 py-4">Started At</th>
                        <th className="px-5 py-4">Completed At</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {completedPatients.map((patient) => (

                        <tr
                          key={patient.id}
                          className="hover:bg-slate-50"
                        >

                          <td className="px-5 py-4">
                            <span className="bg-emerald-50 text-emerald-700 rounded-lg px-3 py-1.5 text-xs font-bold">
                              #{formatToken(patient.tokenNumber)}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm font-bold text-slate-800">
                            {patient.patientName}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap">
                            {patient.consultationStartedAt
                              ? formatClinicTime(
                                  patient.consultationStartedAt
                                )
                              : "—"}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap">
                            {patient.completedAt
                              ? formatClinicTime(
                                  patient.completedAt
                                )
                              : "—"}
                          </td>

                          <td className="px-5 py-4">
                            <AppointmentStatus status="completed" />
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

            {/* Live Refresh Status */}

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 py-2">

              <span
                className={`w-2 h-2 rounded-full ${
                  refreshError
                    ? "bg-amber-500"
                    : "bg-emerald-500 animate-pulse"
                }`}
              />

              {refreshError
                ? "Queue connection interrupted"
                : "Automatic refresh every 15 seconds"}

              {lastUpdated && (
                <span>
                  · Last updated:{" "}
                  {formatClinicTime(lastUpdated)}
                </span>
              )}

            </div>

          </>

        ) : null}

      </div>

      {/* Complete Consultation Modal */}

      {confirmComplete && (

        <div
          className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() =>
            !processing && setConfirmComplete(null)
          }
        >

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-complete-title"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl max-h-[90dvh] overflow-y-auto"
          >

            <button
              type="button"
              aria-label="Close confirmation"
              disabled={processing}
              onClick={() => setConfirmComplete(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X size={20} />
            </button>

            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-5">

              <CircleCheck
                size={32}
                className="text-emerald-600"
              />

            </div>

            <h2
              id="staff-complete-title"
              className="font-heading text-2xl font-extrabold text-slate-900"
            >
              Complete Consultation?
            </h2>

            <p className="text-sm text-slate-500 leading-relaxed mt-3">
              Confirm with the consulting doctor that this
              patient's consultation has finished.
            </p>

            <div className="bg-slate-50 rounded-xl p-4 mt-5">

              <p className="text-xs text-slate-400">
                Patient Name
              </p>

              <p className="font-bold text-slate-800 mt-1">
                {confirmComplete.patientName}
              </p>

              <p className="text-sm text-slate-500 mt-2">
                {selectedDoctor?.name}
              </p>

              <p className="text-sm text-primary font-bold mt-2">
                Token #{formatToken(confirmComplete.tokenNumber)}
              </p>

            </div>

            {currentPatient?.id !== confirmComplete.id && (
              <p className="text-sm text-amber-700 mt-4">
                The active consultation has changed.
                Close this window and review the queue.
              </p>
            )}

            <div className="flex gap-3 mt-6">

              <button
                type="button"
                autoFocus
                disabled={processing}
                onClick={() => setConfirmComplete(null)}
                className="flex-1 border border-slate-200 rounded-xl py-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  processing ||
                  refreshing ||
                  !!refreshError ||
                  currentPatient?.id !== confirmComplete.id
                }
                onClick={handleComplete}
                className="flex-1 flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3 text-sm font-bold hover:bg-primary-dark disabled:opacity-50"
              >

                {processing ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <CircleCheck size={18} />
                )}

                {processing
                  ? "Processing..."
                  : "Complete"}

              </button>

            </div>

          </motion.div>

        </div>

      )}

    </DashboardLayout>
  );
};

export default StaffQueue;
