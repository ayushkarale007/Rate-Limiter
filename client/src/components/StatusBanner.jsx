import { CheckCircle2, XCircle } from "lucide-react";

export default function StatusBanner({ connected = false }) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium mb-6
        ${connected ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}
    >
      {connected ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
      <span>
        {connected
          ? "Connected to backend"
          : "Disconnected — is the backend running?"}
      </span>
      <span
        className={`ml-1 px-2 py-0.5 rounded text-xs font-semibold
          ${connected ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
      >
        {connected ? "In-Memory" : "Offline"}
      </span>
    </div>
  );
}
