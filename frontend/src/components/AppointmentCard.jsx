import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  CalendarDays,
  Clock3,
  Ticket,
  ArrowUpRight,
  XCircle,
  Stethoscope,
} from "lucide-react";

import AppointmentStatus from "./AppointmentStatus";

import {
  formatClinicDate,
  formatClinicTime,
} from "../utils/clinicTime";

const AppointmentCard = ({
  appointment,
  onCancel,
}) => {
  const doctor = appointment.doctor || {};

  const canCancel =
    appointment.status === "booked" &&
    new Date(appointment.startAt).getTime() >
      Date.now();

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 hover:shadow-md transition-shadow"
    >

      {/* Doctor information */}

      <div className="flex flex-wrap items-start gap-4">

        <div className="w-20 h-20 rounded-2xl bg-teal-50 overflow-hidden shrink-0">

          <img
            src={
              doctor.image ||
              "/images/hero-doctor.jpg"
            }
            alt={doctor.name || "Doctor"}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src =
                "/images/hero-doctor.jpg";
            }}
            className="w-full h-full object-cover object-top"
          />

        </div>

        <div className="flex-1 min-w-[130px]">

          <h3 className="font-heading text-lg font-extrabold text-slate-900">
            {doctor.name || "Doctor"}
          </h3>

          <p className="mt-1 text-sm font-semibold text-primary">
            {doctor.specialty}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {doctor.qualification}
          </p>

        </div>

        <AppointmentStatus
          status={appointment.status}
        />

      </div>

      {/* Appointment details */}

      <div className="mt-6 bg-slate-50 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">

        <div className="flex items-start gap-3">

          <CalendarDays
            size={20}
            className="text-primary shrink-0"
          />

          <div>

            <p className="text-xs text-slate-500">
              Appointment date
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-800">
              {formatClinicDate(
                appointment.startAt
              )}
            </p>

          </div>

        </div>

        <div className="flex items-start gap-3">

          <Clock3
            size={20}
            className="text-primary shrink-0"
          />

          <div>

            <p className="text-xs text-slate-500">
              Consultation time
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-800">
              {formatClinicTime(
                appointment.startAt
              )}
              {" – "}
              {formatClinicTime(
                appointment.endAt
              )}
            </p>

          </div>

        </div>

        <div className="flex items-start gap-3">

          <Ticket
            size={20}
            className="text-primary shrink-0"
          />

          <div>

            <p className="text-xs text-slate-500">
              Queue token
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-800">

              {appointment.tokenNumber != null
                ? `Token #${String(
                    appointment.tokenNumber
                  ).padStart(2, "0")}`
                : appointment.status === "booked"
                ? "Assigned at check-in"
                : "Not assigned"}

            </p>

          </div>

        </div>

        <div className="flex items-start gap-3">

          <Stethoscope
            size={20}
            className="text-primary shrink-0"
          />

          <div>

            <p className="text-xs text-slate-500">
              Booking type
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-800">
              {appointment.source === "walk_in"
                ? "Walk-in"
                : "Online booking"}
            </p>

          </div>

        </div>

      </div>

      {/* Appointment actions */}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

        {doctor.id && (
          <Link
            to={`/doctors/${doctor.id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            View doctor
            <ArrowUpRight size={17} />
          </Link>
        )}

        {canCancel && (
          <button
            onClick={() => onCancel(appointment)}
            className="inline-flex items-center gap-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer transition"
          >
            <XCircle size={17} />
            Cancel Appointment
          </button>
        )}

      </div>

    </motion.article>
  );
};

export default AppointmentCard;