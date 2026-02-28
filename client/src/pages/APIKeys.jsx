import { useState, useEffect } from "react";
import { Search, Plus, Settings2, Trash2, Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import StatusBanner from "../components/StatusBanner";
import StatCard from "../components/StatCard";

const API_BASE = "/api";

export default function APIKeys() {
  const [keys, setKeys] = useState([]);
  const [search, setSearch] = useState("");
  const [connected, setConnected] = useState(false);
  const [redisStatus, setRedisStatus] = useState("DOWN");
  const [showGenerate, setShowGenerate] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyLimit, setNewKeyLimit] = useState(100);
  const [visibleKeys, setVisibleKeys] = useState({});
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);

  // Fetch keys and health
  useEffect(() => {
    fetchKeys();
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) => {
        setConnected(true);
        setRedisStatus(d.redis ?? "UP");
      })
      .catch(() => setConnected(false));
  }, []);

  const fetchKeys = async () => {
    try {
      const res = await fetch(`${API_BASE}/api-keys`);
      if (res.ok) {
        const data = await res.json();
        setKeys(data);
      }
    } catch {}
  };

  const generateKey = async () => {
    if (!newKeyName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api-keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName, rateLimit: newKeyLimit }),
      });
      if (res.ok) {
        await fetchKeys();
        setNewKeyName("");
        setNewKeyLimit(100);
        setShowGenerate(false);
      }
    } catch {}
  };

  const deleteKey = async (id) => {
    try {
      await fetch(`${API_BASE}/api-keys/${id}`, { method: "DELETE" });
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch {}
  };

  const toggleVisibility = (id) => {
    setVisibleKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyKey = (key, id) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const toggleSelect = (id) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedKeys.size === filteredKeys.length) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(filteredKeys.map((k) => k.id)));
    }
  };

  const bulkDelete = async () => {
    for (const id of selectedKeys) {
      await deleteKey(id);
    }
    setSelectedKeys(new Set());
  };

  const filteredKeys = keys.filter((k) =>
    k.name.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: keys.length,
    active: keys.filter((k) => k.status === "active").length,
    expired: keys.filter((k) => k.status === "expired").length,
    usageThisMonth: keys.reduce((sum, k) => sum + (k.usage ?? 0), 0),
  };

  const maskKey = (key) => {
    if (!key || key.length < 8) return "••••••••";
    return key.slice(0, 8) + "••••••••" + key.slice(-4);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">API Keys</h1>
      <p className="text-sm text-gray-500 mb-6">
        Manage API keys for authentication and access control
      </p>

      <StatusBanner connected={connected} redisStatus={redisStatus} />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Keys" value={stats.total} valueColor="text-blue-600" />
        <StatCard label="Active Keys" value={stats.active} valueColor="text-green-600" />
        <StatCard label="Expired Keys" value={stats.expired} valueColor="text-red-600" />
        <StatCard label="Usage This Month" value={stats.usageThisMonth} />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => setShowGenerate(!showGenerate)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg flex items-center gap-2 transition cursor-pointer"
        >
          <Plus size={14} /> Generate New Key
        </button>
        {selectedKeys.size > 0 && (
          <button
            onClick={bulkDelete}
            className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition cursor-pointer"
          >
            <Trash2 size={14} /> Delete Selected ({selectedKeys.size})
          </button>
        )}
        <button className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition cursor-pointer">
          <Settings2 size={14} /> Bulk Operations
        </button>
      </div>

      {/* Generate Key Form */}
      {showGenerate && (
        <div className="bg-white rounded-xl border border-blue-200 p-5 mb-6 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Generate New API Key</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Key Name</label>
              <input
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="e.g. production-api"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Rate Limit (req/min)</label>
              <input
                type="number"
                value={newKeyLimit}
                onChange={(e) => setNewKeyLimit(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={generateKey}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition cursor-pointer"
              >
                Generate
              </button>
              <button
                onClick={() => setShowGenerate(false)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-4 py-2.5 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API Keys Table */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">API Keys</h2>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search keys..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-52 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={selectedKeys.size === filteredKeys.length && filteredKeys.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="py-3 px-3">Key Name</th>
                <th className="py-3 px-3">API Key</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Created</th>
                <th className="py-3 px-3">Last Used</th>
                <th className="py-3 px-3">Rate Limit</th>
                <th className="py-3 px-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredKeys.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-gray-400 text-sm">
                    <KeyRound size={24} className="mx-auto mb-2 text-gray-300" />
                    No API keys found
                  </td>
                </tr>
              ) : (
                filteredKeys.map((k) => (
                  <tr key={k.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedKeys.has(k.id)}
                        onChange={() => toggleSelect(k.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="py-3 px-3 font-medium text-gray-900">{k.name}</td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-xs text-gray-500">
                        {visibleKeys[k.id] ? k.key : maskKey(k.key)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                          ${
                            k.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                      >
                        {k.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-400 text-xs">{k.created || "—"}</td>
                    <td className="py-3 px-3 text-gray-400 text-xs">{k.lastUsed || "—"}</td>
                    <td className="py-3 px-3 text-gray-600">{k.rateLimit} req/min</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => toggleVisibility(k.id)}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 cursor-pointer"
                          title={visibleKeys[k.id] ? "Hide" : "Show"}
                        >
                          {visibleKeys[k.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          onClick={() => copyKey(k.key, k.id)}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 cursor-pointer"
                          title="Copy"
                        >
                          <Copy size={14} />
                          {copiedId === k.id && (
                            <span className="absolute -mt-8 -ml-4 bg-gray-900 text-white text-[10px] px-2 py-0.5 rounded">
                              Copied!
                            </span>
                          )}
                        </button>
                        <button
                          onClick={() => deleteKey(k.id)}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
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
