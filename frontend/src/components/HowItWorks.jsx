import {
  Search,
  CalendarCheck,
  Ticket,
  Stethoscope,
} from "lucide-react";

import { motion } from "framer-motion";

const steps = [
  {
    icon: Search,
    title: "Find a Doctor",
    description: "Explore specialists and choose the right doctor.",
  },
  {
    icon: CalendarCheck,
    title: "Book a Slot",
    description: "Select your preferred available date and time.",
  },
  {
    icon: Ticket,
    title: "Get Your Token",
    description: "Check in at the clinic and track your queue token.",
  },
  {
    icon: Stethoscope,
    title: "Get Consulted",
    description: "Meet your doctor when your token is called.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-20 bg-white scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        <div className="text-center mb-16">
          <span className="text-primary font-bold text-sm tracking-widest uppercase">
            Simple & Convenient
          </span>

          <h2 className="text-3xl md:text-5xl font-extrabold mt-4">
            Healthcare in
            <span className="text-primary"> four easy steps.</span>
          </h2>

          <p className="text-slate-500 mt-5">
            From booking to consultation, we've simplified the journey.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative text-center"
              >
                <div className="relative w-24 h-24 mx-auto bg-teal-50 rounded-3xl flex items-center justify-center text-primary">
                  <Icon size={38} />

                  <span className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold border-4 border-white">
                    {index + 1}
                  </span>
                </div>

                <h3 className="font-extrabold text-xl mt-6">
                  {step.title}
                </h3>

                <p className="text-slate-500 mt-3 leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}