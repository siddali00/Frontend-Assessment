export function sseFromAsyncIterable(source: AsyncIterable<string>) {
  const encoder = new TextEncoder();
  const iterator = source[Symbol.asyncIterator]();

  const stream = new ReadableStream({
    async pull(controller) {
      try {
        const { value, done } = await iterator.next();
        if (done) {
          controller.close();
          return;
        }
        controller.enqueue(encoder.encode(`data: ${value}\n\n`));
      } catch (err) {
        controller.enqueue(encoder.encode(`event: error\ndata: ${String(err)}\n\n`));
        controller.close();
      }
    },
    cancel() {
      if (typeof (iterator as any).return === "function") (iterator as any).return();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
