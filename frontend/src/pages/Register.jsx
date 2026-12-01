import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  HeartPulse,
} from "lucide-react";

import toast from "react-hot-toast";

import AuthLayout from "../layouts/AuthLayout";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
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

    if (form.name.trim().length < 2) {
      toast.error("Please enter your full name");
      return;
    }

    if (form.password.length < 8) {
      toast.error(
        "Password must contain at least 8 characters"
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (
      form.phone &&
      !/^\+?[0-9]{10,15}$/.test(form.phone)
    ) {
      toast.error("Enter a valid phone number");
      return;
    }

    try {
      setSubmitting(true);

      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
      });

      toast.success("Welcome to CareFlow!");

      navigate("/patient/dashboard", {
        replace: true,
      });

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    {
      label: "Full name",
      name: "name",
      type: "text",
      placeholder: "Enter your full name",
      icon: UserRound,
      required: true,
      autoComplete: "name",
    },
    {
      label: "Email address",
      name: "email",
      type: "email",
      placeholder: "Enter your email",
      icon: Mail,
      required: true,
      autoComplete: "email",
    },
    {
      label: "Phone number (optional)",
      name: "phone",
      type: "tel",
      placeholder: "Enter your phone number",
      icon: Phone,
      required: false,
      autoComplete: "tel",
    },
    {
      label: "Password",
      name: "password",
      type: showPassword ? "text" : "password",
      placeholder: "Minimum 8 characters",
      icon: LockKeyhole,
      required: true,
      autoComplete: "new-password",
    },
    {
      label: "Confirm password",
      name: "confirmPassword",
      type: showPassword ? "text" : "password",
      placeholder: "Re-enter your password",
      icon: LockKeyhole,
      required: true,
      autoComplete: "new-password",
    },
  ];

  return (
    <AuthLayout>

      <div className="inline-flex items-center gap-2 bg-teal-50 text-primary rounded-full px-4 py-2 text-xs font-semibold mb-5">
        <HeartPulse size={16} />
        Join CareFlow
      </div>

      <h1 className="font-heading text-4xl font-extrabold text-slate-900">
        Create your account
      </h1>

      <p className="mt-3 text-slate-500">
        Take the first step towards simpler healthcare.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-7 space-y-4"
      >

        {fields.map((field) => {

          const Icon = field.icon;

          const isPassword =
            field.name === "password" ||
            field.name === "confirmPassword";

          return (
            <div key={field.name}>

              <label
                htmlFor={`register-${field.name}`}
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                {field.label}
              </label>

              <div className="relative">

                <Icon
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id={`register-${field.name}`}
                  type={field.type}
                  name={field.name}
                  value={form[field.name]}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  required={field.required}
                  autoComplete={field.autoComplete}
                  className={`w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 outline-none focus:border-primary focus:ring-4 focus:ring-teal-100 transition ${
                    isPassword ? "pr-12" : "pr-4"
                  }`}
                />

                {isPassword && (
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary cursor-pointer"
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>
                )}

              </div>

            </div>
          );
        })}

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
              Creating account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight size={20} />
            </>
          )}

        </button>

      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}

        <Link
          to="/login"
          className="font-bold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>

    </AuthLayout>
  );
};

export default Register;