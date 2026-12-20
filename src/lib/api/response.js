import { NextResponse } from "next/server";

export function jsonOk(data, init = {}) {
  return NextResponse.json(data, { status: 200, ...init });
}

export function jsonCreated(data, init = {}) {
  return NextResponse.json(data, { status: 201, ...init });
}

export function jsonError(message, status = 400, init = {}) {
  return NextResponse.json({ error: message }, { status, ...init });
}
