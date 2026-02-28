export default function StatCard({ label, value, valueColor = "text-gray-900", icon: Icon, iconBg = "bg-blue-50", iconColor = "text-blue-500" }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center justify-between shadow-sm">
      <div>
        <p className="text-xs text-gray-500 font-medium mb-1">{label}</p>
        <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
      </div>
      {Icon && (
        <div className={`w-10 h-10 rounded-full ${iconBg} flex items-center justify-center`}>
          <Icon size={18} className={iconColor} />
        </div>
      )}
    </div>
  );
}
