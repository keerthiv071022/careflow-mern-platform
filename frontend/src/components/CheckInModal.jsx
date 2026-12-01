
import { useEffect } from "react";
import { motion } from "framer-motion";

import {
  X,
  Ticket,
  CircleCheck,
  UserRound,
  Stethoscope,
  LoaderCircle,
  AlertCircle,
  ClipboardCheck,
} from "lucide-react";

const CheckInModal = ({
  appointment,
  result,
  loading,
  error,
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () =>
      document.removeEventListener("keydown", handleEscape);
  }, [loading, onClose]);

  if (!appointment) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => !loading && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="check-in-title"
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-3xl shadow-2xl p-6 sm:p-8"
      >
        <button
          type="button"
          aria-label="Close modal"
          disabled={loading}
          onClick={onClose}
          className="absolute right-4 top-4 p-2 rounded-full text-slate-400 hover:bg-slate-100 disabled:opacity-50"
        >
          <X size={20} />
        </button>

        {result ? (
          <>
            {/* Success State */}

            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring" }}
                className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5"
              >
                <CircleCheck
                  size={44}
                  className="text-emerald-600"
                />
              </motion.div>

              <h2
                id="check-in-title"
                className="font-heading text-2xl font-extrabold text-slate-900"
              >
                {result.alreadyCheckedIn
                  ? "Already Checked In"
                  : "Check-in Successful!"}
              </h2>

              <p className="text-sm text-slate-500 mt-2">
                {result.alreadyCheckedIn
                  ? "The patient's existing token is shown below."
                  : "The patient has been added to the waiting queue."}
              </p>
            </div>

            {/* Token Card */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#134E4A] to-[#0D9488] rounded-2xl p-6 mt-6 text-center text-white">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/5 rounded-full" />

              <div className="relative">
                <Ticket
                  size={27}
                  className="mx-auto text-teal-200 mb-3"
                />

                <p className="text-xs tracking-widest font-semibold text-teal-100">
                  PATIENT QUEUE TOKEN
                </p>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-7xl font-heading font-extrabold my-3"
                >
                  {String(
                    result.appointment.tokenNumber
                  ).padStart(2, "0")}
                </motion.p>

                <p className="text-xs text-teal-100">
                  {appointment.doctor?.name}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 mt-5 space-y-3">
              <div className="flex items-center gap-3">
                <UserRound
                  size={19}
                  className="text-primary shrink-0"
                />

                <div>
                  <p className="text-xs text-slate-400">
                    Patient
                  </p>
                  <p className="text-sm font-bold text-slate-800">
                    {appointment.patientName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Stethoscope
                  size={19}
                  className="text-primary shrink-0"
                />

                <div>
                  <p className="text-xs text-slate-400">
                    Consulting Doctor
                  </p>
                  <p className="text-sm font-bold text-slate-800">
                    {appointment.doctor?.name}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="w-full bg-primary text-white rounded-xl py-3.5 mt-6 font-bold text-sm hover:bg-primary-dark transition"
            >
              Done
            </button>
          </>
        ) : (
          <>
            {/* Confirmation State */}

            <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mb-5">
              <ClipboardCheck
                size={32}
                className="text-primary"
              />
            </div>

            <h2
              id="check-in-title"
              className="font-heading text-2xl font-extrabold text-slate-900"
            >
              Confirm Patient Check-in
            </h2>

            <p className="text-sm text-slate-500 mt-3 leading-relaxed">
              Confirm that the patient has arrived at the
              clinic. A queue token will be generated
              automatically.
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 mt-5 space-y-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">
                  Patient Name
                </p>

                <p className="text-sm font-bold text-slate-800">
                  {appointment.patientName}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400 mb-1">
                  Consulting Doctor
                </p>

                <p className="text-sm font-bold text-slate-800">
                  {appointment.doctor?.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400 mb-1">
                  Booking Source
                </p>

                <p className="text-sm font-semibold text-slate-700">
                  {appointment.source === "walk_in"
                    ? "Walk-in Patient"
                    : "Online Booking"}
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 bg-red-50 border border-red-100 text-red-600 rounded-xl p-3 mt-4 text-sm"
              >
                <AlertCircle
                  size={18}
                  className="shrink-0"
                />
                {error}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                autoFocus
                disabled={loading}
                onClick={onClose}
                className="flex-1 border border-slate-200 text-slate-600 rounded-xl py-3 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className="flex-1 flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3 text-sm font-bold hover:bg-primary-dark disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                    Processing...
                  </>
                ) : (
                  <>
                    <Ticket size={17} />
                    Confirm Check-in
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default CheckInModal;
