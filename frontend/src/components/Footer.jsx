import {
  HeartPulse,
  ShieldCheck,
  Clock3,
} from "lucide-react";

import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 pt-16 pb-8">

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">

          <div>
            <Link to="/" className="flex items-center gap-3">
              <div className="bg-primary text-white p-2.5 rounded-xl">
                <HeartPulse size={27} />
              </div>

              <h2 className="text-2xl text-white font-extrabold">
                Care<span className="text-teal-400">Flow.</span>
              </h2>
            </Link>

            <p className="mt-5 text-sm leading-relaxed">
              Simplifying healthcare through smarter appointment
              booking and efficient patient queue management.
            </p>
          </div>

          <div>
            <h3 className="text-white font-bold mb-5">
              Quick Links
            </h3>

            <div className="space-y-3 text-sm">
              <a href="/#home" className="block hover:text-teal-400">
                Home
              </a>
              <a href="/#services" className="block hover:text-teal-400">
                Services
              </a>
              <Link to="/doctors" className="block hover:text-teal-400">
                Our Doctors
              </Link>
              <a href="/#how-it-works" className="block hover:text-teal-400">
                How It Works
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold mb-5">
              Patient Resources
            </h3>

            <div className="space-y-3 text-sm">
              <Link to="/register" className="block hover:text-teal-400">
                Create Account
              </Link>
              <Link to="/login" className="block hover:text-teal-400">
                Patient Login
              </Link>
              <Link to="/doctors" className="block hover:text-teal-400">
                Book Appointment
              </Link>
              <Link to="/login" className="block hover:text-teal-400">
                Track Queue
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold mb-5">
              Why CareFlow?
            </h3>

            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <ShieldCheck size={20} className="text-teal-400" />
                Secure appointment management
              </div>

              <div className="flex items-center gap-3">
                <Clock3 size={20} className="text-teal-400" />
                Convenient queue tracking
              </div>

              <p className="text-xs leading-relaxed">
                CareFlow is a demonstration healthcare management
                platform using fictional clinic data.
              </p>
            </div>
          </div>

        </div>

        <div className="border-t border-slate-800 mt-12 pt-7 flex flex-col sm:flex-row justify-between gap-3 text-sm">
          <p>
            © {new Date().getFullYear()} CareFlow.
            All rights reserved.
          </p>

          <p>
            Designed for better healthcare experiences.
          </p>
        </div>

      </div>
    </footer>
  );
}