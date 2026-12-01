import { CalendarDays, ArrowRight, BadgeCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const doctors = [
  {
    id: 1,
    name: "Dr. Ananya Menon",
    specialty: "General Medicine",
    experience: "12 years",
    qualification: "MBBS, MD",
    image: "/images/doctor1.jpg",
  },
  {
    id: 2,
    name: "Dr. Arjun Nair",
    specialty: "Cardiology",
    experience: "15 years",
    qualification: "MBBS, DM",
    image: "/images/doctor2.jpg",
  },
  {
    id: 3,
    name: "Dr. Meera Thomas",
    specialty: "Pediatrics",
    experience: "10 years",
    qualification: "MBBS, MD",
    image: "/images/doctor3.jpg",
  },
];

export default function FeaturedDoctors() {
  return (
    <section
      id="doctors"
      className="py-20 bg-slate-50 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-primary text-sm font-bold tracking-widest uppercase">
              Meet Our Specialists
            </span>

            <h2 className="text-3xl md:text-5xl font-extrabold mt-4">
              Care you can
              <span className="text-primary"> trust.</span>
            </h2>

            <p className="text-slate-500 mt-4">
              Dedicated professionals committed to your well-being.
            </p>
          </div>

          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 text-primary font-bold"
          >
            View All Doctors
            <ArrowRight size={20} />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-7">
          {doctors.map((doctor, index) => (
            <motion.article
              key={doctor.id}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.12 }}
              className="group bg-white rounded-3xl overflow-hidden border border-slate-100 hover:shadow-xl transition-all"
            >
              <div className="relative overflow-hidden bg-teal-50">
                <img
                  src={doctor.image}
                  alt={doctor.name}
                  loading="lazy"
                  className="w-full h-72 object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />

                <span className="absolute top-4 left-4 flex items-center gap-1 bg-white/95 text-primary px-3 py-2 rounded-full text-xs font-bold">
                  <BadgeCheck size={16} />
                  Specialist
                </span>
              </div>

              <div className="p-6">
                <h3 className="text-xl font-extrabold">
                  {doctor.name}
                </h3>

                <p className="text-primary font-semibold mt-1">
                  {doctor.specialty}
                </p>

                <div className="flex justify-between text-sm text-slate-500 mt-4">
                  <span>{doctor.qualification}</span>
                  <span>{doctor.experience} experience</span>
                </div>

                <Link
                  to={`/doctors?specialty=${encodeURIComponent(doctor.specialty)}`}
                  className="mt-6 w-full flex justify-center items-center gap-2 border border-primary text-primary rounded-xl py-3 font-semibold hover:bg-primary hover:text-white transition-all"
                >
                  <CalendarDays size={18} />
                  Book Appointment
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}