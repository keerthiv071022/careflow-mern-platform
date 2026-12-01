import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import toast from "react-hot-toast";

import AuthLayout from "../layouts/AuthLayout";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.email.trim() || !form.password) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      setSubmitting(true);

      const user = await login(form);

      toast.success(`Welcome back, ${user.name}!`);

      navigate(`/${user.role}/dashboard`, {
        replace: true,
      });

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>

      <div className="inline-flex items-center gap-2 bg-teal-50 text-primary rounded-full px-4 py-2 text-xs font-semibold mb-6">
        <ShieldCheck size={16} />
        Secure account access
      </div>

      <h1 className="font-heading text-4xl font-extrabold text-slate-900">
        Welcome back!
      </h1>

      <p className="mt-3 text-slate-500">
        Sign in to continue your healthcare journey.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-9 space-y-6"
      >

        {/* Email */}

        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-semibold text-slate-700 mb-2"
          >
            Email address
          </label>

          <div className="relative">

            <Mail
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              id="login-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 outline-none focus:border-primary focus:ring-4 focus:ring-teal-100 transition"
            />

          </div>
        </div>

        {/* Password */}

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-slate-700 mb-2"
          >
            Password
          </label>

          <div className="relative">

            <LockKeyhole
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-12 outline-none focus:border-primary focus:ring-4 focus:ring-teal-100 transition"
            />

            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() =>
                setShowPassword(!showPassword)
              }
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary cursor-pointer"
            >
              {showPassword
                ? <EyeOff size={20} />
                : <Eye size={20} />}
            </button>

          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-teal-700/20 transition disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <LoaderCircle
                size={20}
                className="animate-spin"
              />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight size={20} />
            </>
          )}
        </button>

      </form>

      <div className="mt-8 text-center text-sm text-slate-500">
        Don't have an account?{" "}

        <Link
          to="/register"
          className="font-bold text-primary hover:underline"
        >
          Create account
        </Link>
      </div>

      <div className="mt-8 border border-slate-200 rounded-2xl p-4 bg-slate-50">
        <p className="text-xs text-slate-500 text-center leading-relaxed">
          Patients, doctors and clinic staff can sign in
          using their registered credentials.
        </p>
      </div>

    </AuthLayout>
  );
};

export default Login;