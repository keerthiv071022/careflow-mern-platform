const DoctorSkeleton = () => {
  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm animate-pulse">

      <div className="h-64 bg-slate-200" />

      <div className="p-6 space-y-4">

        <div className="h-6 w-28 bg-slate-200 rounded-full" />

        <div className="h-6 w-3/4 bg-slate-200 rounded-lg" />

        <div className="h-4 w-1/2 bg-slate-100 rounded-lg" />

        <div className="h-4 w-full bg-slate-100 rounded-lg" />

        <div className="h-4 w-4/5 bg-slate-100 rounded-lg" />

        <div className="grid grid-cols-2 gap-4 pt-4">

          <div className="h-12 bg-slate-100 rounded-xl" />

          <div className="h-12 bg-slate-100 rounded-xl" />

        </div>

        <div className="h-12 bg-slate-200 rounded-xl" />

      </div>

    </div>
  );
};

export default DoctorSkeleton;