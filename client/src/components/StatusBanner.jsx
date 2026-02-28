import { CheckCircle2, XCircle } from "lucide-react";

export default function StatusBanner({ connected = false, redisStatus = "DOWN" }) {
  const isUp = connected && redisStatus === "UP";

  return (
    <div
      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium mb-6
        ${isUp ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}
    >
      {isUp ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
      <span>
        {connected ? "Connected to backend API" : "Disconnected from backend API"}
      </span>
      <span
        className={`ml-1 px-2 py-0.5 rounded text-xs font-semibold
          ${redisStatus === "UP" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
      >
        Redis: {redisStatus}
      </span>
    </div>
  );
}
