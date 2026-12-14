

import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

export async function POST(request) {
  const authResult = await requireAuth(request);
  if (authResult.error) return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  try {
    const { query, variables } = await request.json();

    const response = await fetch("https://backboard.railway.app/graphql/v2", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.RAILWAY_API_TOKEN}`, // server-only Railway credential
      },
      body: JSON.stringify({ query, variables }),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to fetch Railway API", details: err.message },
      { status: 500 }
    );
  }
}
