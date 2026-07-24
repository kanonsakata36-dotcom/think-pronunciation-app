export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import Groq from "groq-sdk";

export async function GET() {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY が設定されていません" },
      { status: 500 }
    );
  }

  const keyPreview = apiKey.slice(0, 8) + "..." + apiKey.slice(-4);

  try {
    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: "Reply with just the word OK" }],
      max_tokens: 10,
    });
    const text = completion.choices[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({ status: "ok", response: text, keyPreview });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ status: "error", error: msg, keyPreview }, { status: 500 });
  }
}
