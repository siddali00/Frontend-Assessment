import { sseFromAsyncIterable } from "../../../src/lib/streaming";
import { runWithTriggerOrE2B } from "../../../src/lib/triggerRunner";

function createAsyncQueue() {
  const queue: Array<string | null> = [];
  let resolveNext: ((r: IteratorResult<string | null>) => void) | null = null;

  return {
    push(value: string | null) {
      if (resolveNext) {
        resolveNext({ value, done: value === null });
        resolveNext = null;
      } else {
        queue.push(value);
      }
    },
    async *iter() {
      while (true) {
        if (queue.length) {
          const v = queue.shift()!;
          if (v === null) return;
          yield v;
          continue;
        }
        const next = await new Promise<IteratorResult<string | null>>((res) => {
          resolveNext = res;
        });
        if (next.done) return;
        yield next.value!;
      }
    },
  };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const code = typeof body?.code === "string" ? body.code : `console.log("REQUIREMENT PASSED");`;

  const q = createAsyncQueue();

  // kick off execution; push logs into queue
  runWithTriggerOrE2B(code, (line) => q.push(line))
    .then((res) => q.push(`__RESULT__:${JSON.stringify(res)}`))
    .catch((err) => q.push(`__ERROR__:${String(err)}`))
    .finally(() => q.push(null));

  return sseFromAsyncIterable(q.iter());
}
