import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  Search,
  Stethoscope,
  HeartPulse,
  X,
  AlertCircle,
  RefreshCw,
  LayoutDashboard,
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import DoctorCard from "../components/DoctorCard";
import DoctorSkeleton from "../components/DoctorSkeleton";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const specialties = [
  "All Doctors",
  "General Medicine",
  "Cardiology",
  "Pediatrics",
  "Orthopedics",
  "Dental Care",
  "Dermatology",
];

const Doctors = () => {
  const { user } = useAuth();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const search = searchParams.get("search") || "";

  const specialty =
    searchParams.get("specialty") || "All Doctors";

  const [doctors, setDoctors] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const updateFilter = (key, value) => {
    const params = new URLSearchParams(searchParams);

    if (!value || value === "All Doctors") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    setSearchParams(params, {
      replace: true,
    });
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    const fetchDoctors = async () => {
      try {
        const params = {};

        if (search.trim()) {
          params.search = search.trim();
        }

        if (specialty !== "All Doctors") {
          params.specialty = specialty;
        }

        const response = await api.get("/doctors", {
          params,
          signal: controller.signal,
        });

        setDoctors(response.data.doctors || []);

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
          "Unable to load doctors. Please try again."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchDoctors, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [search, specialty, retry]);

  return (
    <div className="min-h-screen bg-[#F5F8FA]">

      <Navbar />

      {/* Hero section */}

      <section className="relative overflow-hidden bg-gradient-to-br from-teal-950 via-teal-800 to-teal-600 text-white">

        <div className="absolute w-96 h-96 bg-white/5 rounded-full -top-40 -right-20" />

        <div className="absolute w-80 h-80 bg-white/5 rounded-full -bottom-40 left-20" />

        <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-24">

          {user && (
            <Link
              to={`/${user.role}/dashboard`}
              className="inline-flex items-center gap-2 mb-6 text-teal-100 text-sm hover:text-white"
            >
              <LayoutDashboard size={18} />
              Back to my dashboard
            </Link>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl"
          >

            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/10 px-4 py-2 rounded-full text-xs font-semibold tracking-wider">

              <HeartPulse size={17} />

              MEET OUR SPECIALISTS

            </div>

            <h1 className="mt-6 font-heading text-4xl md:text-6xl font-extrabold leading-tight">

              Expert care
              <br />

              <span className="text-teal-300">
                starts here.
              </span>

            </h1>

            <p className="mt-5 text-teal-100 text-lg leading-relaxed max-w-xl">
              Find the right specialist, explore doctor
              profiles and plan your next healthcare visit
              with CareFlow.
            </p>

            {/* Search bar */}

            <div className="mt-9 relative max-w-2xl">

              <Search
                size={24}
                className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search doctors"
                value={search}
                onChange={(e) =>
                  updateFilter("search", e.target.value)
                }
                placeholder="Search by doctor name or specialty..."
                className="w-full bg-white text-slate-800 rounded-2xl py-5 pl-14 pr-14 shadow-xl outline-none focus:ring-4 focus:ring-teal-300/40"
              />

              {search && (
                <button
                  onClick={() =>
                    updateFilter("search", "")
                  }
                  aria-label="Clear search"
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary cursor-pointer"
                >
                  <X size={20} />
                </button>
              )}

            </div>

          </motion.div>

        </div>

      </section>

      {/* Doctor listing */}

      <main className="max-w-7xl mx-auto px-6 py-12">

        {/* Specialty filters */}

        <div className="mb-10">

          <h2 className="font-heading text-lg font-extrabold text-slate-900 mb-5">
            Browse by specialty
          </h2>

          <div className="flex flex-wrap gap-3">

            {specialties.map((item) => (
              <button
                key={item}
                onClick={() =>
                  updateFilter("specialty", item)
                }
                aria-pressed={specialty === item}
                className={`px-5 py-3 rounded-full text-sm font-semibold border transition cursor-pointer ${
                  specialty === item
                    ? "bg-primary text-white border-primary shadow-md"
                    : "bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary"
                }`}
              >
                {item}
              </button>
            ))}

          </div>

        </div>

        {/* Results heading */}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-7">

          <div>

            <h2 className="font-heading text-3xl font-extrabold text-slate-900">
              {specialty === "All Doctors"
                ? "Our specialists"
                : specialty}
            </h2>

            <p className="mt-2 text-sm text-slate-500">

              {loading
                ? "Finding doctors..."
                : error
                ? "Unable to retrieve results"
                : `${doctors.length} doctor${
                    doctors.length !== 1 ? "s" : ""
                  } found`}

            </p>

          </div>

          {(search || specialty !== "All Doctors") && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 text-sm font-semibold text-primary cursor-pointer"
            >
              <X size={17} />
              Clear filters
            </button>
          )}

        </div>

        {/* Loading */}

        {loading ? (

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">

            {Array.from({ length: 6 }).map((_, i) => (
              <DoctorSkeleton key={i} />
            ))}

          </div>

        ) : error ? (

          /* Error state */

          <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center">

            <AlertCircle
              size={45}
              className="mx-auto text-red-400"
            />

            <h3 className="mt-5 text-xl font-bold text-slate-800">
              Something went wrong
            </h3>

            <p className="mt-3 text-slate-500">
              {error}
            </p>

            <button
              onClick={() => setRetry((prev) => prev + 1)}
              className="mt-6 inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl cursor-pointer"
            >
              <RefreshCw size={18} />
              Try again
            </button>

          </div>

        ) : doctors.length === 0 ? (

          /* Empty results */

          <div className="bg-white rounded-3xl border border-slate-100 p-16 text-center">

            <div className="w-24 h-24 bg-teal-50 rounded-full flex items-center justify-center mx-auto text-primary">

              <Stethoscope size={42} />

            </div>

            <h3 className="mt-6 font-heading text-xl font-extrabold text-slate-900">
              No doctors found
            </h3>

            <p className="mt-3 text-slate-500">
              Try a different name or medical specialty.
            </p>

            <button
              onClick={clearFilters}
              className="mt-6 bg-primary text-white px-6 py-3 rounded-xl font-semibold cursor-pointer"
            >
              Show all doctors
            </button>

          </div>

        ) : (

          /* Doctor cards */

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">

            {doctors.map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
              />
            ))}

          </div>

        )}

        <p className="mt-10 text-center text-xs text-slate-400">
          All doctor profiles are fictional and intended
          for academic demonstration purposes.
        </p>

      </main>

      <Footer />

    </div>
  );
};

export default Doctors;