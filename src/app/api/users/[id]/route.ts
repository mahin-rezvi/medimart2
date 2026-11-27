import { NextResponse } from "next/server";

export async function PATCH() {
  return NextResponse.json({ message: "User updates are handled through Clerk metadata." });
}