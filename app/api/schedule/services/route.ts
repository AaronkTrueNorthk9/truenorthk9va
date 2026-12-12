import { NextResponse } from "next/server";
import { schedServices } from "@/lib/schedule/services";
export async function GET() { return NextResponse.json({ services: schedServices }); }
