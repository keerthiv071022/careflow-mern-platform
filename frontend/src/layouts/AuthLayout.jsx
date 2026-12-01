import { Link } from "react-router-dom";

import {
  HeartPulse,
  ArrowLeft,
  ShieldCheck,
  CalendarCheck,
  Clock3,
} from "lucide-react";

import { motion } from "framer-motion";

const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-white grid lg:grid-cols-2">

      {/* Left branding panel */}

      <div className="hidden lg:flex relative min-h-screen flex-col overflow-hidden bg-gradient-to-br from-teal-950 via-teal-800 to-teal-600 p-12 xl:p-16">

        <div className="absolute w-96 h-96 rounded-full bg-white/5 -top-40 -right-32" />

        <div className="absolute w-96 h-96 rounded-full bg-teal-400/10 -bottom-32 -left-32" />

        <Link
          to="/"
          className="relative z-10 flex items-center gap-3 text-white"
        >
          <div className="bg-white/15 p-3 rounded-2xl">
            <HeartPulse size={30} />
          </div>

          <span className="font-heading text-3xl font-extrabold">
            CareFlow.
          </span>
        </Link>

        <div className="relative z-10 flex-1 flex flex-col justify-center py-10">

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >

            <div className="relative rounded-[32px] overflow-hidden shadow-2xl mb-8">

              <img
                src="/images/auth-doctor.jpg"
                alt="Healthcare professional"
                className="w-full h-64 xl:h-80 object-cover"
              />

              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/95 backdrop-blur p-4 flex items-center gap-3">

                <div className="bg-teal-100 text-teal-700 p-3 rounded-xl">
                  <ShieldCheck size={24} />
                </div>

                <div>
                  <h4 className="font-bold text-slate-800">
                    Simplified healthcare
                  </h4>

                  <p className="text-sm text-slate-500">
                    Manage appointments in one place
                  </p>
                </div>

              </div>

            </div>

            <h1 className="text-white font-heading text-4xl xl:text-5xl font-extrabold leading-tight">
              Your health.
              <br />
              Your time.
              <br />
              <span className="text-teal-300">
                Our priority.
              </span>
            </h1>

            <p className="mt-5 text-teal-100 leading-relaxed max-w-md">
              Experience a smarter way to book appointments,
              manage your visits and spend less time waiting.
            </p>

            <div className="mt-8 flex flex-wrap gap-6 text-teal-100 text-sm">

              <div className="flex items-center gap-2">
                <CalendarCheck size={20} />
                Easy booking
              </div>

              <div className="flex items-center gap-2">
                <Clock3 size={20} />
                Smart queues
              </div>

            </div>

          </motion.div>

        </div>

        <p className="relative z-10 text-teal-200 text-sm">
          © {new Date().getFullYear()} CareFlow.
          Healthcare simplified.
        </p>

      </div>

      {/* Right form panel */}

      <div className="flex flex-col min-h-screen px-6 sm:px-12 py-8 lg:px-16 xl:px-24">

        <Link
          to="/"
          className="lg:hidden flex items-center gap-2 text-primary font-heading font-extrabold text-2xl mb-8"
        >
          <HeartPulse size={30} />
          CareFlow.
        </Link>

        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-primary transition w-fit"
        >
          <ArrowLeft size={17} />
          Back to home
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex-1 flex items-center justify-center py-10"
        >
          <div className="w-full max-w-md">
            {children}
          </div>
        </motion.div>

        <p className="text-center text-xs text-slate-400">
          CareFlow — Academic demonstration project
        </p>

      </div>

    </div>
  );
};

export default AuthLayout;