import { runInE2B } from "./e2bRunner";

type RunResult = { stdout: string; stderr: string };

export async function runWithTriggerOrE2B(
  code: string,
  onLog?: (line: string) => void
): Promise<RunResult> {
  const triggerUrl = process.env.TRIGGER_DEV_WORKFLOW_URL;

  if (triggerUrl) {
    try {
      const res = await fetch(triggerUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      if (!res.ok) {
        const text = await res.text();
        return { stdout: "", stderr: `trigger.dev request failed: ${res.status} ${text}` };
      }

      if (res.body && onLog) {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const parts = buf.split(/\r?\n/);
          buf = parts.pop() ?? "";
          for (const p of parts) if (p) onLog(p);
        }
      }

      const json = await res.json().catch(() => null);
      return { stdout: json?.stdout ?? "", stderr: json?.stderr ?? "" };
    } catch (err: any) {
      return { stdout: "", stderr: String(err) };
    }
  }

  const result = await runInE2B(code);
  if (onLog) {
    (result.stdout || "").split(/\r?\n/).forEach((l) => l && onLog(l));
    if (result.stderr) onLog(`ERROR: ${result.stderr}`);
  }
  return result;
}
