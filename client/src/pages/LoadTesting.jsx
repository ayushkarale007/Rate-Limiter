import { useState, useRef, useCallback } from "react";
import { Play, Square, Zap } from "lucide-react";

const API_BASE = "http://localhost:3001/api";

export default function LoadTesting() {
  const [burstCount, setBurstCount] = useState(15);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [progress, setProgress] = useState(0);
  const [log, setLog] = useState([]);
  const abortRef = useRef(false);

  // Send a single request
  const sendSingle = async () => {
    try {
      const res = await fetch(`${API_BASE}/data`);
      const data = await res.json();
      const entry = {
        time: Date.now(),
        status: res.status,
        message: data.message,
        tokensRemaining: data.data?.tokensRemaining ?? null,
      };
      setLog((prev) => [entry, ...prev].slice(0, 50));
    } catch {
      setLog((prev) =>
        [
          { time: Date.now(), status: 0, message: "Network error" },
          ...prev,
        ].slice(0, 50),
      );
    }
  };

  // Burst requests
  const startBurst = useCallback(async () => {
    setRunning(true);
    setResults(null);
    setProgress(0);
    setLog([]);
    abortRef.current = false;

    let allowed = 0;
    let rejected = 0;
    let errors = 0;
    const startTime = Date.now();

    for (let i = 0; i < burstCount && !abortRef.current; i++) {
      try {
        const res = await fetch(`${API_BASE}/data`);
        const data = await res.json();
        if (res.status === 200) allowed++;
        else if (res.status === 429) rejected++;
        else errors++;

        setLog((prev) =>
          [
            {
              time: Date.now(),
              status: res.status,
              message: data.message,
              tokensRemaining: data.data?.tokensRemaining ?? null,
            },
            ...prev,
          ].slice(0, 50),
        );
      } catch {
        errors++;
        setLog((prev) =>
          [
            { time: Date.now(), status: 0, message: "Network error" },
            ...prev,
          ].slice(0, 50),
        );
      }

      setProgress(Math.round(((i + 1) / burstCount) * 100));
      setResults({
        total: i + 1,
        allowed,
        rejected,
        errors,
        elapsed: ((Date.now() - startTime) / 1000).toFixed(1),
      });
    }

    setRunning(false);
  }, [burstCount]);

  const stopBurst = () => {
    abortRef.current = true;
    setRunning(false);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Load Testing</h1>
      <p className="text-sm text-gray-500 mb-8">
        Send requests to test rate limiter behavior
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Controls */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-5">
            Test Controls
          </h2>

          {/* Single Request */}
          <button
            onClick={sendSingle}
            disabled={running}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer mb-4"
          >
            <Play size={16} /> Send Single Request
          </button>

          {/* Burst Controls */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-sm font-medium text-gray-700">
                Burst Count
              </label>
              <span className="text-sm font-semibold text-gray-900">
                {burstCount}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              value={burstCount}
              onChange={(e) => setBurstCount(Number(e.target.value))}
              className="w-full"
              disabled={running}
            />
            <p className="text-xs text-gray-400 mt-1">
              Number of rapid sequential requests
            </p>
          </div>

          {running ? (
            <button
              onClick={stopBurst}
              className="w-full bg-red-600 hover:bg-red-700 text-white text-sm font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Square size={16} /> Stop
            </button>
          ) : (
            <button
              onClick={startBurst}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Zap size={16} /> Send Burst ({burstCount} requests)
            </button>
          )}

          {/* Progress */}
          {running && (
            <div className="mt-4">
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
        </section>

        {/* Results */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Results
          </h2>
          {results ? (
            <div className="grid grid-cols-2 gap-3 text-sm mb-6">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400">Total Sent</p>
                <p className="font-bold text-gray-900">{results.total}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-xs text-green-600">Allowed (200)</p>
                <p className="font-bold text-green-700">{results.allowed}</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-xs text-red-600">Rejected (429)</p>
                <p className="font-bold text-red-700">{results.rejected}</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-xs text-blue-600">Elapsed</p>
                <p className="font-bold text-blue-700">{results.elapsed}s</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400 mb-6">
              Send requests to see results here.
            </p>
          )}

          {/* Request Log */}
          <h3 className="text-sm font-semibold text-gray-900 mb-2">
            Request Log
          </h3>
          <div className="max-h-[260px] overflow-y-auto space-y-1.5">
            {log.length === 0 ? (
              <p className="text-xs text-gray-400">No requests sent yet.</p>
            ) : (
              log.map((entry, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs ${
                    entry.status === 200
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  <span className="font-medium truncate mr-2">
                    {entry.message}
                  </span>
                  <span className="opacity-60 whitespace-nowrap">
                    {new Date(entry.time).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
