'use client';

import { useState } from 'react';

export default function TestPage() {
  const [code, setCode] = useState('console.log("Hello World");');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const runChat = async () => {
    setLoading(true);
    setResult(null);
    setLogs([]);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      setResult(json);
    } catch (err) {
      setResult({ error: String(err) });
    }
    setLoading(false);
  };

  const runStream = async () => {
    setLoading(true);
    setResult(null);
    setLogs([]);
    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      if (!res.ok) {
        setResult({ error: `HTTP ${res.status}` });
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line) continue;
          const data = line.replace(/^data:\s*/, '').trim();
          if (!data) continue;

          if (data.startsWith('__RESULT__:')) {
            try {
              setResult(JSON.parse(data.slice('__RESULT__:'.length)));
            } catch {
              setLogs((p) => [...p, `Final result: ${data}`]);
            }
          } else if (data.startsWith('__ERROR__:')) {
            setLogs((p) => [...p, `ERROR: ${data.slice('__ERROR__:'.length)}`]);
          } else {
            setLogs((p) => [...p, data]);
          }
        }
      }
    } catch (err) {
      setResult({ error: String(err) });
    }
    setLoading(false);
  };

  const testCases = [
    { name: 'Simple Log', code: 'console.log("Hello World");' },
    { name: 'Math', code: 'console.log("2 + 2 =", 2+2);' },
    { name: 'Error', code: 'throw new Error("Test error");' },
    { name: 'Multiple Logs', code: 'console.log("Line1"); console.log("Line2");' },
  ];

  return (
    <div style={{ fontFamily: 'monospace', padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
      <h1>🧪 Trigger.dev + e2b Integration Tests</h1>

      <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#f0f0f0', borderRadius: '4px' }}>
        <h3>Requirements Status</h3>
        <ul style={{ margin: 0 }}>
          <li>✅ Trigger.dev + e2b integration (with e2b fallback)</li>
          <li>✅ Real-time output & error handling</li>
          <li>✅ Clean modular TypeScript architecture</li>
          <li>✅ README with setup & choices</li>
          <li>⚠️ Cursor AI (developed with Claude)</li>
          <li>⏳ GitHub repo & deployment (in progress)</li>
        </ul>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label>Code to execute:</label>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={{ width: '100%', height: '100px', padding: '8px', fontFamily: 'monospace' }}
        />
      </div>

      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          onClick={runChat}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#0070f3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          Run (JSON)
        </button>

        <button
          onClick={runStream}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#00b81a',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          Run (Stream/SSE)
        </button>

        {loading && <span>⏳ Running...</span>}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Quick Test Cases</h3>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {testCases.map((tc) => (
            <button
              key={tc.name}
              onClick={() => setCode(tc.code)}
              style={{
                padding: '8px 12px',
                backgroundColor: '#f0f0f0',
                border: '1px solid #ccc',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              {tc.name}
            </button>
          ))}
        </div>
      </div>

      {logs.length > 0 && (
        <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#f8f8f8', borderRadius: '4px' }}>
          <h3>📋 Realtime Logs</h3>
          <div style={{ maxHeight: '200px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {logs.map((log, i) => (
              <div key={i}>{log}</div>
            ))}
          </div>
        </div>
      )}

      {result && (
        <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '4px' }}>
          <h3>📊 Result</h3>
          <pre style={{ maxHeight: '300px', overflow: 'auto', backgroundColor: '#fff' }}>
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}

      <div style={{ marginTop: '40px', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px', fontSize: '12px' }}>
        <h4>Architecture</h4>
        <ul style={{ margin: 0 }}>
          <li>API: <code>/api/chat</code> - JSON response with logs</li>
          <li>API: <code>/api/chat/stream</code> - Server-Sent Events (SSE) streaming</li>
          <li>Lib: <code>src/lib/e2bRunner.ts</code> - e2b sandbox executor (with mock fallback)</li>
          <li>Lib: <code>src/lib/triggerRunner.ts</code> - Trigger.dev shim (falls back to e2b)</li>
          <li>Lib: <code>src/lib/streaming.ts</code> - SSE response helper</li>
        </ul>
      </div>
    </div>
  );
}
