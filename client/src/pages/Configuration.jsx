import { useState, useEffect } from "react";
import { Search, Plus, Sparkles, Trash2, Pencil } from "lucide-react";

const API_BASE = "/api";

const ALGORITHM_OPTIONS = ["Token Bucket", "Sliding Window", "Fixed Window", "Leaky Bucket"];

export default function Configuration() {
  // ── Global Defaults ──
  const [defaults, setDefaults] = useState({
    capacity: 10,
    refillRate: 5,
    cleanupInterval: 300,
    algorithm: "Token Bucket",
  });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // ── Per-Key Config ──
  const [keys, setKeys] = useState([]);
  const [keySearch, setKeySearch] = useState("");
  const [showAddKey, setShowAddKey] = useState(false);
  const [newKey, setNewKey] = useState({ name: "", capacity: 10, refillRate: 5, algorithm: "Token Bucket" });

  // ── Pattern-Based Config ──
  const [patterns, setPatterns] = useState([]);
  const [patternSearch, setPatternSearch] = useState("");
  const [showAddPattern, setShowAddPattern] = useState(false);
  const [newPattern, setNewPattern] = useState({ pattern: "", capacity: 10, refillRate: 5, algorithm: "Token Bucket" });

  // Fetch existing config
  useEffect(() => {
    fetch(`${API_BASE}/config`)
      .then((r) => r.json())
      .then((data) => {
        if (data.defaults) setDefaults(data.defaults);
        if (data.keys) setKeys(data.keys);
        if (data.patterns) setPatterns(data.patterns);
      })
      .catch(() => {});
  }, []);

  const updateDefaults = async () => {
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch(`${API_BASE}/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaults }),
      });
      if (res.ok) setSaveMsg("Defaults updated successfully!");
      else setSaveMsg("Failed to update.");
    } catch {
      setSaveMsg("Network error.");
    }
    setSaving(false);
    setTimeout(() => setSaveMsg(""), 3000);
  };

  const addKey = async () => {
    try {
      const res = await fetch(`${API_BASE}/config/keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newKey),
      });
      if (res.ok) {
        const data = await res.json();
        setKeys((prev) => [...prev, data]);
        setNewKey({ name: "", capacity: 10, refillRate: 5, algorithm: "Token Bucket" });
        setShowAddKey(false);
      }
    } catch {}
  };

  const deleteKey = async (id) => {
    try {
      await fetch(`${API_BASE}/config/keys/${id}`, { method: "DELETE" });
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch {}
  };

  const addPattern = async () => {
    try {
      const res = await fetch(`${API_BASE}/config/patterns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPattern),
      });
      if (res.ok) {
        const data = await res.json();
        setPatterns((prev) => [...prev, data]);
        setNewPattern({ pattern: "", capacity: 10, refillRate: 5, algorithm: "Token Bucket" });
        setShowAddPattern(false);
      }
    } catch {}
  };

  const deletePattern = async (id) => {
    try {
      await fetch(`${API_BASE}/config/patterns/${id}`, { method: "DELETE" });
      setPatterns((prev) => prev.filter((p) => p.id !== id));
    } catch {}
  };

  const filteredKeys = keys.filter((k) =>
    k.name.toLowerCase().includes(keySearch.toLowerCase())
  );
  const filteredPatterns = patterns.filter((p) =>
    p.pattern.toLowerCase().includes(patternSearch.toLowerCase())
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Configuration Management</h1>
      <p className="text-sm text-gray-500 mb-8">
        Manage rate limiting rules with flexible hierarchical configuration
      </p>

      {/* ─── Global Default Configuration ─── */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
          <span className="text-gray-400">⚙</span> Global Default Configuration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          {/* Default Capacity */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Default Capacity
            </label>
            <input
              type="number"
              value={defaults.capacity}
              onChange={(e) => setDefaults({ ...defaults, capacity: Number(e.target.value) })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">Maximum requests or tokens allowed</p>
          </div>

          {/* Default Refill Rate */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Default Refill Rate
            </label>
            <input
              type="number"
              value={defaults.refillRate}
              onChange={(e) => setDefaults({ ...defaults, refillRate: Number(e.target.value) })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">Tokens per second or window size</p>
          </div>

          {/* Cleanup Interval */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Cleanup Interval (seconds)
            </label>
            <input
              type="number"
              value={defaults.cleanupInterval}
              onChange={(e) => setDefaults({ ...defaults, cleanupInterval: Number(e.target.value) })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">How often to clean expired entries</p>
          </div>

          {/* Default Algorithm */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Default Algorithm
            </label>
            <select
              value={defaults.algorithm}
              onChange={(e) => setDefaults({ ...defaults, algorithm: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
            >
              {ALGORITHM_OPTIONS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">Default rate limiting algorithm</p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={updateDefaults}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving…" : "Update Defaults"}
          </button>
          {saveMsg && (
            <span className="text-sm text-green-600 font-medium">{saveMsg}</span>
          )}
        </div>
      </section>

      {/* ─── Per-Key Configuration ─── */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-gray-900">Per-Key Configuration</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search keys..."
                value={keySearch}
                onChange={(e) => setKeySearch(e.target.value)}
                className="pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-48 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
            <button
              onClick={() => setShowAddKey(!showAddKey)}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus size={14} /> Add Key
            </button>
          </div>
        </div>

        {/* Add Key Form */}
        {showAddKey && (
          <div className="border border-blue-200 bg-blue-50/30 rounded-lg p-4 mb-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Key Name</label>
              <input
                value={newKey.name}
                onChange={(e) => setNewKey({ ...newKey, name: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. user_123"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Capacity</label>
              <input
                type="number"
                value={newKey.capacity}
                onChange={(e) => setNewKey({ ...newKey, capacity: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Refill Rate</label>
              <input
                type="number"
                value={newKey.refillRate}
                onChange={(e) => setNewKey({ ...newKey, refillRate: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={addKey}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition cursor-pointer"
            >
              Save
            </button>
          </div>
        )}

        {/* Keys Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-3">Key Name</th>
                <th className="py-3 px-3">Capacity</th>
                <th className="py-3 px-3">Refill Rate</th>
                <th className="py-3 px-3">Algorithm</th>
                <th className="py-3 px-3">Updated</th>
                <th className="py-3 px-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredKeys.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-400 text-sm">
                    No configurations found
                  </td>
                </tr>
              ) : (
                filteredKeys.map((k) => (
                  <tr key={k.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-3 font-medium text-gray-900">{k.name}</td>
                    <td className="py-3 px-3">{k.capacity}</td>
                    <td className="py-3 px-3">{k.refillRate}</td>
                    <td className="py-3 px-3">{k.algorithm}</td>
                    <td className="py-3 px-3 text-gray-400">{k.updated || "—"}</td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => deleteKey(k.id)}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ─── Pattern-Based Configuration ─── */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            Pattern-Based Configuration
            <Sparkles size={14} className="text-purple-400" />
          </h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search patterns..."
                value={patternSearch}
                onChange={(e) => setPatternSearch(e.target.value)}
                className="pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-48 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
            <button
              onClick={() => setShowAddPattern(!showAddPattern)}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus size={14} /> Add Pattern
            </button>
          </div>
        </div>

        {/* Add Pattern Form */}
        {showAddPattern && (
          <div className="border border-purple-200 bg-purple-50/30 rounded-lg p-4 mb-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Pattern</label>
              <input
                value={newPattern.pattern}
                onChange={(e) => setNewPattern({ ...newPattern, pattern: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="e.g. user_*"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Capacity</label>
              <input
                type="number"
                value={newPattern.capacity}
                onChange={(e) => setNewPattern({ ...newPattern, capacity: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Refill Rate</label>
              <input
                type="number"
                value={newPattern.refillRate}
                onChange={(e) => setNewPattern({ ...newPattern, refillRate: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              onClick={addPattern}
              className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition cursor-pointer"
            >
              Save
            </button>
          </div>
        )}

        {/* Patterns Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-3">Pattern</th>
                <th className="py-3 px-3">Capacity</th>
                <th className="py-3 px-3">Refill Rate</th>
                <th className="py-3 px-3">Algorithm</th>
                <th className="py-3 px-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatterns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400 text-sm">
                    No patterns found
                  </td>
                </tr>
              ) : (
                filteredPatterns.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-3 font-mono text-sm text-purple-700">{p.pattern}</td>
                    <td className="py-3 px-3">{p.capacity}</td>
                    <td className="py-3 px-3">{p.refillRate}</td>
                    <td className="py-3 px-3">{p.algorithm}</td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => deletePattern(p.id)}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
