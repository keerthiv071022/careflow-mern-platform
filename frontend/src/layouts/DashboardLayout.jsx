import { useState } from "react";
import DashboardSidebar from "../components/DashboardSidebar";
import DashboardHeader from "../components/DashboardHeader";

const DashboardLayout = ({ children, title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#F5F8FA]">

      {/* Responsive sidebar */}

      <DashboardSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main dashboard area */}

      <div className="min-h-screen min-w-0 lg:ml-64 flex flex-col">

        {/* Dashboard header */}

        <DashboardHeader
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
        />

        {/* Page content */}

        <main className="flex-1 w-full min-w-0 max-w-[1600px] mx-auto px-4 py-5 sm:px-6 lg:px-8 lg:py-8">

          {children}

        </main>

        {/* Footer */}

        <footer className="px-4 py-5 text-center text-xs text-slate-400 leading-relaxed">

          © {new Date().getFullYear()} CareFlow.
          Academic demonstration project.

        </footer>

      </div>

    </div>
  );
};

export default DashboardLayout;