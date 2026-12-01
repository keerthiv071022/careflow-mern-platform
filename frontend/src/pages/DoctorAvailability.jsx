
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
  CalendarDays,
  CalendarX,
  Clock3,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
  Settings2,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

import {
  getClinicToday,
  formatClinicDate,
  formatClinicTime,
} from "../utils/clinicTime";

const days = [
  { name: "Monday", value: 1 },
  { name: "Tuesday", value: 2 },
  { name: "Wednesday", value: 3 },
  { name: "Thursday", value: 4 },
  { name: "Friday", value: 5 },
  { name: "Saturday", value: 6 },
  { name: "Sunday", value: 0 },
];

const DoctorAvailability = () => {
  const [weeklyAvailability, setWeeklyAvailability] =
    useState([]);

  const [blockedDates, setBlockedDates] = useState([]);
  const [consultationMinutes, setConsultationMinutes] =
    useState(30);

  const [selectedDate, setSelectedDate] = useState("");
  const [original, setOriginal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [conflicts, setConflicts] = useState([]);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchAvailability = async () => {
      try {
        setLoading(true);
        setError("");
        setConflicts([]);

        const response = await api.get(
          "/doctor/availability",
          { signal: controller.signal }
        );

        const availability = response.data.availability;

        setWeeklyAvailability(
          availability.weeklyAvailability || []
        );

        setBlockedDates(
          availability.blockedDates || []
        );

        setConsultationMinutes(
          availability.consultationMinutes
        );

        setOriginal(availability);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
          "Unable to load availability."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAvailability();

    return () => controller.abort();
  }, [retry]);

  const workingDays = new Set(
    weeklyAvailability.map((session) => session.day)
  ).size;

  const upcomingBlockedDates = blockedDates.filter(
    (date) => date >= getClinicToday()
  ).length;

  const hasChanges =
    original &&
    (
      JSON.stringify(weeklyAvailability) !==
        JSON.stringify(original.weeklyAvailability) ||
      JSON.stringify(blockedDates) !==
        JSON.stringify(original.blockedDates)
    );

  const toggleDay = (day) => {
    setConflicts([]);

    const enabled = weeklyAvailability.some(
      (session) => session.day === day
    );

    if (enabled) {
      setWeeklyAvailability((prev) =>
        prev.filter((session) => session.day !== day)
      );
    } else {
      setWeeklyAvailability((prev) => [
        ...prev,
        {
          day,
          start: "09:00",
          end: "12:00",
        },
      ]);
    }
  };

  const addSession = (day) => {
    setConflicts([]);

    setWeeklyAvailability((prev) => [
      ...prev,
      {
        day,
        start: "14:00",
        end: "17:00",
      },
    ]);
  };

  const updateSession = (index, field, value) => {
    setConflicts([]);

    setWeeklyAvailability((prev) =>
      prev.map((session, i) =>
        i === index
          ? { ...session, [field]: value }
          : session
      )
    );
  };

  const removeSession = (index) => {
    setConflicts([]);

    setWeeklyAvailability((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const blockDate = () => {
    if (!selectedDate) {
      toast.error("Please select a date");
      return;
    }

    if (selectedDate < getClinicToday()) {
      toast.error("Past dates cannot be blocked");
      return;
    }

    if (blockedDates.includes(selectedDate)) {
      toast.error("This date is already blocked");
      return;
    }

    setBlockedDates((prev) =>
      [...prev, selectedDate].sort()
    );

    setSelectedDate("");
    setConflicts([]);

    toast.success("Date added. Save to apply changes.");
  };

  const unblockDate = (date) => {
    setConflicts([]);

    setBlockedDates((prev) =>
      prev.filter((item) => item !== date)
    );
  };

  const resetChanges = () => {
    if (!original) return;

    setWeeklyAvailability(
      original.weeklyAvailability || []
    );

    setBlockedDates(original.blockedDates || []);
    setSelectedDate("");
    setConflicts([]);

    toast.success("Changes reset");
  };

  const validateSchedule = () => {
    const toMinutes = (time) => {
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };

    for (const session of weeklyAvailability) {
      if (
        !session.start ||
        !session.end ||
        session.start >= session.end
      ) {
        toast.error("Please enter valid session timings");
        return false;
      }

      const duration =
        toMinutes(session.end) -
        toMinutes(session.start);

      if (duration < consultationMinutes) {
        toast.error(
          `Each session must be at least ${consultationMinutes} minutes`
        );

        return false;
      }
    }

    for (const day of days) {
      const sessions = weeklyAvailability
        .filter((session) => session.day === day.value)
        .sort((a, b) => a.start.localeCompare(b.start));

      for (let i = 1; i < sessions.length; i++) {
        if (sessions[i].start < sessions[i - 1].end) {
          toast.error(
            `Overlapping sessions on ${day.name}`
          );

          return false;
        }
      }
    }

    return true;
  };

  const saveAvailability = async () => {
    if (!validateSchedule()) return;

    try {
      setSaving(true);
      setConflicts([]);

      const response = await api.patch(
        "/doctor/availability",
        {
          weeklyAvailability,
          blockedDates,
        }
      );

      const availability = response.data.availability;

      setWeeklyAvailability(
        availability.weeklyAvailability
      );

      setBlockedDates(availability.blockedDates);
      setOriginal(availability);

      toast.success("Availability updated successfully");
    } catch (err) {
      setConflicts(
        err.response?.data?.affectedAppointments || []
      );

      toast.error(
        err.response?.data?.message ||
        "Unable to update availability"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Availability">

      <div className="space-y-7 min-w-0">

        {/* Welcome banner */}

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white">

          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-5">

            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-xs mb-4">
                <Settings2 size={15} />
                Schedule Management
              </div>

              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold">
                Manage Availability
              </h2>

              <p className="text-sm sm:text-base text-teal-50/80 mt-3 max-w-xl">
                Customize your weekly consultation hours,
                manage holidays and control when patients
                can book appointments.
              </p>

            </div>

            <div className="hidden sm:flex w-28 h-28 shrink-0 rounded-3xl bg-white/10 border border-white/20 items-center justify-center">
              <CalendarDays size={56} strokeWidth={1.3} />
            </div>

          </div>

        </section>

        {loading ? (

          <div className="bg-white rounded-2xl py-24 flex flex-col items-center gap-3">

            <LoaderCircle
              size={34}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-slate-500">
              Loading your schedule...
            </p>

          </div>

        ) : error ? (

          <div className="bg-white rounded-2xl p-10 text-center">

            <AlertCircle
              size={36}
              className="mx-auto text-red-400 mb-3"
            />

            <p className="text-red-600 text-sm">
              {error}
            </p>

            <button
              onClick={() => setRetry((prev) => prev + 1)}
              className="mt-5 bg-primary text-white px-5 py-3 rounded-xl text-sm font-semibold"
            >
              Try Again
            </button>

          </div>

        ) : (

          <>

            {/* Summary cards */}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              {[
                {
                  label: "Working Days",
                  value: `${workingDays} / 7`,
                  icon: CalendarDays,
                  color: "bg-teal-50 text-primary",
                },
                {
                  label: "Consultation Duration",
                  value: `${consultationMinutes} min`,
                  icon: Clock3,
                  color: "bg-blue-50 text-blue-600",
                },
                {
                  label: "Upcoming Blocked Dates",
                  value: upcomingBlockedDates,
                  icon: CalendarX,
                  color: "bg-orange-50 text-orange-600",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm"
                  >

                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.color}`}>
                      <Icon size={23} />
                    </div>

                    <h3 className="font-heading text-2xl font-extrabold text-slate-900 mt-4">
                      {item.value}
                    </h3>

                    <p className="text-sm text-slate-500 mt-1">
                      {item.label}
                    </p>

                  </div>
                );
              })}

            </div>

            <fieldset
              disabled={saving}
              className="min-w-0 grid grid-cols-1 xl:grid-cols-3 gap-6 disabled:opacity-70"
            >

              {/* Weekly schedule */}

              <section className="xl:col-span-2 min-w-0 bg-white border border-slate-100 rounded-2xl shadow-sm">

                <div className="p-5 sm:p-6 border-b border-slate-100">

                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    Weekly Consultation Schedule
                  </h2>

                  <p className="text-sm text-slate-500 mt-2">
                    Enable working days and configure your
                    consultation sessions. All timings are in IST.
                  </p>

                </div>

                <div className="divide-y divide-slate-100">

                  {days.map((day) => {
                    const sessions = weeklyAvailability
                      .map((session, index) => ({
                        ...session,
                        index,
                      }))
                      .filter(
                        (session) => session.day === day.value
                      );

                    const enabled = sessions.length > 0;

                    return (

                      <div
                        key={day.value}
                        className="p-4 sm:p-6"
                      >

                        <div className="flex flex-wrap items-center justify-between gap-3">

                          <div className="flex items-center gap-3">

                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              aria-label={`${day.name} availability`}
                              onClick={() => toggleDay(day.value)}
                              className={`relative w-11 h-6 shrink-0 rounded-full transition-colors cursor-pointer ${
                                enabled
                                  ? "bg-primary"
                                  : "bg-slate-300"
                              }`}
                            >

                              <span
                                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                                  enabled
                                    ? "translate-x-5"
                                    : "translate-x-0"
                                }`}
                              />

                            </button>

                            <div>

                              <h3 className="text-sm font-bold text-slate-800">
                                {day.name}
                              </h3>

                              <p className="text-xs text-slate-400 mt-1">
                                {enabled
                                  ? `${sessions.length} session(s)`
                                  : "Unavailable"}
                              </p>

                            </div>

                          </div>

                          {enabled && (
                            <button
                              type="button"
                              onClick={() => addSession(day.value)}
                              className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:bg-teal-50 px-3 py-2 rounded-lg transition"
                            >
                              <Plus size={16} />
                              Add Session
                            </button>
                          )}

                        </div>

                        {enabled && (

                          <div className="space-y-3 mt-4">

                            {sessions.map((session, i) => (

                              <div
                                key={session.index}
                                className="bg-slate-50 border border-slate-100 rounded-xl p-3"
                              >

                                <div className="flex items-center justify-between mb-3">

                                  <p className="text-xs font-bold text-slate-500">
                                    Session {i + 1}
                                  </p>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeSession(session.index)
                                    }
                                    aria-label={`Remove ${day.name} session ${i + 1}`}
                                    className="p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition"
                                  >
                                    <Trash2 size={16} />
                                  </button>

                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                  <div className="min-w-0">

                                    <label className="block text-xs font-medium text-slate-500 mb-1.5">
                                      Start Time
                                    </label>

                                    <input
                                      type="time"
                                      aria-label={`${day.name} session ${i + 1} start time`}
                                      value={session.start}
                                      onChange={(e) =>
                                        updateSession(
                                          session.index,
                                          "start",
                                          e.target.value
                                        )
                                      }
                                      className="w-full min-w-0 bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary"
                                    />

                                  </div>

                                  <div className="min-w-0">

                                    <label className="block text-xs font-medium text-slate-500 mb-1.5">
                                      End Time
                                    </label>

                                    <input
                                      type="time"
                                      aria-label={`${day.name} session ${i + 1} end time`}
                                      value={session.end}
                                      onChange={(e) =>
                                        updateSession(
                                          session.index,
                                          "end",
                                          e.target.value
                                        )
                                      }
                                      className="w-full min-w-0 bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary"
                                    />

                                  </div>

                                </div>

                              </div>

                            ))}

                          </div>

                        )}

                      </div>

                    );
                  })}

                </div>

              </section>

              {/* Right column */}

              <div className="space-y-6 min-w-0">

                {/* Blocked dates */}

                <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">

                  <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-4">
                    <CalendarX size={24} />
                  </div>

                  <h2 className="font-heading text-lg font-extrabold text-slate-900">
                    Blocked Dates
                  </h2>

                  <p className="text-sm text-slate-500 mt-2">
                    Block holidays, personal leave or other
                    unavailable dates.
                  </p>

                  <div className="mt-5 space-y-3">

                    <input
                      type="date"
                      aria-label="Date to block"
                      min={getClinicToday()}
                      value={selectedDate}
                      onChange={(e) =>
                        setSelectedDate(e.target.value)
                      }
                      className="w-full min-w-0 border border-slate-200 rounded-xl px-3 py-3 text-sm text-slate-700 outline-none focus:border-primary"
                    />

                    <button
                      type="button"
                      onClick={blockDate}
                      className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white rounded-xl px-4 py-3 text-sm font-semibold transition"
                    >
                      <Plus size={18} />
                      Block Date
                    </button>

                  </div>

                  <div className="mt-6 space-y-3">

                    {blockedDates.length === 0 ? (

                      <div className="bg-slate-50 rounded-xl p-5 text-center">

                        <CalendarDays
                          size={26}
                          className="mx-auto text-slate-300 mb-2"
                        />

                        <p className="text-xs text-slate-500">
                          No blocked dates
                        </p>

                      </div>

                    ) : (

                      blockedDates.map((date) => (

                        <div
                          key={date}
                          className="flex items-center justify-between gap-2 bg-orange-50 border border-orange-100 rounded-xl p-3"
                        >

                          <CalendarX
                            size={18}
                            className="text-orange-600 shrink-0"
                          />

                          <p className="flex-1 min-w-0 text-xs font-semibold text-orange-800">
                            {formatClinicDate(
                              `${date}T00:00:00+05:30`
                            )}
                          </p>

                          <button
                            type="button"
                            onClick={() => unblockDate(date)}
                            aria-label={`Unblock ${date}`}
                            className="p-1.5 rounded-lg text-orange-600 hover:bg-orange-100"
                          >
                            <Trash2 size={16} />
                          </button>

                        </div>

                      ))

                    )}

                  </div>

                </section>

                {/* Consultation settings */}

                <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">

                  <div className="flex items-center gap-3 mb-4">

                    <div className="w-11 h-11 rounded-xl bg-teal-50 text-primary flex items-center justify-center">
                      <Clock3 size={22} />
                    </div>

                    <h2 className="font-heading font-extrabold text-slate-900">
                      Consultation Settings
                    </h2>

                  </div>

                  <div className="bg-slate-50 rounded-xl p-4">

                    <p className="text-xs text-slate-500">
                      Duration per patient
                    </p>

                    <p className="font-heading text-2xl font-extrabold text-primary mt-2">
                      {consultationMinutes} minutes
                    </p>

                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed mt-4">
                    Appointment slots are generated automatically
                    based on this consultation duration and your
                    weekly schedule.
                  </p>

                </section>

                {/* Safety information */}

                <section className="bg-teal-50 border border-teal-100 rounded-2xl p-5">

                  <ShieldCheck
                    size={26}
                    className="text-primary mb-3"
                  />

                  <h3 className="font-bold text-primary">
                    Booking Protection
                  </h3>

                  <p className="text-xs text-teal-800 leading-relaxed mt-2">
                    Schedule changes that conflict with existing
                    patient appointments will be rejected.
                    Existing bookings will not be automatically
                    cancelled.
                  </p>

                </section>

              </div>

            </fieldset>

            {/* Appointment conflict warning */}

            {conflicts.length > 0 && (

              <section className="bg-red-50 border border-red-200 rounded-2xl p-5">

                <div className="flex items-center gap-2 text-red-700">

                  <AlertCircle size={22} />

                  <h3 className="font-bold">
                    Existing Appointment Conflicts
                  </h3>

                </div>

                <p className="text-sm text-red-600 mt-3">
                  Your changes affect {conflicts.length} existing
                  appointment(s). Review these bookings or adjust
                  your proposed schedule before saving.
                </p>

                <div className="mt-4 space-y-2">

                  {conflicts.map((appointment) => (

                    <div
                      key={appointment._id}
                      className="bg-white rounded-xl p-3 flex flex-wrap justify-between gap-2 text-sm"
                    >

                      <span className="font-medium text-slate-700">
                        {formatClinicDate(appointment.startAt)}
                      </span>

                      <span className="text-slate-600">
                        {formatClinicTime(appointment.startAt)}
                      </span>

                      <span className="text-red-600 capitalize">
                        {appointment.status.replaceAll("_", " ")}
                      </span>

                    </div>

                  ))}

                </div>

              </section>

            )}

            {/* Save and reset */}

            <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">

              <div>

                <h3 className="font-bold text-slate-800">
                  {hasChanges
                    ? "You have unsaved changes"
                    : "Your schedule is up to date"}
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  Save your changes to update patient booking slots.
                </p>

              </div>

              <div className="flex flex-col sm:flex-row gap-3">

                <button
                  type="button"
                  onClick={resetChanges}
                  disabled={!hasChanges || saving}
                  className="flex items-center justify-center gap-2 border border-slate-200 rounded-xl px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
                >
                  <RefreshCw size={17} />
                  Reset
                </button>

                <button
                  type="button"
                  onClick={saveAvailability}
                  disabled={!hasChanges || saving}
                  className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-50 transition"
                >

                  {saving ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={18} />
                  )}

                  {saving
                    ? "Saving..."
                    : "Save Availability"}

                </button>

              </div>

            </section>

          </>

        )}

      </div>

    </DashboardLayout>
  );
};

export default DoctorAvailability;
