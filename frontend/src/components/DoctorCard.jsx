import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  Stethoscope,
  BriefcaseMedical,
  Clock3,
  ArrowRight,
} from "lucide-react";

const DoctorCard = ({ doctor }) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="group bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl transition-shadow"
    >

      {/* Doctor image */}

      <div className="relative h-64 overflow-hidden bg-teal-50">

        <img
          src={doctor.image || "/images/hero-doctor.jpg"}
          alt={doctor.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src =
              "/images/hero-doctor.jpg";
          }}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
        />

        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur px-3 py-2 rounded-full flex items-center gap-2 text-xs font-semibold text-primary">

          <Stethoscope size={15} />

          Clinic Specialist

        </div>

      </div>

      {/* Doctor information */}

      <div className="p-6">

        <span className="inline-block text-xs font-bold text-primary bg-teal-50 px-3 py-1.5 rounded-full">
          {doctor.specialty}
        </span>

        <h2 className="mt-4 font-heading text-xl font-extrabold text-slate-900">
          {doctor.name}
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {doctor.qualification}
        </p>

        <p className="mt-4 text-sm text-slate-500 leading-relaxed line-clamp-2">
          {doctor.bio}
        </p>

        <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-2 gap-3">

          <div className="flex items-center gap-2">

            <div className="p-2 bg-teal-50 rounded-lg text-primary">
              <BriefcaseMedical size={18} />
            </div>

            <div>

              <p className="text-sm font-bold text-slate-800">
                {doctor.experience} years
              </p>

              <p className="text-xs text-slate-400">
                Experience
              </p>

            </div>

          </div>

          <div className="flex items-center gap-2">

            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
              <Clock3 size={18} />
            </div>

            <div>

              <p className="text-sm font-bold text-slate-800">
                {doctor.consultationMinutes} min
              </p>

              <p className="text-xs text-slate-400">
                Consultation
              </p>

            </div>

          </div>

        </div>

        <Link
          to={`/doctors/${doctor.id}`}
          className="mt-6 w-full flex items-center justify-center gap-2 bg-primary text-white font-semibold rounded-xl py-3.5 hover:bg-primary-dark transition"
        >
          View Profile
          <ArrowRight size={18} />
        </Link>

      </div>

    </motion.article>
  );
};

export default DoctorCard;