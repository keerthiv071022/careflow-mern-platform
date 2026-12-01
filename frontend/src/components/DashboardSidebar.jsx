import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import {
  HeartPulse,
  LayoutDashboard,
  Stethoscope,
  CalendarDays,
  ListOrdered,
  UserRound,
  LogOut,
  X,
  ClipboardList,
  ChartNoAxesColumn,
  Clock3,
} from "lucide-react";

const navigation = {
  patient: [
    {
      label: "Dashboard",
      path: "/patient/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Find Doctors",
      path: "/doctors",
      icon: Stethoscope,
    },
    {
      label: "My Appointments",
      path: "/patient/appointments",
      icon: CalendarDays,
    },
    {
      label: "My Queue",
      path: "/patient/queue",
      icon: ListOrdered,
    },
    {
      label: "My Profile",
      path: "/patient/profile",
      icon: UserRound,
    },
  ],

  doctor: [
    {
      label: "Dashboard",
      path: "/doctor/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Appointments",
      path: "/doctor/appointments",
      icon: CalendarDays,
    },
    {
      label: "Patient Queue",
      path: "/doctor/queue",
      icon: ListOrdered,
    },
    {
      label: "Availability",
      path: "/doctor/availability",
      icon: Clock3,
    },
  ],

  staff: [
    {
      label: "Dashboard",
      path: "/staff/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Appointments",
      path: "/staff/appointments",
      icon: CalendarDays,
    },
    {
      label: "Walk-in Patients",
      path: "/staff/walk-ins",
      icon: ClipboardList,
    },
    {
      label: "Queue Management",
      path: "/staff/queue",
      icon: ListOrdered,
    },
    {
      label: "Daily Reports",
      path: "/staff/reports",
      icon: ChartNoAxesColumn,
    },
  ],
};

const DashboardSidebar = ({ open, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = navigation[user?.role] || [];

const handleLogout = () => {
  onClose();
  logout();
  navigate("/login", { replace: true });
};

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
        />
      )}

    <aside
  className={`fixed top-0 left-0 z-50 h-dvh w-64 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
    open
      ? "translate-x-0 visible"
      : "-translate-x-full invisible lg:visible"
  }`}
>
        {/* Logo */}

        <div className="h-24 px-5 flex items-center justify-between shrink-0">

          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="bg-primary text-white p-2.5 rounded-xl">
              <HeartPulse size={25} />
            </div>

            <span className="font-heading text-2xl font-extrabold text-primary">
              CareFlow.
            </span>
          </NavLink>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="lg:hidden text-slate-500"
          >
            <X size={22} />
          </button>

        </div>

        {/* Navigation */}

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-5">

          <p className="px-3 mb-5 text-xs font-bold tracking-widest text-slate-400 uppercase">
            Workspace
          </p>

          <nav className="space-y-2">

            {links.map((link) => {
              const Icon = link.icon;

              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? "bg-teal-50 text-primary"
                        : "text-slate-500 hover:bg-slate-50 hover:text-primary"
                    }`
                  }
                >
              <Icon size={20} className="shrink-0" />

<span className="min-w-0">
  {link.label}
</span>
                </NavLink>
              );
            })}

          </nav>

        </div>

        {/* User information */}

        <div className="p-4 border-t border-slate-100 shrink-0">

          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-3">

            <div className="w-10 h-10 rounded-full bg-teal-100 text-primary flex items-center justify-center font-bold shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">

              <p className="text-sm font-bold text-slate-800 truncate">
                {user?.name}
              </p>

              <p className="text-xs text-slate-500 capitalize">
                {user?.role}
              </p>

            </div>

          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 transition cursor-pointer text-sm font-medium"
          >
            <LogOut size={19} />
            Sign out
          </button>

        </div>

      </aside>
    </>
  );
};

export default DashboardSidebar;