// src/app/api/azion-proxy/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { apiToken, method, endpoint, body } = await req.json();

    if (!apiToken) return NextResponse.json({ error: "API token required" }, { status: 400 });
    if (!endpoint) return NextResponse.json({ error: "Endpoint required" }, { status: 400 });

    const azionBaseUrl = "https://api.azion.com";
    const fullUrl = endpoint.startsWith("http") ? endpoint : `${azionBaseUrl}${endpoint}`;

    const azionHeaders: Record<string, string> = {
      "Authorization": `Token ${apiToken}`,
      "Accept": "application/json",
    };

    const requestBody = body ? JSON.stringify(body) : undefined;
    if (requestBody) azionHeaders["Content-Type"] = "application/json";

    const response = await fetch(fullUrl, { method, headers: azionHeaders, body: requestBody });
    const text = await response.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    return NextResponse.json(data, {
      status: response.status,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Proxy error", details: err.message }, { status: 500 });
  }
}

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    },
  });
}
