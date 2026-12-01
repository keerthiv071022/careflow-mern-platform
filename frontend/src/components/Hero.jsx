import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  ShieldCheck,
  HeartPulse,
  CheckCircle2,
} from "lucide-react";

export default function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-white to-emerald-50 scroll-mt-24"
    >
      {/* Decorative background */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-teal-200/30 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24 grid lg:grid-cols-2 gap-14 items-center">

        {/* Left content */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="inline-flex items-center gap-2 bg-teal-100 text-primary px-4 py-2 rounded-full text-xs font-bold tracking-wide mb-7">
            <HeartPulse size={17} />
            YOUR HEALTH, OUR PRIORITY
          </div>

          <h1 className="text-5xl md:text-6xl xl:text-7xl font-extrabold leading-[1.12] tracking-tight text-slate-900">
            Better healthcare.
            <span className="block text-primary mt-2">
              Less waiting.
            </span>
          </h1>

          <p className="mt-7 text-lg text-slate-500 leading-relaxed max-w-xl">
            Experience a smarter way to access healthcare.
            Book appointments, connect with doctors and track
            your queue — all from one seamless platform.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-9">
            <Link
              to="/doctors"
              className="flex justify-center items-center gap-3 bg-primary text-white px-7 py-4 rounded-xl font-semibold shadow-lg shadow-teal-700/20 hover:bg-primary-dark hover:-translate-y-1 transition-all"
            >
              <CalendarDays size={20} />
              Book Appointment
              <ArrowRight size={18} />
            </Link>

            <a
              href="/#how-it-works"
              className="flex items-center justify-center gap-2 border border-slate-200 bg-white px-7 py-4 rounded-xl font-semibold hover:border-primary hover:text-primary transition-all"
            >
              How It Works
            </a>
          </div>

          {/* Feature highlights */}
          <div className="flex flex-wrap gap-x-6 gap-y-4 mt-10 text-sm text-slate-600">
            <span className="flex items-center gap-2">
              <ShieldCheck size={19} className="text-primary" />
              Secure Booking
            </span>

            <span className="flex items-center gap-2">
              <Clock3 size={19} className="text-primary" />
              Live Queue Tracking
            </span>

            <span className="flex items-center gap-2">
              <CheckCircle2 size={19} className="text-primary" />
              Easy Check-in
            </span>
          </div>
        </motion.div>

        {/* Right image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="relative max-w-xl mx-auto w-full"
        >
          <div className="absolute inset-5 bg-teal-200 rounded-[3rem] rotate-3" />

          <div className="relative bg-teal-100 rounded-[2.5rem] overflow-hidden">
            <img
              src="/images/hero-doctor.jpg"
              alt="Healthcare professional at CareFlow"
              className="w-full h-[420px] lg:h-[540px] object-cover object-center"
            />
          </div>

          {/* Floating appointment card */}
          <div className="absolute -left-3 lg:-left-8 top-12 bg-white rounded-2xl shadow-xl p-4 flex items-center gap-3 border border-slate-100">
            <div className="bg-teal-100 text-primary p-3 rounded-xl">
              <CalendarDays size={24} />
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Appointment
              </p>
              <p className="font-bold text-sm">
                Easy Online Booking
              </p>
            </div>
          </div>

          {/* Floating queue card */}
          <div className="absolute -right-2 lg:-right-6 bottom-10 bg-white rounded-2xl shadow-xl p-4 flex items-center gap-3 border border-slate-100">
            <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl">
              <Clock3 size={24} />
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Smart Queue
              </p>
              <p className="font-bold text-sm">
                Track Your Turn
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}