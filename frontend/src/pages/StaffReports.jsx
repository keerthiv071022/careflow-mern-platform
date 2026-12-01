
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  BarChart3,
  CalendarDays,
  CalendarX,
  CheckCircle2,
  Clock3,
  Users,
  Activity,
  Download,
  RefreshCw,
  AlertCircle,
  Loader2,
  Stethoscope,
  TrendingUp,
  Monitor,
  UserRoundPlus,
  FileBarChart,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";

import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";

import api from "../services/api";

import {
  getClinicToday,
  formatClinicDate,
} from "../utils/clinicTime";

const formatMinutes = (value) =>
  value == null ? "N/A" : `${value} min`;

const getPercentage = (value, total) =>
  total > 0
    ? Math.round((value / total) * 100)
    : 0;

// Protect CSV cells against spreadsheet formulas

const escapeCSV = (value) => {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@]/.test(text) ||
      /^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

const StaffReports = () => {
  const [date, setDate] = useState(
    getClinicToday()
  );

  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  // Fetch daily report

  useEffect(() => {
    const controller = new AbortController();

    const fetchReport = async () => {
      setLoading(true);
      setError("");
      setReport(null);

      try {
        const response = await api.get(
          "/staff/reports/daily",
          {
            params: { date },
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setReport(response.data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
            "Unable to load daily reports. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchReport();

    return () => controller.abort();
  }, [date, retry]);

  const currentReport =
    report?.date === date ? report : null;

  const stats = currentReport?.stats || {};

  const statusData =
    currentReport?.statusDistribution || [];

  const doctorReports =
    currentReport?.doctorReports || [];

  const onlinePercentage = getPercentage(
    stats.onlineBookings || 0,
    stats.total || 0
  );

  const walkInPercentage = getPercentage(
    stats.walkIns || 0,
    stats.total || 0
  );

  const doctorChartData = doctorReports.map(
    (doctor) => ({
      name: doctor.name.replace(/^Dr\.\s*/, ""),
      total: doctor.total,
      completed: doctor.completed,
    })
  );

  // Export daily report as CSV

  const exportReport = () => {
    if (!currentReport) return;

    const rows = [
      ["CareFlow Daily Operational Report"],
      ["Report Date", currentReport.date],
      ["Timezone", "Asia/Kolkata"],
      ["Generated At", currentReport.generatedAt],
      [],
      ["Clinic Summary", "Value"],
      ["Total Appointments", stats.total],
      ["Booked", stats.booked],
      ["Checked In", stats.waiting],
      ["In Consultation", stats.inConsultation],
      ["Completed", stats.completed],
      ["Cancelled", stats.cancelled],
      ["No Show", stats.noShow],
      ["Online Bookings", stats.onlineBookings],
      ["Walk-ins", stats.walkIns],
      ["Completion Rate", `${stats.completionRate}%`],
      [
        "Average Waiting Time (minutes)",
        stats.averageWaitingTime ?? "N/A",
      ],
      [
        "Waiting Time Samples",
        stats.waitingTimeSamples,
      ],
      [
        "Average Consultation Time (minutes)",
        stats.averageConsultationTime ?? "N/A",
      ],
      [
        "Consultation Time Samples",
        stats.consultationTimeSamples,
      ],
      [],
      [
        "Doctor",
        "Specialty",
        "Total",
        "Booked",
        "Waiting",
        "In Consultation",
        "Completed",
        "Cancelled",
        "No Show",
        "Online",
        "Walk-ins",
        "Average Wait (min)",
        "Completion Rate",
      ],
      ...doctorReports.map((doctor) => [
        doctor.name,
        doctor.specialty,
        doctor.total,
        doctor.booked,
        doctor.waiting,
        doctor.inConsultation,
        doctor.completed,
        doctor.cancelled,
        doctor.noShow,
        doctor.onlineBookings,
        doctor.walkIns,
        doctor.averageWaitingTime ?? "N/A",
        `${doctor.completionRate}%`,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map(escapeCSV).join(",")
      )
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csv],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      `CareFlow-Daily-Report-${currentReport.date}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    toast.success("Report exported successfully");
  };

  return (
    <DashboardLayout title="Reports & Analytics">
      <div className="space-y-6 min-w-0">

        {/* Premium report banner */}

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#064e3b] via-[#0f766e] to-[#14b8a6] p-6 sm:p-8 text-white"
        >
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />

          <div className="absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-white/5" />

          <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">

            <div>
              <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-3 py-1.5 text-xs font-medium mb-4">
                <BarChart3 size={15} />
                Clinic Intelligence
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
                Reports & Analytics
              </h1>

              <p className="mt-3 text-sm sm:text-base text-teal-50 max-w-xl leading-relaxed">
                Monitor daily clinic operations,
                understand patient flow and track
                consultation performance.
              </p>

              <div className="flex items-center gap-2 mt-5 text-sm text-teal-100">
                <CalendarDays size={17} />
                {formatClinicDate(date)}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={exportReport}
                disabled={loading || !currentReport}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-teal-800 px-5 py-3 font-semibold text-sm hover:bg-teal-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={18} />
                Export CSV
              </button>

              <button
                onClick={() =>
                  setRetry((value) => value + 1)
                }
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 font-medium text-sm hover:bg-white/20 transition disabled:opacity-50"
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
          </div>
        </motion.section>

        {/* Date filter */}

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">

            <div>
              <h2 className="font-bold text-slate-800">
                Report Period
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Select a date to view clinic statistics.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">

              <div>
                <label
                  htmlFor="report-date"
                  className="block text-xs font-semibold text-slate-500 mb-2"
                >
                  REPORT DATE
                </label>

                <input
                  id="report-date"
                  type="date"
                  value={date}
                  onChange={(event) => {
                    if (event.target.value) {
                      setDate(event.target.value);
                    }
                  }}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                onClick={() =>
                  setDate(getClinicToday())
                }
                className="rounded-xl bg-teal-50 text-teal-700 px-4 py-2.5 font-semibold text-sm hover:bg-teal-100 transition"
              >
                Today
              </button>

            </div>
          </div>
        </section>

        {/* Loading state */}

        {loading && (
          <div
            role="status"
            className="min-h-80 bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center gap-4"
          >
            <Loader2
              size={38}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-slate-500">
              Preparing clinic analytics...
            </p>
          </div>
        )}

        {/* Error state */}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
          >
            <AlertCircle
              size={34}
              className="mx-auto text-red-500 mb-3"
            />

            <h3 className="font-bold text-red-800">
              Unable to load report
            </h3>

            <p className="text-sm text-red-600 mt-2">
              {error}
            </p>

            <button
              onClick={() =>
                setRetry((value) => value + 1)
              }
              className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-white text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && currentReport && (
          <>
            {/* Main statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

              <StatCard
                title="Total Appointments"
                value={stats.total}
                subtitle="All appointments for selected date"
                icon={CalendarDays}
                color="teal"
              />

              <StatCard
                title="Completed"
                value={stats.completed}
                subtitle="Successfully completed consultations"
                icon={CheckCircle2}
                color="green"
              />

              <StatCard
                title="Waiting Patients"
                value={stats.waiting}
                subtitle="Checked in and awaiting consultation"
                icon={Users}
                color="orange"
              />

              <StatCard
                title="Average Waiting Time"
                value={formatMinutes(
                  stats.averageWaitingTime
                )}
                subtitle={`${stats.waitingTimeSamples} recorded waiting times`}
                icon={Clock3}
                color="purple"
              />

              <StatCard
                title="Completion Rate"
                value={`${stats.completionRate}%`}
                subtitle="Completed out of all appointments"
                icon={TrendingUp}
                color="blue"
              />

              <StatCard
                title="Cancelled"
                value={stats.cancelled}
                subtitle="Cancelled appointments"
                icon={CalendarX}
                color="orange"
              />

            </div>

            {/* Empty report notice */}

            {stats.total === 0 && (
              <div className="flex items-center gap-4 rounded-2xl bg-teal-50 border border-teal-100 p-5">
                <FileBarChart
                  className="text-teal-600 shrink-0"
                  size={30}
                />

                <div>
                  <h3 className="font-semibold text-teal-900">
                    No appointments recorded
                  </h3>

                  <p className="text-sm text-teal-700 mt-1">
                    There are no appointment records for
                    this date. Select another date to
                    view previous clinic activity.
                  </p>
                </div>
              </div>
            )}

            {/* Status and booking source charts */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

              {/* Appointment status */}

              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">

                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                    <Activity size={21} />
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-800">
                      Appointment Status
                    </h2>

                    <p className="text-xs text-slate-500 mt-1">
                      Distribution of appointment records
                    </p>
                  </div>
                </div>

                {stats.total > 0 ? (
                  <div className="relative h-64 mt-4">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <PieChart>
                        <Pie
                          data={statusData.filter(
                            (item) => item.value > 0
                          )}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="58%"
                          outerRadius="85%"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {statusData
                            .filter(
                              (item) => item.value > 0
                            )
                            .map((item) => (
                              <Cell
                                key={item.name}
                                fill={item.color}
                              />
                            ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold text-slate-800">
                        {stats.total}
                      </span>

                      <span className="text-xs text-slate-500">
                        Total
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                    No chart data available
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                  {statusData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-3"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: item.color,
                          }}
                        />

                        <span className="text-xs sm:text-sm text-slate-600">
                          {item.name}
                        </span>
                      </div>

                      <span className="font-bold text-slate-800">
                        {item.value}
                      </span>
                    </div>
                  ))}

                </div>
              </section>

              {/* Booking source */}

              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">

                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                    <Users size={21} />
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-800">
                      Booking Sources
                    </h2>

                    <p className="text-xs text-slate-500 mt-1">
                      Online versus walk-in appointments
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-7">

                  <div className="rounded-2xl bg-teal-50 border border-teal-100 p-4">
                    <Monitor
                      size={22}
                      className="text-teal-600"
                    />

                    <p className="text-xs text-teal-700 mt-3">
                      Online Bookings
                    </p>

                    <p className="text-3xl font-bold text-teal-900 mt-1">
                      {stats.onlineBookings}
                    </p>

                    <p className="text-xs text-teal-600 mt-2">
                      {onlinePercentage}% of total
                    </p>
                  </div>

                  <div className="rounded-2xl bg-purple-50 border border-purple-100 p-4">
                    <UserRoundPlus
                      size={22}
                      className="text-purple-600"
                    />

                    <p className="text-xs text-purple-700 mt-3">
                      Walk-in Patients
                    </p>

                    <p className="text-3xl font-bold text-purple-900 mt-1">
                      {stats.walkIns}
                    </p>

                    <p className="text-xs text-purple-600 mt-2">
                      {walkInPercentage}% of total
                    </p>
                  </div>

                </div>

                <div className="mt-6">
                  <div className="flex justify-between text-xs font-medium text-slate-500 mb-3">
                    <span>Online {onlinePercentage}%</span>
                    <span>Walk-in {walkInPercentage}%</span>
                  </div>

                  <div className="flex h-4 overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${
                          stats.total > 0
                            ? (stats.onlineBookings /
                                stats.total) *
                              100
                            : 0
                        }%`,
                      }}
                      className="bg-teal-600"
                    />

                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${
                          stats.total > 0
                            ? (stats.walkIns /
                                stats.total) *
                              100
                            : 0
                        }%`,
                      }}
                      className="bg-purple-500"
                    />
                  </div>
                </div>

                {/* Operational summary */}

                <div className="mt-7 border-t border-slate-100 pt-5 space-y-4">

                  {[
                    [
                      "Average consultation",
                      formatMinutes(
                        stats.averageConsultationTime
                      ),
                    ],
                    [
                      "Doctors with appointments",
                      stats.doctorsWithAppointments,
                    ],
                    [
                      "Active doctor profiles",
                      stats.activeDoctors,
                    ],
                    [
                      "Currently in consultation",
                      stats.inConsultation,
                    ],
                    [
                      "No-show appointments",
                      stats.noShow,
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-sm text-slate-500">
                        {label}
                      </span>

                      <span className="text-sm font-bold text-slate-800">
                        {value}
                      </span>
                    </div>
                  ))}

                </div>
              </section>

            </div>

            {/* Doctor performance chart */}

            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">

              <div className="flex items-center gap-3 mb-6">

                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <BarChart3 size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-800">
                    Doctor-wise Performance
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Total appointments and completed consultations
                  </p>
                </div>

              </div>

              {stats.total > 0 ? (
                <div className="h-80 w-full min-w-0">
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <BarChart
                      data={doctorChartData}
                      margin={{
                        top: 10,
                        right: 10,
                        left: -20,
                        bottom: 35,
                      }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />

                      <XAxis
                        dataKey="name"
                        tick={{
                          fontSize: 10,
                          fill: "#64748b",
                        }}
                        axisLine={false}
                        tickLine={false}
                        angle={-25}
                        textAnchor="end"
                        interval={0}
                        height={55}
                      />

                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 11,
                          fill: "#64748b",
                        }}
                      />

                      <Tooltip
                        cursor={{
                          fill: "#f1f5f9",
                        }}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                        }}
                      />

                      <Legend
                        wrapperStyle={{
                          fontSize: 12,
                        }}
                      />

                      <Bar
                        dataKey="total"
                        name="Total Appointments"
                        fill="#0f766e"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={35}
                      />

                      <Bar
                        dataKey="completed"
                        name="Completed"
                        fill="#5eead4"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={35}
                      />

                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                  No appointment activity for this date
                </div>
              )}

            </section>

            {/* Doctor performance table */}

            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">

              <div className="p-5 sm:p-6 flex items-center gap-3">

                <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                  <Stethoscope size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-800">
                    Doctor Performance Summary
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Detailed operational statistics
                  </p>
                </div>

              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">

                  <thead className="bg-slate-50 border-y border-slate-100">
                    <tr>
                      {[
                        "Doctor",
                        "Total",
                        "Booked",
                        "Waiting",
                        "In Consultation",
                        "Completed",
                        "Cancelled",
                        "No Show",
                        "Avg. Wait",
                        "Completion",
                      ].map((heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="px-4 py-4 text-xs font-semibold text-slate-500 whitespace-nowrap"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {doctorReports.map((doctor) => (
                      <tr
                        key={doctor.id}
                        className="hover:bg-slate-50 transition"
                      >
                        <td className="px-4 py-4">

                          <div className="flex items-center gap-3">

                            <div className="h-11 w-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 overflow-hidden">

                              {doctor.image ? (
                                <img
                                  src={doctor.image}
                                  alt=""
                                  className="h-full w-full object-cover"
                                  onError={(event) => {
                                    event.currentTarget.style.display =
                                      "none";
                                  }}
                                />
                              ) : (
                                <Stethoscope size={20} />
                              )}

                            </div>

                            <div>
                              <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                                {doctor.name}
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                {doctor.specialty}
                              </p>

                              {!doctor.active && (
                                <span className="text-xs text-slate-400">
                                  Inactive profile
                                </span>
                              )}
                            </div>

                          </div>

                        </td>

                        <td className="px-4 py-4 text-sm font-bold text-slate-800">
                          {doctor.total}
                        </td>

                        <td className="px-4 py-4 text-sm text-blue-600">
                          {doctor.booked}
                        </td>

                        <td className="px-4 py-4 text-sm text-amber-600">
                          {doctor.waiting}
                        </td>

                        <td className="px-4 py-4 text-sm text-purple-600">
                          {doctor.inConsultation}
                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-emerald-600">
                          {doctor.completed}
                        </td>

                        <td className="px-4 py-4 text-sm text-red-500">
                          {doctor.cancelled}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {doctor.noShow}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600 whitespace-nowrap">
                          {formatMinutes(
                            doctor.averageWaitingTime
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="min-w-20">
                            <span className="text-xs font-bold text-teal-700">
                              {doctor.completionRate}%
                            </span>

                            <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-teal-500"
                                style={{
                                  width: `${doctor.completionRate}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>

                      </tr>
                    ))}

                    {doctorReports.length === 0 && (
                      <tr>
                        <td
                          colSpan={10}
                          className="py-12 text-center text-sm text-slate-500"
                        >
                          No doctor reports available.
                        </td>
                      </tr>
                    )}

                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 p-4 text-xs text-slate-500">
                Showing {doctorReports.length} doctor profiles
              </div>

            </section>

            {/* Report information */}

            <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-5 flex items-start gap-3">

              <AlertCircle
                size={20}
                className="text-teal-600 shrink-0 mt-0.5"
              />

              <div>
                <h3 className="text-sm font-semibold text-teal-900">
                  About this report
                </h3>

                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-teal-800">
                  Reports are calculated from appointment
                  records for the selected clinic date.
                  Waiting time measures the duration between
                  check-in and consultation start.
                  Missing timing records are excluded.
                  Reports contain aggregate operational
                  information and no patient contact details.
                </p>

                <p className="mt-3 text-xs text-teal-700">
                  Generated:{" "}
                  {new Date(
                    currentReport.generatedAt
                  ).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </p>
              </div>

            </div>

          </>
        )}

      </div>
    </DashboardLayout>
  );
};

export default StaffReports;