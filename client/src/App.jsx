import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import LoadTesting from "./pages/LoadTesting";
import Configuration from "./pages/Configuration";

export default function App() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
      />

      {/* Main content */}
      <div
        className={`flex-1 transition-all duration-300 ${
          collapsed ? "ml-[68px]" : "ml-[220px]"
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200 h-14 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 lg:hidden cursor-pointer"
            >
              <Menu size={18} />
            </button>
            <span className="text-sm font-semibold text-gray-800">
              Rate Limiter Control Panel
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">
              Token Bucket · In-Memory
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6 lg:p-8 max-w-[1200px]">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/load-testing" element={<LoadTesting />} />
            <Route path="/configuration" element={<Configuration />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
