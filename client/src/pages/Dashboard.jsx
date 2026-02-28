import { useState, useEffect, useCallback, useRef } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { KeyRound, Activity, TrendingUp, Cpu } from "lucide-react";
import StatusBanner from "../components/StatusBanner";
import StatCard from "../components/StatCard";

const API_BASE = "/api";
const HISTORY_POINTS = 20;

export default function Dashboard() {
  const [stats, setStats] = useState({
    activeKeys: 0,
    requestsPerSecond: 0,
    successRate: 0,
    algorithms: 0,
  });
  const [history, setHistory] = useState([]);
  const [connected, setConnected] = useState(false);
  const [redisStatus, setRedisStatus] = useState("DOWN");
  const intervalRef = useRef(null);

  // Fetch live stats from backend
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/stats`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setStats({
        activeKeys: data.activeKeys ?? 0,
        requestsPerSecond: data.requestsPerSecond ?? 0,
        successRate: data.successRate ?? 0,
        algorithms: data.algorithms ?? 0,
      });
      setConnected(true);
      setRedisStatus(data.redisStatus ?? "UP");

      // Append a point to history
      const now = new Date();
      const timeLabel = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      setHistory((prev) => {
        const next = [
          ...prev,
          {
            time: timeLabel,
            allowed: data.recentAllowed ?? 0,
            rejected: data.recentRejected ?? 0,
            total: (data.recentAllowed ?? 0) + (data.recentRejected ?? 0),
          },
        ];
        return next.slice(-HISTORY_POINTS);
      });
    } catch {
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    intervalRef.current = setInterval(fetchStats, 5000);
    return () => clearInterval(intervalRef.current);
  }, [fetchStats]);

  // Determine success rate color
  const rateColor =
    stats.successRate >= 80
      ? "text-green-600"
      : stats.successRate >= 50
      ? "text-amber-500"
      : "text-red-500";

  const rateLabel =
    stats.successRate >= 80
      ? "Live"
      : stats.successRate >= 50
      ? "Warning"
      : "Warning";

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
      <p className="text-sm text-gray-500 mb-6">
        Real-time monitoring of your rate limiter performance
      </p>

      <StatusBanner connected={connected} redisStatus={redisStatus} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Active Keys"
          value={stats.activeKeys}
          valueColor="text-blue-600"
          icon={KeyRound}
          iconBg="bg-blue-50"
          iconColor="text-blue-400"
        />
        <StatCard
          label="Requests/Second"
          value={stats.requestsPerSecond}
          valueColor="text-green-600"
          icon={Activity}
          iconBg="bg-green-50"
          iconColor="text-green-400"
        />
        <div className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-medium mb-1">Success Rate</p>
            <p className={`text-2xl font-bold ${rateColor}`}>{stats.successRate}%</p>
            <p className={`text-[11px] font-medium mt-0.5 ${rateColor}`}>{rateLabel}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
            <TrendingUp size={18} className="text-amber-400" />
          </div>
        </div>
        <StatCard
          label="Algorithms"
          value={stats.algorithms}
          icon={Cpu}
          iconBg="bg-purple-50"
          iconColor="text-purple-400"
        />
      </div>

      {/* Requests Over Time Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-1">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Requests Over Time
            </h2>
            <p className="text-xs text-gray-400">
              Last 10 minutes · Updates every 5 seconds
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />
              Allowed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
              Rejected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
              Total
            </span>
          </div>
        </div>

        <div className="h-[300px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="allowed"
                stroke="#22c55e"
                strokeWidth={2}
                dot={{ r: 3, fill: "#22c55e" }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="rejected"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ r: 3, fill: "#ef4444" }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 3, fill: "#3b82f6" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
