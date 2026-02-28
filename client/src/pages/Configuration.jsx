import { useState, useEffect } from "react";
import { Save, RotateCcw, CheckCircle2 } from "lucide-react";

const API_BASE = "http://localhost:3001/api";

const ALGORITHM_OPTIONS = ["Token Bucket"];

export default function Configuration() {
  const [form, setForm] = useState({
    capacity: 10,
    refillRate: 0.1667,
    timeFrameSec: 60,
    algorithm: "Token Bucket",
    staleTTL: 120,
  });
  const [original, setOriginal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [loading, setLoading] = useState(true);

  // Fetch current config on mount
  useEffect(() => {
    fetch(`${API_BASE}/config`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config) {
          setForm(data.config);
          setOriginal(data.config);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const hasChanges =
    original && JSON.stringify(form) !== JSON.stringify(original);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch(`${API_BASE}/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setSaveMsg("Configuration saved! All buckets have been reset.");
        setOriginal(data.config);
        setForm(data.config);
      } else {
        setSaveMsg("Failed to save configuration.");
      }
    } catch {
      setSaveMsg("Network error — is the backend running?");
    }
    setSaving(false);
    setTimeout(() => setSaveMsg(""), 4000);
  };

  const handleReset = () => {
    if (original) setForm({ ...original });
  };

  // Computed display values
  const tokensPerMinute = (form.refillRate * 60).toFixed(1);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        Loading configuration…
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Configuration</h1>
      <p className="text-sm text-gray-500 mb-8">
        Adjust rate limiter settings — changes take effect immediately
      </p>

      {/* Main Config Card */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-6">
        <h2 className="text-base font-semibold text-gray-900 mb-6">
          Rate Limiter Settings
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {/* Bucket Size (Capacity) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Bucket Size (Max Tokens)
            </label>
            <input
              type="number"
              min={1}
              max={10000}
              value={form.capacity}
              onChange={(e) => handleChange("capacity", Number(e.target.value))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">
              Maximum burst size — requests allowed before throttling
            </p>
          </div>

          {/* Refill Rate */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Refill Rate (tokens/sec)
            </label>
            <input
              type="number"
              min={0.01}
              max={1000}
              step={0.01}
              value={form.refillRate}
              onChange={(e) =>
                handleChange("refillRate", Number(e.target.value))
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">
              ≈ {tokensPerMinute} tokens/min
            </p>
          </div>

          {/* Time Frame */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Time Frame (seconds)
            </label>
            <input
              type="number"
              min={1}
              max={3600}
              value={form.timeFrameSec}
              onChange={(e) =>
                handleChange("timeFrameSec", Number(e.target.value))
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">
              Reference window for rate calculations (display only)
            </p>
          </div>

          {/* Algorithm */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Algorithm
            </label>
            <select
              value={form.algorithm}
              onChange={(e) => handleChange("algorithm", e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
            >
              {ALGORITHM_OPTIONS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">
              Rate limiting algorithm (Token Bucket only for now)
            </p>
          </div>

          {/* Stale TTL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Stale Bucket TTL (seconds)
            </label>
            <input
              type="number"
              min={10}
              max={86400}
              value={form.staleTTL}
              onChange={(e) => handleChange("staleTTL", Number(e.target.value))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">
              Inactive buckets are cleaned up after this many seconds
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex items-center gap-3 border-t border-gray-100 pt-5">
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-6 py-2.5 rounded-lg flex items-center gap-2 transition cursor-pointer"
          >
            <Save size={14} />
            {saving ? "Saving…" : "Save Changes"}
          </button>
          <button
            onClick={handleReset}
            disabled={!hasChanges}
            className="bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-40 text-gray-700 text-sm font-medium px-5 py-2.5 rounded-lg flex items-center gap-2 transition cursor-pointer"
          >
            <RotateCcw size={14} />
            Reset
          </button>
          {saveMsg && (
            <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
              <CheckCircle2 size={14} />
              {saveMsg}
            </span>
          )}
        </div>
      </section>

      {/* Live Preview */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          Configuration Preview
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-xs text-blue-600 font-medium mb-1">
              Bucket Size
            </p>
            <p className="text-xl font-bold text-blue-800">{form.capacity}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-green-600 font-medium mb-1">
              Refill Rate
            </p>
            <p className="text-xl font-bold text-green-800">
              {tokensPerMinute}/min
            </p>
          </div>
          <div className="bg-amber-50 rounded-lg p-4">
            <p className="text-xs text-amber-600 font-medium mb-1">
              Time Frame
            </p>
            <p className="text-xl font-bold text-amber-800">
              {form.timeFrameSec}s
            </p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4">
            <p className="text-xs text-purple-600 font-medium mb-1">
              Algorithm
            </p>
            <p className="text-lg font-bold text-purple-800">
              {form.algorithm}
            </p>
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Saving will reset all active buckets and counters so the new settings
          apply immediately.
        </p>
      </section>
    </div>
  );
}
