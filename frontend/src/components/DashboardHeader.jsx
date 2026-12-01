import {
  Menu,
  CalendarDays,
  UserRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const DashboardHeader = ({ title, onMenuClick }) => {
  const { user } = useAuth();

  const today = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }
  );

  return (
    <header className="sticky top-0 z-30 w-full min-w-0 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-5 lg:px-8 py-4">

      <div className="flex items-center justify-between gap-2 sm:gap-4">

        {/* Left section */}

        <div className="flex flex-1 min-w-0 items-center gap-2 sm:gap-4">

          {/* Mobile menu button */}

          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="lg:hidden shrink-0 p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
          >
            <Menu size={24} />
          </button>

          {/* Page title */}

          <div className="min-w-0">

            <h1 className="font-heading text-base sm:text-xl lg:text-2xl font-extrabold text-slate-900 break-words">
              {title}
            </h1>

            <p className="hidden sm:block text-sm text-slate-400 mt-1">
              Your CareFlow workspace
            </p>

          </div>

        </div>

        {/* Right section */}

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">

          {/* Current date */}

          <div className="hidden xl:flex items-center gap-2 text-sm text-slate-500 whitespace-nowrap">

            <CalendarDays
              size={18}
              className="shrink-0"
            />

            {today}

          </div>

          {/* User avatar */}

          <div className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center text-primary">

            <UserRound size={20} />

          </div>

          {/* User information */}

          <div className="hidden xl:block min-w-0 max-w-[150px]">

            <p className="text-sm font-bold text-slate-800 truncate">
              {user?.name}
            </p>

            <p className="text-xs text-slate-400 capitalize">
              {user?.role}
            </p>

          </div>

        </div>

      </div>

    </header>
  );
};

export default DashboardHeader;