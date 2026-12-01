
import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  UserPlus,
  UserRound,
  Phone,
  Stethoscope,
  CalendarDays,
  Clock3,
  Search,
  CircleCheck,
  ClipboardList,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Ticket,
  RefreshCw,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

import {
  getClinicToday,
  formatClinicDate,
  formatClinicTime,
} from "../utils/clinicTime";

// ========================================
// GENERATE UNIQUE REGISTRATION KEY
// ========================================

const generateRequestKey = () => {
  return window.crypto.randomUUID();
};

const statusLabels = {
  booked: "Awaiting Check-in",
  checked_in: "Checked In",
  in_consultation: "In Consultation",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No Show",
};

const StaffWalkIns = () => {
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [search, setSearch] = useState("");

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [retry, setRetry] = useState(0);

  const [registeredPatient, setRegisteredPatient] =
    useState(null);

  const [alreadyRegistered, setAlreadyRegistered] =
    useState(false);

  const [pendingRequest, setPendingRequest] =
    useState(false);

  const submittingRef = useRef(false);
  const requestRef = useRef(null);

  // ========================================
  // FETCH ACTIVE DOCTORS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchDoctors = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/doctors", {
          signal: controller.signal,
        });

        setDoctors(response.data.doctors || []);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
          "Unable to load doctors."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDoctors();

    return () => controller.abort();
  }, [retry]);

  const selectedDoctor = doctors.find(
    (doctor) => doctor.id === doctorId
  );

  const filteredDoctors = doctors.filter((doctor) => {
    const query = search.trim().toLowerCase();

    return (
      doctor.name?.toLowerCase().includes(query) ||
      doctor.specialty?.toLowerCase().includes(query)
    );
  });

  // ========================================
  // RESET REGISTRATION
  // ========================================

  const resetForm = () => {
    if (submittingRef.current) return;

    if (pendingRequest) {
      const confirmed = window.confirm(
        "The previous registration may have succeeded. " +
        "Check the appointment records before clearing this form. " +
        "Are you sure you want to start a new registration?"
      );

      if (!confirmed) return;
    }

    requestRef.current = null;

    setPatientName("");
    setPhone("");
    setDoctorId("");
    setSearch("");
    setFormError("");
    setRegisteredPatient(null);
    setAlreadyRegistered(false);
    setPendingRequest(false);
  };

  // ========================================
  // REGISTER WALK-IN PATIENT
  // ========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    setFormError("");

    if (
      patientName.trim().length < 2 ||
      patientName.trim().length > 100
    ) {
      setFormError(
        "Please enter a valid patient name."
      );
      return;
    }

    if (
      phone.trim() &&
      !/^\+?[0-9]{10,15}$/.test(phone.trim())
    ) {
      setFormError(
        "Please enter a valid phone number."
      );
      return;
    }

    if (!selectedDoctor && !requestRef.current) {
      setFormError("Please select a doctor.");
      return;
    }

    try {
      submittingRef.current = true;
      setSubmitting(true);

      // Create the request only once.
      // Retries reuse the same payload and key.

      if (!requestRef.current) {
        requestRef.current = {
          patientName: patientName.trim(),
          phone: phone.trim(),
          doctorId,
          idempotencyKey: generateRequestKey(),
        };
      }

      setPendingRequest(true);

      const response = await api.post(
        "/staff/walk-ins",
        requestRef.current
      );

      setRegisteredPatient(
        response.data.appointment
      );

      setAlreadyRegistered(
        Boolean(response.data.alreadyRegistered)
      );

      setPendingRequest(false);

      requestRef.current = null;

      toast.success(
        response.data.alreadyRegistered
          ? "Existing registration recovered successfully!"
          : "Walk-in patient registered successfully!"
      );

    } catch (err) {
      const status = err.response?.status;

      const message =
        err.response?.data?.message ||
        "Registration could not be confirmed. Retry using the same registration request.";

      // Validation and unavailable doctor errors
      // allow the staff member to correct the form.

      if (status === 400 || status === 404) {
        requestRef.current = null;
        setPendingRequest(false);
      } else {
        // Preserve the key after conflicts,
        // server errors or network interruptions.

        setPendingRequest(
          Boolean(requestRef.current)
        );
      }

      setFormError(message);
      toast.error(message);

    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <DashboardLayout title="Walk-in Patients">
      <div className="space-y-7 min-w-0">

        {/* Header Banner */}

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#14B8A6] p-6 sm:p-9 text-white"
        >
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-5">
            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-xs mb-4">
                <UserPlus size={15} />
                Reception Management
              </div>

              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold">
                Register Walk-in Patient
              </h1>

              <p className="text-sm sm:text-base text-teal-50/80 mt-3 max-w-xl">
                Register patients arriving directly at the
                clinic and prepare them for consultation.
              </p>

              <div className="flex items-center gap-2 text-xs text-teal-100 mt-5">
                <ShieldCheck size={16} />
                Duplicate request protection enabled
              </div>

            </div>

            <div className="hidden sm:flex w-28 h-28 shrink-0 rounded-3xl bg-white/10 border border-white/20 items-center justify-center">
              <UserPlus size={56} strokeWidth={1.3} />
            </div>
          </div>
        </motion.section>

        {registeredPatient ? (

          /* Registration Success */

          <motion.section
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-100 rounded-3xl shadow-sm p-6 sm:p-10 max-w-3xl mx-auto"
          >

            <div className="text-center">

              <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
                <CircleCheck
                  size={44}
                  className="text-emerald-600"
                />
              </div>

              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
                {alreadyRegistered
                  ? "Registration Confirmed!"
                  : "Registration Successful!"}
              </h2>

              <p className="text-sm text-slate-500 mt-3">
                {alreadyRegistered
                  ? "The existing patient registration has been recovered. No duplicate appointment was created."
                  : "The walk-in patient has been added to the appointment records."}
              </p>

            </div>

            {alreadyRegistered && (
              <div className="flex items-start gap-3 bg-teal-50 border border-teal-100 rounded-xl p-4 mt-6">
                <ShieldCheck
                  size={22}
                  className="text-primary shrink-0"
                />

                <div>
                  <h3 className="text-sm font-bold text-primary">
                    Duplicate registration prevented
                  </h3>

                  <p className="text-xs text-teal-700 mt-1">
                    Your repeated request returned the original
                    appointment instead of creating a new one.
                  </p>
                </div>
              </div>
            )}

            <div className="bg-slate-50 rounded-2xl p-5 sm:p-6 mt-7 space-y-4">

              {[
                {
                  label: "Patient Name",
                  value: registeredPatient.patientName,
                },
                {
                  label: "Phone Number",
                  value:
                    registeredPatient.patientPhone ||
                    "Not provided",
                },
                {
                  label: "Consulting Doctor",
                  value: registeredPatient.doctor?.name,
                },
                {
                  label: "Specialty",
                  value:
                    registeredPatient.doctor?.specialty,
                },
                {
                  label: "Visit Date",
                  value: formatClinicDate(
                    registeredPatient.dateKey
                  ),
                },
                {
                  label: "Arrival Time",
                  value: formatClinicTime(
                    registeredPatient.startAt
                  ),
                },
                {
                  label: "Booking Source",
                  value: "Walk-in",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3"
                >
                  <span className="text-sm text-slate-500">
                    {item.label}
                  </span>

                  <span className="text-sm font-bold text-slate-800 break-words">
                    {item.value}
                  </span>
                </div>
              ))}

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">
                  Status
                </span>

                <span className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full text-xs font-bold">
                  {statusLabels[registeredPatient.status] ||
                    registeredPatient.status}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4 mt-5">

              <Ticket
                size={22}
                className="text-amber-600 shrink-0"
              />

              <div>
                <h3 className="text-sm font-bold text-amber-800">
                  {registeredPatient.tokenNumber != null
                    ? `Queue Token: ${String(
                        registeredPatient.tokenNumber
                      ).padStart(2, "0")}`
                    : "Token not assigned yet"}
                </h3>

                <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                  {registeredPatient.tokenNumber != null
                    ? "The existing queue token has been retained."
                    : registeredPatient.status === "booked"
                    ? "A queue token will be generated when the patient is checked in."
                    : "No queue token is recorded for this appointment."}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-7">

              <Link
                to="/staff/appointments"
                className="flex-1 flex items-center justify-center gap-2 bg-primary text-white rounded-xl px-4 py-3.5 text-sm font-bold hover:bg-primary-dark transition"
              >
                <ClipboardList size={18} />
                View Appointments
              </Link>

              <button
                type="button"
                onClick={resetForm}
                className="flex-1 flex items-center justify-center gap-2 border border-slate-200 rounded-xl px-4 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                <UserPlus size={18} />
                Register Another Patient
              </button>

            </div>

          </motion.section>

        ) : (

          <form onSubmit={handleSubmit}>

            <fieldset
              disabled={submitting}
              className="grid grid-cols-1 xl:grid-cols-3 gap-6 min-w-0"
            >

              {/* Left Section */}

              <div className="xl:col-span-2 space-y-6 min-w-0">

                {/* Patient Information */}

                <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-7">

                  <div className="flex items-center gap-3 mb-6">

                    <div className="w-12 h-12 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center">
                      <UserRound size={24} />
                    </div>

                    <div>
                      <h2 className="font-heading text-lg font-extrabold text-slate-900">
                        Patient Information
                      </h2>

                      <p className="text-xs text-slate-500 mt-1">
                        Enter the patient's basic details.
                      </p>
                    </div>

                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                    <div className="min-w-0">

                      <label
                        htmlFor="patientName"
                        className="block text-sm font-semibold text-slate-700 mb-2"
                      >
                        Full Name
                        <span className="text-red-500"> *</span>
                      </label>

                      <div className="relative">

                        <UserRound
                          size={18}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          id="patientName"
                          type="text"
                          value={patientName}
                          onChange={(e) =>
                            setPatientName(e.target.value)
                          }
                          placeholder="Enter patient name"
                          required
                          minLength={2}
                          maxLength={100}
                          disabled={pendingRequest}
                          className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-teal-50 disabled:bg-slate-50 transition"
                        />

                      </div>
                    </div>

                    <div className="min-w-0">

                      <label
                        htmlFor="phone"
                        className="block text-sm font-semibold text-slate-700 mb-2"
                      >
                        Phone Number

                        <span className="text-xs text-slate-400 font-normal ml-1">
                          (Optional)
                        </span>
                      </label>

                      <div className="relative">

                        <Phone
                          size={18}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          id="phone"
                          type="tel"
                          value={phone}
                          onChange={(e) =>
                            setPhone(e.target.value)
                          }
                          placeholder="Enter contact number"
                          maxLength={16}
                          disabled={pendingRequest}
                          className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-teal-50 disabled:bg-slate-50 transition"
                        />

                      </div>
                    </div>

                  </div>
                </section>

                {/* Doctor Selection */}

                <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-7">

                  <div className="flex items-center gap-3 mb-6">

                    <div className="w-12 h-12 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Stethoscope size={24} />
                    </div>

                    <div>
                      <h2 className="font-heading text-lg font-extrabold text-slate-900">
                        Select Consulting Doctor
                      </h2>

                      <p className="text-xs text-slate-500 mt-1">
                        Choose a doctor for the patient's visit.
                      </p>
                    </div>

                  </div>

                  <div className="relative mb-5">

                    <Search
                      size={18}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="text"
                      aria-label="Search doctors"
                      value={search}
                      onChange={(e) =>
                        setSearch(e.target.value)
                      }
                      placeholder="Search doctor or specialty..."
                      className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm outline-none focus:border-primary"
                    />

                  </div>

                  {loading ? (

                    <div className="py-14 flex flex-col items-center gap-3">
                      <LoaderCircle
                        size={32}
                        className="animate-spin text-primary"
                      />

                      <p className="text-sm text-slate-500">
                        Loading doctors...
                      </p>
                    </div>

                  ) : error ? (

                    <div className="py-10 text-center">

                      <AlertCircle
                        size={32}
                        className="mx-auto text-red-400 mb-3"
                      />

                      <p className="text-sm text-red-500">
                        {error}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          setRetry((prev) => prev + 1)
                        }
                        className="inline-flex items-center gap-2 text-primary text-sm font-semibold mt-4"
                      >
                        <RefreshCw size={16} />
                        Try Again
                      </button>

                    </div>

                  ) : filteredDoctors.length === 0 ? (

                    <div className="py-12 text-center">

                      <Stethoscope
                        size={35}
                        className="mx-auto text-slate-300 mb-3"
                      />

                      <p className="text-sm text-slate-500">
                        No doctors found.
                      </p>

                    </div>

                  ) : (

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                      {filteredDoctors.map((doctor) => {

                        const selected =
                          doctorId === doctor.id;

                        return (
                          <button
                            key={doctor.id}
                            type="button"
                            aria-pressed={selected}
                            disabled={pendingRequest}
                            onClick={() =>
                              setDoctorId(doctor.id)
                            }
                            className={`text-left border rounded-2xl p-4 flex items-center gap-3 transition-all disabled:cursor-not-allowed ${
                              selected
                                ? "border-primary bg-teal-50 ring-1 ring-primary"
                                : "border-slate-200 hover:border-teal-300 hover:bg-slate-50"
                            }`}
                          >

                            <div className="w-14 h-14 shrink-0 rounded-xl bg-teal-100 overflow-hidden flex items-center justify-center text-primary">

                              {doctor.image ? (
                                <img
                                  src={doctor.image}
                                  alt={doctor.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Stethoscope size={25} />
                              )}

                            </div>

                            <div className="flex-1 min-w-0">

                              <h3 className="text-sm font-bold text-slate-800 break-words">
                                {doctor.name}
                              </h3>

                              <p className="text-xs text-primary font-medium mt-1">
                                {doctor.specialty}
                              </p>

                              <p className="text-xs text-slate-400 mt-1">
                                {doctor.consultationMinutes} min consultation
                              </p>

                            </div>

                            {selected ? (
                              <CircleCheck
                                size={21}
                                className="text-primary shrink-0"
                              />
                            ) : (
                              <div className="w-5 h-5 shrink-0 rounded-full border-2 border-slate-200" />
                            )}

                          </button>
                        );
                      })}

                    </div>

                  )}

                  <p className="text-xs text-slate-400 mt-5 leading-relaxed">
                    Only active doctor profiles are displayed.
                    Today's consultation availability will be
                    verified during registration.
                  </p>

                </section>
              </div>

              {/* Right Section */}

              <div className="space-y-5 min-w-0">

                <section className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 sm:p-6 xl:sticky xl:top-24">

                  <div className="flex items-center gap-3 mb-6">

                    <div className="w-11 h-11 shrink-0 rounded-xl bg-teal-50 text-primary flex items-center justify-center">
                      <ClipboardList size={22} />
                    </div>

                    <div>
                      <h2 className="font-heading font-extrabold text-slate-900">
                        Registration Summary
                      </h2>

                      <p className="text-xs text-slate-500 mt-1">
                        Review before registering.
                      </p>
                    </div>

                  </div>

                  <div className="space-y-5">

                    <div className="border-b border-slate-100 pb-4">

                      <p className="text-xs text-slate-400 mb-2">
                        Patient Name
                      </p>

                      <p className="text-sm font-bold text-slate-800 break-words">
                        {patientName.trim() || "Not entered"}
                      </p>

                    </div>

                    <div className="border-b border-slate-100 pb-4">

                      <p className="text-xs text-slate-400 mb-2">
                        Contact Number
                      </p>

                      <p className="text-sm font-semibold text-slate-700">
                        {phone.trim() || "Not provided"}
                      </p>

                    </div>

                    <div className="border-b border-slate-100 pb-4">

                      <p className="text-xs text-slate-400 mb-2">
                        Consulting Doctor
                      </p>

                      {selectedDoctor ? (
                        <>
                          <p className="text-sm font-bold text-slate-800">
                            {selectedDoctor.name}
                          </p>

                          <p className="text-xs text-primary mt-1">
                            {selectedDoctor.specialty}
                          </p>
                        </>
                      ) : (
                        <p className="text-sm text-slate-400">
                          No doctor selected
                        </p>
                      )}

                    </div>

                    <div className="flex items-start gap-3 bg-slate-50 rounded-xl p-4">

                      <CalendarDays
                        size={21}
                        className="text-primary shrink-0"
                      />

                      <div>
                        <p className="text-xs text-slate-500">
                          Visit Date
                        </p>

                        <p className="text-sm font-bold text-slate-800 mt-1">
                          {formatClinicDate(getClinicToday())}
                        </p>
                      </div>

                    </div>

                    <div className="flex items-start gap-3 bg-slate-50 rounded-xl p-4">

                      <Clock3
                        size={21}
                        className="text-primary shrink-0"
                      />

                      <div>
                        <p className="text-xs text-slate-500">
                          Arrival Time
                        </p>

                        <p className="text-sm font-semibold text-slate-800 mt-1">
                          Recorded automatically
                        </p>
                      </div>

                    </div>

                  </div>

                  {/* Error Message */}

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 bg-red-50 border border-red-100 text-red-600 rounded-xl p-3 mt-5 text-sm"
                    >
                      <AlertCircle
                        size={18}
                        className="shrink-0"
                      />

                      {formError}
                    </div>
                  )}

                  {/* Safe Retry Notice */}

                  {pendingRequest && !submitting && (
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mt-4">

                      <div className="flex items-start gap-2">

                        <ShieldCheck
                          size={20}
                          className="text-amber-600 shrink-0"
                        />

                        <div>
                          <h3 className="text-sm font-bold text-amber-800">
                            Registration needs confirmation
                          </h3>

                          <p className="text-xs text-amber-700 mt-2 leading-relaxed">
                            Patient details are temporarily locked.
                            Retry this registration using the same
                            request key to prevent duplicates.
                          </p>

                          <Link
                            to="/staff/appointments"
                            className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 underline mt-3"
                          >
                            Review appointment records
                            <ArrowRight size={13} />
                          </Link>
                        </div>

                      </div>
                    </div>
                  )}

                  {/* Submit Button */}

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      (
                        !pendingRequest &&
                        (
                          loading ||
                          !selectedDoctor ||
                          patientName.trim().length < 2
                        )
                      )
                    }
                    className="w-full flex items-center justify-center gap-2 bg-primary text-white rounded-xl px-4 py-3.5 text-sm font-bold mt-6 hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >

                    {submitting ? (
                      <>
                        <LoaderCircle
                          size={19}
                          className="animate-spin"
                        />

                        Registering...
                      </>
                    ) : pendingRequest ? (
                      <>
                        <RefreshCw size={19} />
                        Retry Registration
                      </>
                    ) : (
                      <>
                        <UserPlus size={19} />
                        Register Patient
                        <ArrowRight size={17} />
                      </>
                    )}

                  </button>

                  <button
                    type="button"
                    onClick={resetForm}
                    className="w-full border border-slate-200 text-slate-600 rounded-xl py-3 text-sm font-semibold mt-3 hover:bg-slate-50 transition"
                  >
                    {pendingRequest
                      ? "Discard Request"
                      : "Clear Form"}
                  </button>

                  <div className="flex items-start gap-2 mt-5 text-slate-400">

                    <ShieldCheck
                      size={17}
                      className="text-primary shrink-0"
                    />

                    <p className="text-xs leading-relaxed">
                      Patient information is accessible only
                      to authorized clinic personnel.
                      Registration requests include duplicate
                      protection. Use fictional patient details
                      for this academic demonstration.
                    </p>

                  </div>

                </section>
              </div>

            </fieldset>
          </form>

        )}

      </div>
    </DashboardLayout>
  );
};

export default StaffWalkIns;
