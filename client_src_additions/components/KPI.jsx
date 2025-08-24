export function KPI({ label, value }) {
  return (
    <div className="p-4 rounded-2xl shadow">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}
