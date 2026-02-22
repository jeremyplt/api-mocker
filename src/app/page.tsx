"use client";

import { useState, useEffect, useCallback } from "react";

interface MockEndpoint {
  id: string;
  method: string;
  path: string;
  status: number;
  body: string;
  delay: number;
  description?: string;
}

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const STATUS_CODES = [200, 201, 204, 400, 401, 403, 404, 500, 503];

const KEY = "mock_endpoints";
const get = (): MockEndpoint[] => typeof window !== "undefined" ? JSON.parse(localStorage.getItem(KEY) || "[]") : [];
const save = (e: MockEndpoint[]) => localStorage.setItem(KEY, JSON.stringify(e));

const SAMPLES: MockEndpoint[] = [
  { id: "1", method: "GET", path: "/api/mock/users", status: 200, body: JSON.stringify([{ id: 1, name: "John Doe" }, { id: 2, name: "Jane Smith" }], null, 2), delay: 0, description: "List all users" },
  { id: "2", method: "GET", path: "/api/mock/users/1", status: 200, body: JSON.stringify({ id: 1, name: "John Doe", email: "john@example.com" }, null, 2), delay: 0, description: "Get user by ID" },
  { id: "3", method: "POST", path: "/api/mock/users", status: 201, body: JSON.stringify({ id: 3, name: "New User", message: "Created" }, null, 2), delay: 500, description: "Create user (500ms delay)" },
  { id: "4", method: "GET", path: "/api/mock/error", status: 500, body: JSON.stringify({ error: "Internal Server Error" }, null, 2), delay: 0, description: "Error response" },
];

export default function Home() {
  const [endpoints, setEndpoints] = useState<MockEndpoint[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [testResult, setTestResult] = useState<{ status: number; body: string; time: number } | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  // Form
  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState("/api/mock/");
  const [status, setStatus] = useState(200);
  const [body, setBody] = useState('{\n  "message": "Hello World"\n}');
  const [delay, setDelay] = useState(0);
  const [desc, setDesc] = useState("");

  const refresh = useCallback(() => {
    const items = get();
    if (items.length === 0) { save(SAMPLES); setEndpoints(SAMPLES); }
    else setEndpoints(items);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const items = get();
    items.push({ id: crypto.randomUUID(), method, path, status, body, delay, description: desc || undefined });
    save(items);
    setPath("/api/mock/"); setBody('{\n  "message": "Hello World"\n}'); setDesc("");
    setShowAdd(false);
    refresh();
  };

  const deleteEndpoint = (id: string) => { save(get().filter((e) => e.id !== id)); refresh(); };

  const testEndpoint = async (endpoint: MockEndpoint) => {
    setTestingId(endpoint.id);
    setTestResult(null);
    const start = Date.now();
    try {
      const res = await fetch(endpoint.path, { method: endpoint.method });
      const text = await res.text();
      let formatted = text;
      try { formatted = JSON.stringify(JSON.parse(text), null, 2); } catch {}
      setTestResult({ status: res.status, body: formatted, time: Date.now() - start });
    } catch (err: any) {
      setTestResult({ status: 0, body: err.message, time: Date.now() - start });
    }
  };

  const methodColors: Record<string, string> = {
    GET: "bg-green-100 text-green-700", POST: "bg-blue-100 text-blue-700",
    PUT: "bg-yellow-100 text-yellow-700", PATCH: "bg-orange-100 text-orange-700",
    DELETE: "bg-red-100 text-red-700",
  };

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">API Mocker</h1>
            <p className="text-gray-500">Create mock API endpoints for development</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg">+ New Endpoint</button>
        </div>

        {/* Endpoints */}
        <div className="space-y-3">
          {endpoints.map((ep) => (
            <div key={ep.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
              <div className="p-4 flex items-center gap-4">
                <span className={`text-xs font-bold px-2 py-1 rounded ${methodColors[ep.method] || "bg-gray-100"}`}>{ep.method}</span>
                <code className="font-mono text-sm flex-1">{ep.path}</code>
                <span className="text-xs text-gray-400">{ep.status}</span>
                {ep.delay > 0 && <span className="text-xs text-gray-400">⏱ {ep.delay}ms</span>}
                <button onClick={() => testEndpoint(ep)} className="text-xs bg-green-600 text-white px-3 py-1 rounded">Test</button>
                <button onClick={() => deleteEndpoint(ep.id)} className="text-xs text-red-500">✕</button>
              </div>
              {ep.description && <p className="px-4 pb-2 text-xs text-gray-400">{ep.description}</p>}
              {testingId === ep.id && testResult && (
                <div className="border-t border-gray-200 dark:border-gray-800 p-4 bg-gray-50 dark:bg-gray-800/50">
                  <div className="flex gap-3 text-xs mb-2">
                    <span className={testResult.status >= 200 && testResult.status < 300 ? "text-green-600" : "text-red-600"}>
                      Status: {testResult.status}
                    </span>
                    <span className="text-gray-400">Time: {testResult.time}ms</span>
                  </div>
                  <pre className="text-xs font-mono bg-gray-900 text-green-400 rounded-lg p-3 overflow-x-auto max-h-40">
                    {testResult.body}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add Modal */}
        {showAdd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowAdd(false)}>
            <form onSubmit={handleAdd} onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-900 rounded-xl p-6 w-full max-w-lg shadow-xl space-y-4">
              <h2 className="text-xl font-bold">New Mock Endpoint</h2>
              <div className="grid grid-cols-4 gap-3">
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded border px-3 py-2 dark:bg-gray-800 font-mono">
                  {METHODS.map((m) => <option key={m}>{m}</option>)}
                </select>
                <input type="text" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/api/mock/..." className="col-span-3 rounded border px-3 py-2 font-mono dark:bg-gray-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={status} onChange={(e) => setStatus(parseInt(e.target.value))} className="rounded border px-3 py-2 dark:bg-gray-800">
                  {STATUS_CODES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input type="number" value={delay} onChange={(e) => setDelay(parseInt(e.target.value) || 0)} placeholder="Delay (ms)" className="rounded border px-3 py-2 dark:bg-gray-800" />
              </div>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} placeholder="Response body (JSON)"
                className="w-full rounded border px-3 py-2 font-mono text-sm dark:bg-gray-800" />
              <input type="text" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optional)" className="w-full rounded border px-3 py-2 dark:bg-gray-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Create</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
