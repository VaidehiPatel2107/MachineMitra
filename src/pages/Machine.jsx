import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FileCheck2,
  Gauge,
  History,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Thermometer,
  User,
  Wrench,
  Zap,
  Wifi,
  WifiOff
} from 'lucide-react';

export default function Machine({
  machineId = "MM-DRL-001",
  onNavigateToFleet,
  onNavigateToReadings,
  onNavigateToCopilot
}) {
  const [machineData, setMachineData] = useState(null);
  const [events, setEvents] = useState([]);
  const [maintenanceHistory, setMaintenanceHistory] = useState([]);
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);
  const [isSubmittingLog, setIsSubmittingLog] = useState(false);
  const [isBackendConnected, setIsBackendConnected] = useState(true);
  const [toast, setToast] = useState(null);

  // Form State
  const [technician, setTechnician] = useState("");
  const [tasksPerformed, setTasksPerformed] = useState("");
  const [nextInspectionDate, setNextInspectionDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [restoredHealth, setRestoredHealth] = useState(98.0);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch complete asset diagnostic state
  const fetchMachineDetails = async () => {
    try {
      const [healthRes, eventsRes, historyRes] = await Promise.all([
        fetch(`http://localhost:8000/api/v1/machines/${machineId}/health`),
        fetch(`http://localhost:8000/api/v1/diagnostics/events/${machineId}?limit=8`),
        fetch(`http://localhost:8000/api/v1/maintenance/history/${machineId}?limit=8`)
      ]);

      if (healthRes.ok) {
        const healthData = await healthRes.json();
        setMachineData(healthData);
        setIsBackendConnected(true);
      } else {
        setIsBackendConnected(false);
      }

      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData);
      }

      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setMaintenanceHistory(historyData);
      }
    } catch {
      setIsBackendConnected(false);
    }
  };

  useEffect(() => {
    fetchMachineDetails();
  }, [machineId]);

  // Handle Diagnostic Run
  const handleRunDiagnostics = async () => {
    setIsRunningDiagnostics(true);
    try {
      const res = await fetch(`http://localhost:8000/api/v1/diagnostics/run/${machineId}`, {
        method: "POST"
      });

      if (res.ok) {
        const result = await res.json();
        showToast(
          `Audit complete: Health adjusted to ${result.updated_health_score}% (${result.detected_events.length} events logged).`,
          result.detected_events.length > 0 ? "warning" : "success"
        );
        await fetchMachineDetails();
      } else {
        showToast("Diagnostic run failed. Ensure telemetry is streaming.", "error");
      }
    } catch {
      showToast("Cannot connect to backend diagnostics engine.", "error");
    } finally {
      setIsRunningDiagnostics(false);
    }
  };

  // Handle Maintenance Form Submit
  const handleLogMaintenance = async (e) => {
    e.preventDefault();
    if (!technician || !tasksPerformed) {
      showToast("Technician name and task description are required.", "error");
      return;
    }

    setIsSubmittingLog(true);
    try {
      const payload = {
        machine_id: machineId,
        technician,
        tasks_performed: tasksPerformed,
        next_scheduled_inspection: new Date(nextInspectionDate).toISOString(),
        post_maintenance_health: parseFloat(restoredHealth)
      };

      const res = await fetch("http://localhost:8000/api/v1/maintenance/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const newRecord = await res.json();
        showToast(`Maintenance logged successfully. Health restored to ${newRecord.post_maintenance_health}%.`);
        setTasksPerformed("");
        setTechnician("");
        await fetchMachineDetails();
      } else {
        showToast("Failed to commit maintenance log to database.", "error");
      }
    } catch {
      showToast("Backend connection error during log submission.", "error");
    } finally {
      setIsSubmittingLog(false);
    }
  };

  const currentScore = machineData?.health_score ?? 93.0;

  return (
    <div className="w-full space-y-8 pb-16">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs sm:text-sm border font-medium transition-all ${
          toast.type === "error"
            ? "bg-rose-950 text-rose-200 border-rose-800"
            : toast.type === "warning"
            ? "bg-amber-950 text-amber-200 border-amber-800"
            : "bg-slate-900 text-white border-slate-700"
        }`}>
          {toast.type === "error" ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <button
            onClick={onNavigateToFleet}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Fleet Command</span>
          </button>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Asset Diagnostics & Health Audit
            </h1>
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              {machineId}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              isBackendConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}>
              {isBackendConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isBackendConnected ? 'FastAPI Synchronized' : 'Backend Offline'}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time threshold evaluations, fault diagnostics, and persistent inspection logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleRunDiagnostics}
            disabled={isRunningDiagnostics}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs shadow-indigo-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isRunningDiagnostics ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running Diagnostics...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Run Diagnostics</span>
              </>
            )}
          </button>

          <button
            onClick={onNavigateToCopilot}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Consult Copilot</span>
          </button>
        </div>
      </div>

      {/* Main Diagnostics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Machine Health Score Card */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Activity className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Dynamic Health Score</h3>
              </div>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                Rule-Based Engine
              </span>
            </div>

            {/* Circular Progress Ring */}
            <div className="flex flex-col items-center justify-center my-6">
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="stroke-slate-100"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className={`transition-all duration-700 ease-out ${
                      currentScore >= 80
                        ? "stroke-emerald-500"
                        : currentScore >= 60
                        ? "stroke-amber-500"
                        : "stroke-rose-500"
                    }`}
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - currentScore / 100)}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">{currentScore}%</span>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-0.5">
                    {currentScore >= 80 ? "Nominal" : currentScore >= 60 ? "Degraded" : "Critical"}
                  </span>
                </div>
              </div>
            </div>

            {/* Penalties Summary */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Penalties</span>
              {machineData?.penalties && Object.keys(machineData.penalties).length > 0 ? (
                Object.entries(machineData.penalties).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-600 capitalize">{key.replace('_', ' ')}</span>
                    <span className="font-mono font-bold text-rose-600">-{val} pts</span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-emerald-600 font-medium flex items-center gap-1.5 py-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Zero tolerance penalties detected</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Operating State:</span>
            <span className="font-bold text-slate-700">{machineData?.current_status || "RUNNING_NORMAL"}</span>
          </div>
        </div>

        {/* Diagnostic Events Ledger */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Diagnostic Event Audit Log</h3>
                  <p className="text-xs text-slate-400">Recorded breaches and threshold alarms</p>
                </div>
              </div>
              <button
                onClick={fetchMachineDetails}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                title="Refresh Events"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {events.length > 0 ? (
                events.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          evt.severity === "CRITICAL"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : evt.severity === "WARNING"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}>
                          {evt.severity}
                        </span>
                        <span className="font-bold text-slate-800">{evt.event_type}</span>
                      </div>
                      <p className="text-slate-600 text-[11px]">{evt.description}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-mono text-[10px] text-slate-400 block">
                        {new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-mono font-bold text-rose-600 text-[11px]">
                        -{evt.health_penalty} pts
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No active diagnostic alarms logged. All sensor metrics within normal tolerance bands.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Audit Table: <code className="text-slate-700 font-mono">machine_events</code></span>
            <span>Target: MM-DRL-001</span>
          </div>
        </div>
      </div>

      {/* Maintenance & Inspection Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Inspection Logging Form */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Log Maintenance / Inspection</h3>
              <p className="text-xs text-slate-400">Records technician work and updates score</p>
            </div>
          </div>

          <form onSubmit={handleLogMaintenance} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Technician Name</label>
              <div className="relative">
                <User className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Lead Engineer Sharma"
                  value={technician}
                  onChange={(e) => setTechnician(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tasks Completed</label>
              <textarea
                required
                rows={3}
                placeholder="Bearing lubricated, spindle balanced, belt tension adjusted..."
                value={tasksPerformed}
                onChange={(e) => setTasksPerformed(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Next Inspection</label>
                <input
                  type="date"
                  required
                  value={nextInspectionDate}
                  onChange={(e) => setNextInspectionDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Restore Health (%)</label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  step="0.5"
                  value={restoredHealth}
                  onChange={(e) => setRestoredHealth(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmittingLog}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              {isSubmittingLog ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <FileCheck2 className="w-4 h-4" />
                  <span>Commit Inspection Record</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Maintenance History Log */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Historical Inspection Ledger</h3>
                  <p className="text-xs text-slate-400">Permanent record of actions and health restorations</p>
                </div>
              </div>
              <span className="text-xs text-slate-400 font-mono">{maintenanceHistory.length} logs stored</span>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase text-[11px] font-bold tracking-wider">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Technician</th>
                    <th className="py-2.5 px-3">Action Description</th>
                    <th className="py-2.5 px-3">Restored To</th>
                    <th className="py-2.5 px-3 text-right">Next Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {maintenanceHistory.length > 0 ? (
                    maintenanceHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 text-slate-800 font-semibold font-sans">
                          {new Date(item.logged_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">{item.technician}</td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs truncate">{item.tasks_performed}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {item.post_maintenance_health}%
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-500">
                          {new Date(item.next_scheduled_inspection).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No prior maintenance recorded. Submit the inspection form to create the first ledger entry.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>Relational Store: <code className="text-slate-700 font-mono">maintenance_logs</code></span>
            <span>Target: MM-DRL-001</span>
          </div>
        </div>
      </div>
    </div>
  );
}