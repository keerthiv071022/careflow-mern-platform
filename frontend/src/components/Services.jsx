import {
  Stethoscope,
  HeartPulse,
  Baby,
  Bone,
  Smile,
  ScanFace,
  ArrowUpRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const services = [
  {
    title: "General Medicine",
    description: "Comprehensive care for your everyday health needs.",
    icon: Stethoscope,
    color: "bg-teal-50 text-teal-700",
  },
  {
    title: "Cardiology",
    description: "Specialized care for a healthier heart.",
    icon: HeartPulse,
    color: "bg-rose-50 text-rose-600",
  },
  {
    title: "Pediatrics",
    description: "Compassionate healthcare for your little ones.",
    icon: Baby,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Orthopedics",
    description: "Expert care for bones, joints and mobility.",
    icon: Bone,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "Dental Care",
    description: "Professional dental care for a confident smile.",
    icon: Smile,
    color: "bg-purple-50 text-purple-600",
  },
  {
    title: "Dermatology",
    description: "Personalized treatment for skin and hair health.",
    icon: ScanFace,
    color: "bg-emerald-50 text-emerald-600",
  },
];

export default function Services() {
  return (
    <section
      id="services"
      className="py-20 bg-white scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-primary text-sm font-bold tracking-widest uppercase">
            Our Specialties
          </span>

          <h2 className="text-3xl md:text-5xl font-extrabold mt-4">
            Expert care for
            <span className="text-primary"> every need.</span>
          </h2>

          <p className="text-slate-500 mt-5 leading-relaxed">
            Find the right specialist and take the next step
            towards better health with CareFlow.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, index) => {
            const Icon = service.icon;

            return (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                className="group p-7 rounded-3xl border border-slate-200 bg-white hover:border-teal-300 hover:shadow-xl hover:shadow-teal-900/5 hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center ${service.color}`}
                >
                  <Icon size={30} />
                </div>

                <h3 className="text-xl font-bold mt-6">
                  {service.title}
                </h3>

                <p className="text-slate-500 mt-3 leading-relaxed">
                  {service.description}
                </p>

                <Link
                  to={`/doctors?specialty=${encodeURIComponent(service.title)}`}
                  className="inline-flex items-center gap-2 text-primary font-semibold text-sm mt-6"
                >
                  Find a Specialist
                  <ArrowUpRight
                    size={17}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}