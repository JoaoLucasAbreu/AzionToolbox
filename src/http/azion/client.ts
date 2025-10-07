'use server'
import { cookies } from "next/headers";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3002";

interface AzionRequest {
  method: "GET" | "POST" | "PUT" | "DELETE";
  endpoint: string;
  body?: any;
}

export async function azionHandler({ method, endpoint, body }: AzionRequest) {
  const cookieStore = await cookies()
  
  const token = cookieStore.get('token').value

  const res = await fetch(`${BASE_URL}/api/azion-proxy`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ method, endpoint, body, apiToken: token }),
  });

  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}