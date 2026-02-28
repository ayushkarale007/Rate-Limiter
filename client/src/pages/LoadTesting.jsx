import { useState, useRef, useCallback } from "react";
import { Play, Square, Settings2, Zap, Clock, Layers } from "lucide-react";

const API_BASE = "/api";

const DURATION_OPTIONS = [
  { label: "10 seconds", value: 10 },
  { label: "30 seconds", value: 30 },
  { label: "60 seconds", value: 60 },
  { label: "2 minutes", value: 120 },
  { label: "5 minutes", value: 300 },
];

const PATTERN_OPTIONS = ["Constant Rate", "Ramp Up", "Burst", "Random"];

export default function LoadTesting() {
  const [config, setConfig] = useState({
    targetKey: "rl_prod_user123",
    requestRate: 100,
    duration: 30,
    concurrency: 10,
    pattern: "Constant Rate",
  });

  const [advanced, setAdvanced] = useState({
    tokenCost: 1,
    timeout: 5000,
    algorithm: "Default",
  });

  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef(null);

  const startTest = useCallback(async () => {
    setRunning(true);
    setResults(null);
    setProgress(0);

    const totalRequests = config.requestRate * config.duration;
    const delayMs = 1000 / config.requestRate;
    let allowed = 0;
    let rejected = 0;
    let errors = 0;
    let aborted = false;

    abortRef.current = () => {
      aborted = true;
    };

    const startTime = Date.now();

    // Simulate sending requests to the rate-limited endpoint
    for (let i = 0; i < totalRequests && !aborted; i++) {
      try {
        const res = await fetch(`${API_BASE}/ping`);
        if (res.ok) allowed++;
        else if (res.status === 429) rejected++;
        else errors++;
      } catch {
        errors++;
      }

      const done = i + 1;
      setProgress(Math.round((done / totalRequests) * 100));
      setResults({
        total: done,
        allowed,
        rejected,
        errors,
        elapsed: ((Date.now() - startTime) / 1000).toFixed(1),
        rps: (done / ((Date.now() - startTime) / 1000)).toFixed(1),
      });

      // Throttle to approximate desired rate (scaled for concurrency)
      if (delayMs > 1) {
        await new Promise((r) => setTimeout(r, Math.max(1, delayMs / config.concurrency)));
      }
    }

    setRunning(false);
  }, [config]);

  const stopTest = () => {
    if (abortRef.current) abortRef.current();
    setRunning(false);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Load Testing</h1>
      <p className="text-sm text-gray-500 mb-8">
        Simulate traffic patterns and test rate limiter performance
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* ─── Test Configuration ─── */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
            <Settings2 size={16} className="text-gray-400" />
            Test Configuration
          </h2>

          <div className="space-y-5">
            {/* Target Key */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Target Key
              </label>
              <input
                type="text"
                value={config.targetKey}
                onChange={(e) => setConfig({ ...config, targetKey: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
              <p className="text-xs text-gray-400 mt-1">API key to test rate limiting against</p>
            </div>

            {/* Request Rate Slider */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Request Rate (req/s)
                </label>
                <span className="text-sm font-semibold text-gray-900">{config.requestRate}</span>
              </div>
              <input
                type="range"
                min={1}
                max={500}
                value={config.requestRate}
                onChange={(e) => setConfig({ ...config, requestRate: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            {/* Test Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Test Duration
              </label>
              <select
                value={config.duration}
                onChange={(e) => setConfig({ ...config, duration: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Concurrency Slider */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Concurrency Level
                </label>
                <span className="text-sm font-semibold text-gray-900">{config.concurrency}</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={config.concurrency}
                onChange={(e) => setConfig({ ...config, concurrency: Number(e.target.value) })}
                className="w-full"
              />
              <p className="text-xs text-gray-400 mt-1">Number of concurrent clients</p>
            </div>

            {/* Request Pattern */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Request Pattern
              </label>
              <select
                value={config.pattern}
                onChange={(e) => setConfig({ ...config, pattern: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
              >
                {PATTERN_OPTIONS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* ─── Advanced Settings ─── */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm h-fit">
          <h2 className="text-base font-semibold text-gray-900 mb-5">Advanced Settings</h2>
          <div className="flex flex-wrap gap-2 mb-6">
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1.5 rounded-full border border-blue-200">
              <Zap size={12} /> {advanced.tokenCost} token
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1.5 rounded-full border border-blue-200">
              <Clock size={12} /> {advanced.timeout}ms
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1.5 rounded-full border border-blue-200">
              <Layers size={12} /> {advanced.algorithm}
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Token Cost</label>
              <input
                type="number"
                min={1}
                value={advanced.tokenCost}
                onChange={(e) => setAdvanced({ ...advanced, tokenCost: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Timeout (ms)</label>
              <input
                type="number"
                min={100}
                value={advanced.timeout}
                onChange={(e) => setAdvanced({ ...advanced, timeout: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Live Results (shown while running) */}
          {results && (
            <div className="mt-6 pt-5 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Live Results</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-400">Total Sent</p>
                  <p className="font-bold text-gray-900">{results.total}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-3">
                  <p className="text-xs text-green-600">Allowed</p>
                  <p className="font-bold text-green-700">{results.allowed}</p>
                </div>
                <div className="bg-red-50 rounded-lg p-3">
                  <p className="text-xs text-red-600">Rejected (429)</p>
                  <p className="font-bold text-red-700">{results.rejected}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-xs text-blue-600">Req/sec</p>
                  <p className="font-bold text-blue-700">{results.rps}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ─── Progress Bar ─── */}
      {running && (
        <div className="mb-6">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* ─── Start / Stop Button ─── */}
      <div className="flex justify-center">
        {running ? (
          <button
            onClick={stopTest}
            className="bg-red-600 hover:bg-red-700 text-white font-medium px-8 py-3 rounded-lg flex items-center gap-2 transition cursor-pointer"
          >
            <Square size={16} /> Stop Test
          </button>
        ) : (
          <button
            onClick={startTest}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-8 py-3 rounded-lg flex items-center gap-2 transition cursor-pointer"
          >
            <Play size={16} /> Start Load Test
          </button>
        )}
      </div>
    </div>
  );
}
