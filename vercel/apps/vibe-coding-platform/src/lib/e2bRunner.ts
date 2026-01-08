import { Sandbox } from "e2b";

// Mock mode for testing without e2b API key
const USE_MOCK = !process.env.E2B_API_KEY && process.env.NODE_ENV !== "production";

async function runInMockSandbox(code: string) {
  // Simple mock: just evaluate code in Node context
  return new Promise<{ stdout: string; stderr: string }>((resolve) => {
    const oldLog = console.log;
    const oldErr = console.error;
    const logs: string[] = [];
    const errs: string[] = [];

    console.log = (...args: any[]) => {
      logs.push(args.map(String).join(" "));
    };
    console.error = (...args: any[]) => {
      errs.push(args.map(String).join(" "));
    };

    try {
      eval(code);
      resolve({
        stdout: logs.join("\n"),
        stderr: errs.join("\n"),
      });
    } catch (err: any) {
      resolve({
        stdout: logs.join("\n"),
        stderr: errs.length ? errs.join("\n") : String(err),
      });
    } finally {
      console.log = oldLog;
      console.error = oldErr;
    }
  });
}

export async function runInE2B(code: string) {
  if (USE_MOCK) {
    return runInMockSandbox(code);
  }

  try {
    const sandbox = await Sandbox.create();

    // e2b SDK typing workaround
    const result = await (sandbox as any).exec({
      cmd: ["node", "-e", code],
    });

    await (sandbox as any).kill();

    return {
      stdout: result?.stdout ?? "",
      stderr: result?.stderr ?? "",
    };
  } catch (err: any) {
    // If e2b fails (e.g., no API key), fall back to mock
    if (err.message?.includes("authorization") || err.message?.includes("credentials")) {
      return runInMockSandbox(code);
    }
    throw err;
  }
}
