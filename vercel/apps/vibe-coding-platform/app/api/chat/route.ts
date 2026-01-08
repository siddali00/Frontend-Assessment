import { streamText } from "ai";
// Change this import based on your LLM choice:
// - For OpenAI: import { openai } from "@ai-sdk/openai";
// - For Claude: import { anthropic } from "@ai-sdk/anthropic";
// - For any other: see https://sdk.vercel.ai/docs/reference/models
import { openai } from "@ai-sdk/openai";
import { NextResponse } from "next/server";
import { runWithTriggerOrE2B } from "../../../src/lib/triggerRunner";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  // Route 1: Code execution (if 'code' field present)
  if (typeof body?.code === "string") {
    const logs: string[] = [];
    const result = await runWithTriggerOrE2B(body.code, (line) => logs.push(line));
    return NextResponse.json({ ...result, logs });
  }

  // Route 2: Chat completion (if 'messages' field present)
  if (Array.isArray(body?.messages)) {
    try {
      const result = await streamText({
        model: openai("gpt-4o-mini"),
        messages: body.messages,
      });
      return result.toTextStreamResponse();
    } catch (error: any) {
      // Check if it's an auth error
      if (error.message?.includes("401") || error.message?.includes("Unauthorized")) {
        return NextResponse.json(
          {
            error: "Authentication failed. Check your OPENAI_API_KEY in .env.local",
            details: error.message,
          },
          { status: 401 }
        );
      }
      
      // Other errors
      return NextResponse.json(
        {
          error: "Chat completion failed",
          details: error.message,
          hint: "Make sure you have OPENAI_API_KEY set in .env.local (get it from https://platform.openai.com/account/api-keys)",
        },
        { status: 500 }
      );
    }
  }

  // Default: Return error
  return NextResponse.json(
    { error: "Invalid request. Provide either 'code' or 'messages' field." },
    { status: 400 }
  );
}
