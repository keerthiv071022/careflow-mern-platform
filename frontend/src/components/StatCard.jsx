import { motion } from "framer-motion";

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "teal",
}) => {
  const colors = {
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-shadow"
    >

      <div className="flex justify-between items-start">

        <div
          className={`p-3 rounded-xl ${colors[color] || colors.teal}`}
        >
          <Icon size={24} />
        </div>

      </div>

      <p className="mt-5 text-sm text-slate-500 font-medium">
        {title}
      </p>

      <h2 className="mt-2 text-3xl font-heading font-extrabold text-slate-900">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-400">
        {subtitle}
      </p>

    </motion.div>
  );
};

export default StatCard;