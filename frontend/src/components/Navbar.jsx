import { useState } from "react";
import { Link } from "react-router-dom";

import {
  HeartPulse,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const navLinks = [
  { name: "Home", href: "/#home" },
  { name: "Services", href: "/#services" },
  { name: "Our Doctors", href: "/#doctors" },
  { name: "How It Works", href: "/#how-it-works" },
];

export default function Navbar() {
  const { user, loading } = useAuth();

  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-100">

      <nav className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between">

        {/* Logo */}

        <Link
          to="/"
          onClick={() => setIsOpen(false)}
          className="flex items-center gap-3"
        >

          <div className="bg-primary text-white p-2.5 rounded-xl shadow-lg shadow-teal-900/10">

            <HeartPulse size={27} />

          </div>

          <div>

            <h1 className="text-2xl font-extrabold tracking-tight">
              Care<span className="text-primary">Flow.</span>
            </h1>

            <p className="text-[10px] text-slate-500 tracking-widest uppercase">
              Healthcare Simplified
            </p>

          </div>

        </Link>

        {/* Desktop navigation */}

        <div className="hidden lg:flex items-center gap-8">

          {navLinks.map((link) => (

            <a
              key={link.name}
              href={link.href}
              className="text-sm font-semibold text-slate-600 hover:text-primary transition-colors"
            >
              {link.name}
            </a>

          ))}

        </div>

        {/* Desktop buttons */}

        <div className="hidden lg:flex items-center gap-4">

          {!loading && (
            user ? (

              <Link
                to={`/${user.role}/dashboard`}
                className="flex items-center gap-2 bg-primary text-white px-5 py-3 rounded-xl font-semibold hover:bg-primary-dark transition-all"
              >

                My Dashboard

                <ArrowUpRight size={17} />

              </Link>

            ) : (

              <>

                <Link
                  to="/login"
                  className="font-semibold text-slate-700 hover:text-primary"
                >
                  Log in
                </Link>

                <Link
                  to="/register"
                  className="flex items-center gap-2 bg-primary text-white px-5 py-3 rounded-xl font-semibold hover:bg-primary-dark transition-all"
                >

                  Get Started

                  <ArrowUpRight size={17} />

                </Link>

              </>

            )
          )}

        </div>

        {/* Mobile menu button */}

        <button
          className="lg:hidden p-2 text-primary"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle navigation"
          aria-expanded={isOpen}
        >

          {isOpen ? <X size={28} /> : <Menu size={28} />}

        </button>

      </nav>

      {/* Mobile navigation */}

      {isOpen && (

        <div className="lg:hidden bg-white border-t border-slate-100 px-6 py-6 space-y-5 shadow-lg">

          {navLinks.map((link) => (

            <a
              key={link.name}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className="block font-semibold text-slate-600 hover:text-primary"
            >
              {link.name}
            </a>

          ))}

          {/* Mobile authentication buttons */}

          {!loading && (
            user ? (

              <Link
                to={`/${user.role}/dashboard`}
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary-dark transition-all"
              >

                My Dashboard

                <ArrowUpRight size={17} />

              </Link>

            ) : (

              <>

                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="block font-semibold text-slate-700 hover:text-primary"
                >
                  Log in
                </Link>

                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary-dark transition-all"
                >

                  Get Started

                  <ArrowUpRight size={17} />

                </Link>

              </>

            )
          )}

        </div>

      )}

    </header>
  );
}