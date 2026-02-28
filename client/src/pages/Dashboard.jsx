import { useState, useEffect, useCallback, useRef } from "react";
import { ShieldCheck, ShieldX, Droplets, RefreshCw } from "lucide-react";
import StatusBanner from "../components/StatusBanner";
import StatCard from "../components/StatCard";

const API_BASE = "http://localhost:3001/api";

export default function Dashboard() {
  const [bucket, setBucket] = useState({
    tokens: 0,
    capacity: 0,
    refillRate: 0,
  });
  const [totalAllowed, setTotalAllowed] = useState(0);
  const [totalRejected, setTotalRejected] = useState(0);
  const [recentLog, setRecentLog] = useState([]);
  const [connected, setConnected] = useState(false);
  const intervalRef = useRef(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/status`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setBucket({
        tokens: data.tokens,
        capacity: data.capacity,
        refillRate: data.refillRate,
      });
      setTotalAllowed(data.totalAllowed ?? 0);
      setTotalRejected(data.totalRejected ?? 0);
      setRecentLog(data.recentLog ?? []);
      setConnected(true);
    } catch (err) {
      // Only mark disconnected on network failures, not HTTP errors
      if (err instanceof TypeError) {
        setConnected(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    intervalRef.current = setInterval(fetchStatus, 2000);
    return () => clearInterval(intervalRef.current);
  }, [fetchStatus]);

  const total = totalAllowed + totalRejected;
  const successRate =
    total > 0 ? Math.round((totalAllowed / total) * 100) : 100;
  const tokenPercent =
    bucket.capacity > 0
      ? Math.round((bucket.tokens / bucket.capacity) * 100)
      : 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
      <p className="text-sm text-gray-500 mb-6">
        Real-time monitoring of Token Bucket rate limiter
      </p>

      <StatusBanner connected={connected} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Tokens Remaining"
          value={`${bucket.tokens} / ${bucket.capacity}`}
          valueColor="text-blue-600"
          icon={Droplets}
          iconBg="bg-blue-50"
          iconColor="text-blue-400"
        />
        <StatCard
          label="Allowed Requests"
          value={totalAllowed}
          valueColor="text-green-600"
          icon={ShieldCheck}
          iconBg="bg-green-50"
          iconColor="text-green-400"
        />
        <StatCard
          label="Rejected (429)"
          value={totalRejected}
          valueColor="text-red-600"
          icon={ShieldX}
          iconBg="bg-red-50"
          iconColor="text-red-400"
        />
        <StatCard
          label="Refill Rate"
          value={`${(bucket.refillRate * 60).toFixed(0)}/min`}
          icon={RefreshCw}
          iconBg="bg-purple-50"
          iconColor="text-purple-400"
        />
      </div>

      {/* Token Bucket Visual */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          Token Bucket
        </h2>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>{bucket.tokens} tokens</span>
              <span>{bucket.capacity} max</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
              <div
                className={`h-4 rounded-full transition-all duration-500 ${
                  tokenPercent > 50
                    ? "bg-green-500"
                    : tokenPercent > 20
                      ? "bg-amber-500"
                      : "bg-red-500"
                }`}
                style={{ width: `${tokenPercent}%` }}
              />
            </div>
          </div>
          <span className="text-lg font-bold text-gray-700">
            {tokenPercent}%
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Success rate: {successRate}% · Total requests: {total}
        </p>
      </div>

      {/* Recent Request Log */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          Recent Requests
        </h2>
        {recentLog.length === 0 ? (
          <p className="text-sm text-gray-400">
            No requests yet. Use Load Testing to send some.
          </p>
        ) : (
          <div className="max-h-[280px] overflow-y-auto space-y-1.5">
            {[...recentLog].reverse().map((entry, i) => (
              <div
                key={i}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                  entry.status === 200
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                <span className="font-medium">
                  {entry.status === 200 ? "✅ Allowed" : "🚫 Rejected (429)"}
                </span>
                <span className="text-xs opacity-70">
                  {new Date(entry.time).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
