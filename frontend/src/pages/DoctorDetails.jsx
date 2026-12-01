import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import AppointmentBooking from "../components/AppointmentBooking";

import {
  ArrowLeft,
  Stethoscope,
  BriefcaseMedical,
  GraduationCap,
  Clock3,
  CalendarDays,
  LoaderCircle,
  AlertCircle,
  HeartPulse,
  ShieldCheck,
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const DoctorDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchDoctor = async () => {
      try {
        setLoading(true);
        setError("");
        setDoctor(null);

        const response = await api.get(
          `/doctors/${id}`,
          {
            signal: controller.signal,
          }
        );

        setDoctor(response.data.doctor);

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
          "Unable to load doctor profile."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDoctor();

    return () => controller.abort();

  }, [id]);

  return (
    <div className="min-h-screen bg-[#F5F8FA]">

      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-10">

        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 text-primary font-semibold text-sm mb-7"
        >
          <ArrowLeft size={19} />
          Back to doctors
        </Link>

        {loading ? (

          <div className="min-h-[50vh] flex flex-col items-center justify-center">

            <LoaderCircle
              size={42}
              className="animate-spin text-primary"
            />

            <p className="mt-4 text-slate-500">
              Loading doctor profile...
            </p>

          </div>

        ) : error || !doctor ? (

          <div className="bg-white rounded-3xl p-14 text-center">

            <AlertCircle
              size={45}
              className="mx-auto text-red-400"
            />

            <h2 className="mt-5 text-xl font-bold">
              Doctor profile unavailable
            </h2>

            <p className="mt-3 text-slate-500">
              {error || "Doctor not found"}
            </p>

            <Link
              to="/doctors"
              className="inline-block mt-6 bg-primary text-white px-6 py-3 rounded-xl"
            >
              Browse doctors
            </Link>

          </div>

        ) : (

          <>

            {/* Profile banner */}

            <motion.section
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm"
            >

              <div className="h-28 md:h-40 bg-gradient-to-r from-teal-950 via-teal-700 to-teal-500" />

              <div className="px-6 md:px-10 pb-10">

                <div className="flex flex-col md:flex-row items-start md:items-end gap-6">

                  <img
                    src={doctor.image || "/images/hero-doctor.jpg"}
                    alt={doctor.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src =
                        "/images/hero-doctor.jpg";
                    }}
                    className="relative -mt-16 w-40 h-44 md:w-48 md:h-52 object-cover object-top rounded-3xl border-4 border-white shadow-xl"
                  />

                  <div className="flex-1">

                    <span className="inline-flex items-center gap-2 bg-teal-50 text-primary px-4 py-2 rounded-full text-xs font-bold">

                      <Stethoscope size={16} />

                      {doctor.specialty}

                    </span>

                    <h1 className="mt-4 font-heading text-3xl md:text-4xl font-extrabold text-slate-900">
                      {doctor.name}
                    </h1>

                    <p className="mt-2 text-slate-500">
                      {doctor.qualification}
                    </p>

                  </div>

                </div>

                {/* Information cards */}

                <div className="mt-9 grid grid-cols-1 sm:grid-cols-3 gap-4">

                  {[
                    {
                      icon: BriefcaseMedical,
                      label: "Experience",
                      value: `${doctor.experience} years`,
                    },
                    {
                      icon: GraduationCap,
                      label: "Qualification",
                      value: doctor.qualification,
                    },
                    {
                      icon: Clock3,
                      label: "Consultation duration",
                      value: `${doctor.consultationMinutes} minutes`,
                    },
                  ].map((item) => {

                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className="bg-slate-50 rounded-2xl p-5 flex items-center gap-4"
                      >

                        <div className="bg-white text-primary p-3 rounded-xl shadow-sm">
                          <Icon size={24} />
                        </div>

                        <div>

                          <p className="text-xs text-slate-500">
                            {item.label}
                          </p>

                          <p className="mt-1 font-bold text-slate-800">
                            {item.value}
                          </p>

                        </div>

                      </div>
                    );
                  })}

                </div>

              </div>

            </motion.section>

            {/* About and booking */}

            <section className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-7">

              <div className="lg:col-span-2 space-y-6">

                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-7">

                  <div className="flex items-center gap-3">

                    <HeartPulse
                      size={26}
                      className="text-primary"
                    />

                    <h2 className="font-heading text-xl font-extrabold text-slate-900">
                      About the doctor
                    </h2>

                  </div>

                  <p className="mt-5 text-slate-600 leading-relaxed">
                    {doctor.bio ||
                      "Doctor introduction coming soon."}
                  </p>

                </div>

                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-7">

                  <h2 className="font-heading text-xl font-extrabold text-slate-900">
                    Specialization
                  </h2>

                  <div className="mt-5 inline-flex items-center gap-3 bg-teal-50 text-primary rounded-xl px-5 py-3">

                    <Stethoscope size={22} />

                    <span className="font-semibold">
                      {doctor.specialty}
                    </span>

                  </div>

                </div>

              </div>

              {/* Booking card */}
{/* Booking card */}

<AppointmentBooking
  key={doctor.id}
  doctor={doctor}
/>

            </section>

            <div className="mt-8 bg-teal-50 border border-teal-100 rounded-2xl p-5 flex items-start gap-3">

              <ShieldCheck
                size={24}
                className="text-primary shrink-0"
              />

              <p className="text-sm text-teal-700">
                This doctor profile is fictional and created
                for the CareFlow academic demonstration.
              </p>

            </div>

          </>

        )}

      </main>

      <Footer />

    </div>
  );
};

export default DoctorDetails;