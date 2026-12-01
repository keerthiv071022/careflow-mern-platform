import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";

const PatientProfile = () => {
  const { user } = useAuth();

  const details = [
    {
      label: "Full name",
      value: user?.name,
      icon: UserRound,
    },
    {
      label: "Email address",
      value: user?.email,
      icon: Mail,
    },
    {
      label: "Phone number",
      value: user?.phone || "Not provided",
      icon: Phone,
    },
    {
      label: "Account role",
      value: "Patient",
      icon: ShieldCheck,
    },
  ];

  return (
    <DashboardLayout title="My Profile">

      <div className="max-w-4xl mx-auto">

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">

          <div className="h-36 bg-gradient-to-r from-teal-900 to-teal-500" />

          <div className="px-7 md:px-10 pb-10">

            <div className="-mt-12 relative w-24 h-24 bg-teal-100 border-4 border-white rounded-full flex items-center justify-center text-primary text-4xl font-heading font-extrabold shadow-md">

              {user?.name?.charAt(0).toUpperCase()}

            </div>

            <h2 className="mt-5 font-heading text-3xl font-extrabold text-slate-900">
              {user?.name}
            </h2>

            <p className="mt-2 text-slate-500">
              CareFlow patient account
            </p>

            <div className="mt-8 border-t border-slate-100 pt-8">

              <h3 className="font-heading text-xl font-bold text-slate-900 mb-6">
                Personal information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {details.map((detail) => {

                  const Icon = detail.icon;

                  return (
                    <div
                      key={detail.label}
                      className="bg-slate-50 border border-slate-100 rounded-2xl p-5 flex items-center gap-4"
                    >

                      <div className="bg-white rounded-xl p-3 text-primary">
                        <Icon size={22} />
                      </div>

                      <div className="min-w-0">

                        <p className="text-xs text-slate-500">
                          {detail.label}
                        </p>

                        <p className="mt-1 font-semibold text-slate-800 break-all">
                          {detail.value}
                        </p>

                      </div>

                    </div>
                  );
                })}

              </div>

            </div>

            <div className="mt-8 bg-teal-50 rounded-xl p-4 text-sm text-teal-700">

              Your account information is currently read-only.

            </div>

          </div>

        </div>

      </div>

    </DashboardLayout>
  );
};

export default PatientProfile;