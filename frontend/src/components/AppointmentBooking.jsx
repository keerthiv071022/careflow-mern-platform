import { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  CalendarDays,
  Clock3,
  Sun,
  Sunset,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  X,
  RefreshCw,
} from "lucide-react";

import { motion } from "framer-motion";
import toast from "react-hot-toast";

import api from "../services/api";

import { useAuth } from "../context/AuthContext";

import {
  getClinicToday,
  getMaxBookingDate,
  formatClinicDate,
  formatClinicTime,
} from "../utils/clinicTime";

const AppointmentBooking = ({ doctor }) => {
  const { user, loading: authLoading } = useAuth();

  const navigate = useNavigate();

  const [date, setDate] = useState(
    getClinicToday()
  );

  const [slots, setSlots] = useState([]);

  const [selectedSlot, setSelectedSlot] =
    useState(null);

  const [loading, setLoading] = useState(true);

  const [booking, setBooking] = useState(false);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [confirmedAppointment, setConfirmedAppointment] =
    useState(null);

  // Fetch available slots

  useEffect(() => {
    const controller = new AbortController();

    setSelectedSlot(null);
    setSlots([]);
    setError("");
    setLoading(true);

    const fetchSlots = async () => {
      try {
        const response = await api.get(
          `/doctors/${doctor.id}/slots`,
          {
            params: { date },
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setSlots(response.data.slots || []);
        }

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
          "Unable to load available slots."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSlots();

    return () => controller.abort();

  }, [doctor.id, date, retry]);

  // Group slots

  const morningSlots = slots.filter(
    (slot) => slot.period === "morning"
  );

  const afternoonSlots = slots.filter(
    (slot) => slot.period === "afternoon"
  );

  const availableCount = slots.filter(
    (slot) => slot.available
  ).length;

  // Confirm booking

  const handleBooking = async () => {
    if (!selectedSlot || booking) return;

    if (!user || user.role !== "patient") {
      toast.error(
        "Please sign in as a patient."
      );
      return;
    }

    try {
      setBooking(true);

      const response = await api.post(
        "/appointments",
        {
          doctorId: doctor.id,
          startAt: selectedSlot.startAt,
        }
      );

      setConfirmedAppointment(
        response.data.appointment
      );

      setShowConfirm(false);

      toast.success(
        "Appointment booked successfully!"
      );

      setRetry((prev) => prev + 1);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Booking could not be completed."
      );

      setShowConfirm(false);

      // Refresh availability after a failed booking

      setRetry((prev) => prev + 1);

    } finally {
      setBooking(false);
    }
  };

  // Render slot buttons

  const renderSlots = (items) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2">

      {items.map((slot) => {
        const isSelected =
          selectedSlot?.startAt === slot.startAt;

        return (
          <button
            key={slot.startAt}
            disabled={!slot.available || booking}
            aria-pressed={isSelected}
            onClick={() => setSelectedSlot(slot)}
            className={`rounded-xl border px-2 py-3 text-xs font-semibold transition ${
              isSelected
                ? "bg-primary border-primary text-white shadow-md"
                : slot.available
                ? "bg-teal-50 border-teal-100 text-primary hover:border-primary cursor-pointer"
                : "bg-slate-100 border-slate-100 text-slate-400 cursor-not-allowed line-through"
            }`}
          >
            {slot.label}
          </button>
        );
      })}

    </div>
  );

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 h-fit">

      {/* Heading */}

      <div className="w-14 h-14 bg-teal-50 text-primary rounded-2xl flex items-center justify-center">

        <CalendarDays size={28} />

      </div>

      <h2 className="mt-5 font-heading text-xl font-extrabold text-slate-900">
        Book a consultation
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        Choose your preferred appointment date and time.
      </p>

      {/* Date picker */}

      <div className="mt-6">

        <label
          htmlFor="appointment-date"
          className="block text-sm font-semibold text-slate-700 mb-2"
        >
          Appointment date
        </label>

        <input
          id="appointment-date"
          type="date"
          value={date}
          min={getClinicToday()}
          max={getMaxBookingDate()}
          disabled={booking}
          onChange={(e) => {
            if (e.target.value) {
              setDate(e.target.value);
              setSelectedSlot(null);
            }
          }}
          className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-primary focus:ring-2 focus:ring-teal-100 text-slate-700"
        />

        <p className="mt-2 text-xs text-slate-400">
          All appointment times are in IST.
        </p>

      </div>

      {/* Available slots */}

      <div className="mt-6">

        <div className="flex items-center justify-between gap-2 mb-4">

          <h3 className="font-bold text-sm text-slate-800">
            Available time slots
          </h3>

          {!loading && !error && (
            <span className="text-xs text-primary font-semibold">
              {availableCount} available
            </span>
          )}

        </div>

        {loading ? (

          <div className="py-10 text-center">

            <LoaderCircle
              size={30}
              className="animate-spin mx-auto text-primary"
            />

            <p className="mt-3 text-sm text-slate-500">
              Finding available slots...
            </p>

          </div>

        ) : error ? (

          <div className="bg-red-50 rounded-xl p-5 text-center">

            <AlertCircle
              size={25}
              className="mx-auto text-red-500"
            />

            <p className="mt-2 text-sm text-red-600">
              {error}
            </p>

            <button
              onClick={() => setRetry((prev) => prev + 1)}
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-600 cursor-pointer"
            >
              <RefreshCw size={15} />
              Try again
            </button>

          </div>

        ) : slots.length === 0 ? (

          <div className="bg-slate-50 rounded-xl p-6 text-center">

            <CalendarDays
              size={32}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 text-sm font-semibold text-slate-600">
              No consultation slots
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Please select another date.
            </p>

          </div>

        ) : (

          <div className="space-y-5">

            {morningSlots.length > 0 && (
              <div>

                <div className="flex items-center gap-2 mb-3">

                  <Sun
                    size={17}
                    className="text-amber-500"
                  />

                  <span className="text-sm font-semibold text-slate-600">
                    Morning
                  </span>

                </div>

                {renderSlots(morningSlots)}

              </div>
            )}

            {afternoonSlots.length > 0 && (
              <div>

                <div className="flex items-center gap-2 mb-3">

                  <Sunset
                    size={17}
                    className="text-orange-500"
                  />

                  <span className="text-sm font-semibold text-slate-600">
                    Afternoon
                  </span>

                </div>

                {renderSlots(afternoonSlots)}

              </div>
            )}

            {availableCount === 0 && (
              <p className="text-sm text-amber-600">
                No available slots remain for this date.
              </p>
            )}

          </div>

        )}

      </div>

      {/* Slot legend */}

      <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-500">

        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-teal-100 border border-teal-200 rounded" />
          Available
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-primary rounded" />
          Selected
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-slate-200 rounded" />
          Unavailable
        </div>

      </div>

      {/* Selected appointment summary */}

      {selectedSlot && (

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 bg-slate-50 rounded-2xl p-4 space-y-3"
        >

          <h3 className="text-sm font-bold text-slate-800">
            Appointment summary
          </h3>

          <div className="flex items-start gap-2 text-sm text-slate-600">

            <CalendarDays
              size={17}
              className="text-primary shrink-0"
            />

            {formatClinicDate(selectedSlot.startAt)}

          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600">

            <Clock3
              size={17}
              className="text-primary"
            />

            {formatClinicTime(selectedSlot.startAt)}
            {" – "}
            {formatClinicTime(selectedSlot.endAt)}

          </div>

        </motion.div>

      )}

      {/* Booking action */}

      {authLoading ? (

        <button
          disabled
          className="mt-6 w-full bg-slate-100 text-slate-400 rounded-xl py-4"
        >
          Checking account...
        </button>

      ) : !user ? (

        <Link
          to="/login"
          state={{
            from: `/doctors/${doctor.id}`,
          }}
          className="mt-6 flex justify-center bg-primary text-white rounded-xl py-4 font-semibold hover:bg-primary-dark"
        >
          Sign in to book
        </Link>

      ) : user.role !== "patient" ? (

        <p className="mt-6 bg-slate-50 rounded-xl p-4 text-sm text-slate-500">
          Appointment booking is available for patient accounts only.
        </p>

      ) : (

        <button
          disabled={
            !selectedSlot ||
            loading ||
            booking ||
            !!error
          }
          onClick={() => setShowConfirm(true)}
          className="mt-6 w-full bg-primary text-white rounded-xl py-4 font-semibold hover:bg-primary-dark disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer transition"
        >
          Confirm Appointment
        </button>

      )}

      <div className="mt-4 flex items-start gap-2">

        <ShieldCheck
          size={17}
          className="text-primary shrink-0"
        />

        <p className="text-xs text-slate-400 leading-relaxed">
          Your queue token will be assigned when you check in at the clinic.
        </p>

      </div>

      {/* Confirmation modal */}

      {showConfirm && selectedSlot && (

        <div className="fixed inset-0 z-[100] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-5">

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-booking-title"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-7 max-w-md w-full shadow-2xl"
          >

            <div className="flex justify-between items-center">

              <div className="w-14 h-14 rounded-2xl bg-teal-50 text-primary flex items-center justify-center">

                <CalendarDays size={28} />

              </div>

              <button
                disabled={booking}
                onClick={() => setShowConfirm(false)}
                aria-label="Close confirmation"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={23} />
              </button>

            </div>

            <h2
              id="confirm-booking-title"
              className="mt-5 text-2xl font-heading font-extrabold text-slate-900"
            >
              Confirm your appointment
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Please review your appointment details.
            </p>

            <div className="mt-6 bg-slate-50 rounded-2xl p-5 space-y-3">

              <p className="font-bold text-slate-800">
                {doctor.name}
              </p>

              <p className="text-sm text-primary">
                {doctor.specialty}
              </p>

              <hr className="border-slate-200" />

              <p className="text-sm text-slate-600">
                {formatClinicDate(selectedSlot.startAt)}
              </p>

              <p className="text-sm text-slate-600">
                {formatClinicTime(selectedSlot.startAt)}
                {" – "}
                {formatClinicTime(selectedSlot.endAt)}
              </p>

            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">

              <button
                disabled={booking}
                onClick={() => setShowConfirm(false)}
                className="border border-slate-200 rounded-xl py-3 text-sm font-semibold text-slate-600 cursor-pointer"
              >
                Go back
              </button>

              <button
                disabled={booking}
                onClick={handleBooking}
                className="bg-primary text-white rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >

                {booking ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    Booking...
                  </>
                ) : (
                  "Confirm booking"
                )}

              </button>

            </div>

          </motion.div>

        </div>

      )}

      {/* Success modal */}

      {confirmedAppointment && (

        <div className="fixed inset-0 z-[100] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-5">

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-success-title"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl"
          >

            <div className="w-24 h-24 mx-auto bg-green-50 text-green-600 rounded-full flex items-center justify-center">

              <CheckCircle2 size={52} />

            </div>

            <h2
              id="booking-success-title"
              className="mt-6 text-2xl font-heading font-extrabold text-slate-900"
            >
              Appointment confirmed!
            </h2>

            <p className="mt-3 text-sm text-slate-500 leading-relaxed">
              Your consultation has been successfully booked.
            </p>

            <div className="mt-6 bg-teal-50 rounded-2xl p-5 space-y-2">

              <p className="font-bold text-primary">
                {doctor.name}
              </p>

              <p className="text-sm text-slate-600">
                {formatClinicDate(
                  confirmedAppointment.startAt
                )}
              </p>

              <p className="text-sm text-slate-600">
                {formatClinicTime(
                  confirmedAppointment.startAt
                )}
              </p>

            </div>

            <button
              onClick={() =>
                navigate("/patient/appointments")
              }
              className="mt-6 w-full bg-primary text-white rounded-xl py-4 font-semibold cursor-pointer"
            >
              View My Appointments
            </button>

            <button
              onClick={() =>
                setConfirmedAppointment(null)
              }
              className="mt-4 text-sm font-semibold text-slate-500 cursor-pointer"
            >
              Continue browsing
            </button>

          </motion.div>

        </div>

      )}

    </div>
  );
};

export default AppointmentBooking;