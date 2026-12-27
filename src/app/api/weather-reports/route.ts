import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { getPoint } from "@/lib/points";
import { missingRelation } from "@/lib/social-remote";
import {
  REPORT_COOLDOWN_MS,
  REPORT_WINDOW_MS,
  isWeatherCondition,
  type WeatherReport,
} from "@/lib/weather-reports";

export async function GET(request: Request) {
  await connection();
  const pointId = new URL(request.url).searchParams.get("pointId");
  if (pointId && !getPoint(pointId)) {
    return Response.json({ reports: [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const supabase = serverSupabase();
  if (!supabase) {
    return Response.json({ reports: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }

  const since = new Date(Date.now() - REPORT_WINDOW_MS).toISOString();
  let query = supabase
    .from("point_weather_reports")
    .select("id,point_id,user_id,condition,created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false });
  if (pointId) query = query.eq("point_id", pointId);

  const { data, error } = await query;
  if (error && missingRelation(error)) {
    return Response.json({ reports: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  if (error) {
    return Response.json({ reports: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }

  return Response.json(
    { reports: (data ?? []).map(fromRow), tableReady: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as { pointId?: string; condition?: string } | null;
  const pointId = body?.pointId ?? "";
  const condition = body?.condition ?? "";
  if (!getPoint(pointId) || !isWeatherCondition(condition)) {
    return Response.json({ error: "Relato inválido." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const supabase = serverSupabase(token);
  if (!supabase) {
    return Response.json({ saved: false, tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  if (!token) {
    return Response.json({ error: "Entre pra avisar a galera como tá aí." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const userId = userData.user?.id;
  if (userError || !userId) {
    return Response.json({ error: "Entre pra avisar a galera como tá aí." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const since = new Date(Date.now() - REPORT_COOLDOWN_MS).toISOString();
  const recent = await supabase
    .from("point_weather_reports")
    .select("id")
    .eq("user_id", userId)
    .eq("point_id", pointId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);

  if (recent.error && missingRelation(recent.error)) {
    return Response.json({ saved: false, tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  if (recent.error) {
    return Response.json({ saved: false, tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }

  const existingId = recent.data?.[0]?.id as string | undefined;
  const write = existingId
    ? await supabase
        .from("point_weather_reports")
        .update({ condition, created_at: new Date().toISOString() })
        .eq("id", existingId)
        .eq("user_id", userId)
    : await supabase.from("point_weather_reports").insert({ point_id: pointId, user_id: userId, condition });

  if (write.error && missingRelation(write.error)) {
    return Response.json({ saved: false, tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  if (write.error) {
    return Response.json({ saved: false, tableReady: true }, { headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ saved: true, tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}

function serverSupabase(token?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
}

function fromRow(row: { id: string; point_id: string; user_id: string; condition: string; created_at: string }): WeatherReport {
  return {
    id: row.id,
    pointId: row.point_id,
    userId: row.user_id,
    condition: row.condition === "chuva" ? "chuva" : "sol",
    createdAt: row.created_at,
  };
}
