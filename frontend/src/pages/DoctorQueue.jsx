
import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  Users,
  Stethoscope,
  CircleCheck,
  Ticket,
  RefreshCw,
  Clock3,
  Play,
  Phone,
  LoaderCircle,
  AlertCircle,
  ListOrdered,
  CalendarDays,
  Activity,
  UserRound,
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

const DoctorQueue = () => {
  const [doctorId, setDoctorId] = useState(null);
  const [queue, setQueue] = useState(null);
  const [date, setDate] = useState(getClinicToday());

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [confirmComplete, setConfirmComplete] = useState(null);

  const processingRef = useRef(false);
  const requestRef = useRef(null);

  // Get the logged-in doctor's profile

  useEffect(() => {
    const controller = new AbortController();

    const fetchDoctor = async () => {
      try {
        const response = await api.get(
          "/doctor/appointments",
          {
            params: { date: getClinicToday() },
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setDoctorId(response.data.doctor.id);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load doctor profile."
        );

        setLoading(false);
      }
    };

    fetchDoctor();

    return () => controller.abort();
  }, []);

  // Fetch live queue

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

  // Automatic queue refresh every 15 seconds

  useEffect(() => {
    if (!doctorId) return;

    setQueue(null);
    fetchQueue();

    const interval = setInterval(() => {
      if (!processingRef.current) {
        fetchQueue(true);
      }
    }, 15000);

    return () => {
      clearInterval(interval);
      requestRef.current?.abort();
    };
  }, [doctorId, fetchQueue]);

  const currentPatient = queue?.currentPatient;
  const waitingPatients = queue?.waitingPatients || [];
  const completedPatients = queue?.completedPatients || [];
  const stats = queue?.stats || {};

  const isToday = date === getClinicToday();

  const canStart =
    isToday &&
    !loading &&
    !processing &&
    !refreshError &&
    !currentPatient &&
    waitingPatients.length > 0;

  // Start next consultation

  const handleStartNext = async () => {
    if (!canStart || processingRef.current) return;

    processingRef.current = true;
    setProcessing(true);

    try {
      await api.post(
        `/queues/${doctorId}/start-next`,
        { date }
      );

      toast.success("Consultation started successfully");

      await fetchQueue(true);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to start consultation."
      );

      await fetchQueue(true);
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // Complete consultation

  const handleComplete = async () => {
    if (
      !confirmComplete ||
      processingRef.current
    ) {
      return;
    }

    processingRef.current = true;
    setProcessing(true);

    try {
      await api.patch(
        `/appointments/${confirmComplete.id}/complete`
      );

      toast.success("Consultation completed successfully");

      setConfirmComplete(null);

      await fetchQueue(true);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to complete consultation."
      );

      setConfirmComplete(null);
      await fetchQueue(true);
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  const formatToken = (token) =>
    token == null
      ? "—"
      : String(token).padStart(2, "0");

  return (
    <DashboardLayout title="Patient Queue">
      <div className="space-y-6 min-w-0">

        {/* Header Banner */}

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white"
        >
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-5">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-xs mb-4">
                <Activity size={15} />
                Consultation Management
              </div>

              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold">
                Live Patient Queue
              </h1>

              <p className="text-sm sm:text-base text-teal-50/80 mt-3 max-w-xl">
                Manage patient consultations, monitor waiting
                tokens and provide an organized clinic experience.
              </p>

              {queue?.doctor && (
                <p className="mt-4 text-sm font-semibold text-teal-100">
                  {queue.doctor.name} · {queue.doctor.specialty}
                </p>
              )}
            </div>

            <div className="hidden sm:flex w-28 h-28 shrink-0 rounded-3xl bg-white/10 border border-white/20 items-center justify-center">
              <ListOrdered size={55} strokeWidth={1.4} />
            </div>
          </div>
        </motion.section>

        {/* Date and Refresh Controls */}

        <section className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 shrink-0 rounded-xl bg-teal-50 flex items-center justify-center">
                <CalendarDays
                  size={21}
                  className="text-primary"
                />
              </div>

              <div className="min-w-0">
                <p className="text-xs text-slate-400">
                  Queue Date
                </p>

                <p className="text-sm font-bold text-slate-800">
                  {formatClinicDate(date)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">

              <input
                type="date"
                aria-label="Queue date"
                value={date}
                max={getClinicToday()}
                disabled={processing || !!confirmComplete}
                onChange={(e) =>
                  setDate(e.target.value || getClinicToday())
                }
                className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-primary"
              />

              <button
                type="button"
                disabled={processing || !!confirmComplete}
                onClick={() => setDate(getClinicToday())}
                className="px-4 py-2.5 rounded-xl bg-teal-50 text-primary text-sm font-semibold"
              >
                Today
              </button>

              <button
                type="button"
                disabled={loading || refreshing || processing}
                onClick={() => fetchQueue(true)}
                className="flex items-center gap-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>
        </section>

        {/* Refresh Warning */}

        {refreshError && (
          <div
            role="alert"
            className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800"
          >
            <AlertCircle size={19} className="shrink-0" />
            Queue refresh failed. Displayed information may
            be outdated. Please refresh before continuing.
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl py-24 flex flex-col items-center gap-4">
            <LoaderCircle
              size={36}
              className="animate-spin text-primary"
            />
            <p className="text-sm text-slate-500">
              Loading patient queue...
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
              onClick={() =>
                doctorId
                  ? fetchQueue()
                  : window.location.reload()
              }
              className="mt-5 bg-primary text-white px-5 py-3 rounded-xl text-sm font-semibold"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

              <StatCard
                title="Tokens Issued"
                value={stats.totalIssued || 0}
                subtitle="Total checked-in patients"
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
                title="Completed"
                value={stats.completed || 0}
                subtitle="Finished consultations"
                icon={CircleCheck}
                color="green"
              />
            </div>

            {/* Queue Management */}

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

              {/* Current Consultation */}

              <section className="xl:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6 min-w-0">

                <div className="flex items-center justify-between gap-3 mb-5">
                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    Current Consultation
                  </h2>

                  {currentPatient && (
                    <span className="bg-purple-50 text-purple-700 text-xs font-semibold rounded-full px-3 py-1.5">
                      In Progress
                    </span>
                  )}
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#134E4A] to-[#0D9488] p-7 text-white text-center">

                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/5 rounded-full" />

                  <div className="relative">
                    <Ticket
                      size={28}
                      className="mx-auto text-teal-200 mb-3"
                    />

                    <p className="text-xs font-semibold tracking-widest text-teal-100">
                      NOW SERVING
                    </p>

                    <motion.p
                      key={queue?.currentServingToken}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="font-heading text-7xl sm:text-8xl font-extrabold my-4"
                    >
                      {formatToken(queue?.currentServingToken)}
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

                    <div className="bg-slate-50 rounded-xl p-4 space-y-4">

                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 shrink-0 rounded-xl bg-teal-100 flex items-center justify-center">
                          <UserRound
                            size={22}
                            className="text-primary"
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">
                            Patient Name
                          </p>
                          <p className="font-bold text-slate-800 break-words">
                            {currentPatient.patientName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Phone
                          size={17}
                          className="text-primary shrink-0"
                        />

                        {currentPatient.patientPhone ||
                          "Phone not provided"}
                      </div>

                      <div className="flex items-center gap-3 text-sm text-slate-600">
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
                      disabled={processing || !!refreshError}
                      onClick={() =>
                        setConfirmComplete(currentPatient)
                      }
                      className="w-full flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3.5 font-bold text-sm hover:bg-primary-dark transition disabled:opacity-50"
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

                      <p className="text-sm font-semibold text-slate-700">
                        Ready for the next patient
                      </p>

                      <p className="text-xs text-slate-500 mt-2">
                        {waitingPatients.length > 0
                          ? `Next token: ${formatToken(
                              waitingPatients[0].tokenNumber
                            )}`
                          : "No patients are currently waiting."}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={handleStartNext}
                      className="w-full mt-4 flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3.5 font-bold text-sm hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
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
                        New consultations can only be started
                        for today's queue.
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* Waiting Queue */}

              <section className="xl:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm min-w-0">

                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-lg font-extrabold text-slate-900">
                      Waiting Queue
                    </h2>

                    <p className="text-sm text-slate-500 mt-1">
                      Patients arranged by token number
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
                      Queue is clear
                    </h3>

                    <p className="text-sm text-slate-500 mt-2">
                      No patients are waiting for consultation.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto">

                    {waitingPatients.map((patient, index) => (
                      <motion.div
                        key={patient.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="p-4 sm:p-5 hover:bg-slate-50/60 transition"
                      >
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4">

                          <div className="w-14 h-14 shrink-0 rounded-2xl bg-teal-50 text-primary flex flex-col items-center justify-center">

                            <span className="text-[10px] font-semibold">
                              TOKEN
                            </span>

                            <span className="text-xl font-heading font-extrabold">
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
                                className={`text-[10px] font-semibold px-2 py-1 rounded-md ${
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

                          <div className="shrink-0">
                            {index === 0 ? (
                              <span className="bg-teal-50 text-primary px-3 py-1.5 rounded-lg text-xs font-bold">
                                Up Next
                              </span>
                            ) : (
                              <span className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-semibold">
                                Waiting
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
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
                    Patients who have finished their consultation
                  </p>
                </div>

                <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-bold">
                  {completedPatients.length} Completed
                </span>
              </div>

              {completedPatients.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No completed consultations yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">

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
                            <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg text-xs font-bold">
                              #{formatToken(patient.tokenNumber)}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm font-semibold text-slate-800">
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
                              ? formatClinicTime(patient.completedAt)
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

            {/* Live Refresh Indicator */}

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
                  · Last updated: {formatClinicTime(lastUpdated)}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Complete Consultation Confirmation */}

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
            aria-labelledby="complete-title"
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
              className="absolute right-4 top-4 text-slate-400 p-2 hover:bg-slate-100 rounded-full"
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
              id="complete-title"
              className="font-heading text-2xl font-extrabold text-slate-900"
            >
              Complete Consultation?
            </h2>

            <p className="text-sm text-slate-500 mt-3 leading-relaxed">
              Confirm that this patient's consultation has
              finished. The next waiting patient can then
              be called.
            </p>

            <div className="bg-slate-50 rounded-xl p-4 mt-5">
              <p className="text-xs text-slate-400">
                Patient
              </p>

              <p className="font-bold text-slate-800 mt-1">
                {confirmComplete.patientName}
              </p>

              <p className="text-sm text-primary font-semibold mt-2">
                Token #{formatToken(confirmComplete.tokenNumber)}
              </p>
            </div>

            <div className="flex gap-3 mt-6">

              <button
                type="button"
                autoFocus
                disabled={processing}
                onClick={() => setConfirmComplete(null)}
                className="flex-1 border border-slate-200 text-slate-600 rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={processing}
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

                {processing ? "Processing..." : "Complete"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default DoctorQueue;
