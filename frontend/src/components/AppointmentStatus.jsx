const statusConfig = {
  booked: {
    label: "Booked",
    style: "bg-blue-50 text-blue-700",
  },

  checked_in: {
    label: "Checked In",
    style: "bg-amber-50 text-amber-700",
  },

  in_consultation: {
    label: "In Consultation",
    style: "bg-purple-50 text-purple-700",
  },

  completed: {
    label: "Completed",
    style: "bg-green-50 text-green-700",
  },

  cancelled: {
    label: "Cancelled",
    style: "bg-red-50 text-red-700",
  },

  no_show: {
    label: "No Show",
    style: "bg-slate-100 text-slate-600",
  },
};

const AppointmentStatus = ({ status }) => {
  const config = statusConfig[status] || {
    label: status || "Unknown",
    style: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${config.style}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />

      {config.label}
    </span>
  );
};

export default AppointmentStatus;