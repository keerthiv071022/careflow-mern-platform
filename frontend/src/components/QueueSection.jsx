import {
  Clock3,
  Ticket,
  CheckCircle2,
  ArrowRight,
  Activity,
  Users,
} from "lucide-react";

import { Link } from "react-router-dom";

export default function QueueSection() {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-teal-950 via-teal-900 to-teal-700 p-8 md:p-14 lg:p-16">

          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative grid lg:grid-cols-2 gap-12 items-center">

            <div className="text-white">
              <span className="inline-flex items-center gap-2 text-teal-200 bg-white/10 px-4 py-2 rounded-full text-sm">
                <Activity size={17} />
                Smart Queue Management
              </span>

              <h2 className="text-4xl md:text-5xl font-extrabold leading-tight mt-6">
                Your time matters.
                <span className="block text-teal-300">
                  Wait smarter.
                </span>
              </h2>

              <p className="text-teal-100/80 leading-relaxed mt-6">
                No more uncertainty in crowded waiting rooms.
                Track your queue position and stay informed
                about your consultation.
              </p>

              <div className="space-y-4 mt-7">
                {[
                  "Digital token after check-in",
                  "Automatic queue status updates",
                  "Clear visibility of your queue position",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <CheckCircle2
                      size={20}
                      className="text-teal-300"
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <Link
                to="/login"
                className="inline-flex items-center gap-3 bg-white text-teal-900 font-bold rounded-xl px-6 py-4 mt-8 hover:bg-teal-50 transition-all"
              >
                Track My Appointment
                <ArrowRight size={18} />
              </Link>
            </div>

            {/* Illustrative queue card */}
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-2xl">

              <div className="flex justify-between items-center gap-3">
                <div>
                  <p className="text-slate-400 text-sm">
                    Queue Preview
                  </p>
                  <h3 className="font-extrabold text-xl mt-1">
                    General Medicine
                  </h3>
                </div>

                <span className="bg-emerald-50 text-emerald-700 text-xs px-3 py-2 rounded-full font-bold">
                  Demo
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-7">
                <div className="bg-teal-50 rounded-2xl p-5 text-center">
                  <Activity
                    className="mx-auto text-primary mb-2"
                    size={22}
                  />
                  <p className="text-sm text-slate-500">
                    Now Serving
                  </p>
                  <p className="text-4xl font-extrabold text-primary mt-2">
                    08
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-5 text-center">
                  <Ticket
                    className="mx-auto text-slate-500 mb-2"
                    size={22}
                  />
                  <p className="text-sm text-slate-500">
                    Your Token
                  </p>
                  <p className="text-4xl font-extrabold mt-2">
                    12
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6 p-4 rounded-xl border border-slate-100">
                <Users size={23} className="text-primary" />

                <div>
                  <p className="font-bold text-sm">
                    3 patients ahead
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Please wait for your turn
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-slate-400 text-xs mt-5">
                <Clock3 size={15} />
                Illustrative queue status
              </div>

            </div>
          </div>
        </div>
      </div>
    </section>
  );
}