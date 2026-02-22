import { NextRequest, NextResponse } from "next/server";

// In-memory mock store (persists during dev server session)
const mockStore: Map<string, { status: number; body: any; headers: Record<string, string>; delay: number }> = new Map();

// Initialize with some defaults
if (mockStore.size === 0) {
  mockStore.set("GET:/api/mock/users", {
    status: 200,
    body: [
      { id: 1, name: "John Doe", email: "john@example.com" },
      { id: 2, name: "Jane Smith", email: "jane@example.com" },
    ],
    headers: { "Content-Type": "application/json" },
    delay: 0,
  });
  mockStore.set("GET:/api/mock/users/1", {
    status: 200,
    body: { id: 1, name: "John Doe", email: "john@example.com" },
    headers: { "Content-Type": "application/json" },
    delay: 0,
  });
}

async function handler(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const method = request.method;
  const key = `${method}:${path}`;

  const mock = mockStore.get(key);

  if (!mock) {
    return NextResponse.json(
      { error: "No mock configured", path, method, hint: "Configure mocks in the UI" },
      { status: 404 }
    );
  }

  if (mock.delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, mock.delay));
  }

  const headers = new Headers(mock.headers);
  return NextResponse.json(mock.body, { status: mock.status, headers });
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
