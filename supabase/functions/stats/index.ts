// Λεξούλα — fonction « stats » : chiffres de la semaine pour le widget iPhone de Fabien
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.
//
// GET sans clé : rend les totaux de public.review_stats() (mots révisés sur 7 jours, hors admin, jour par jour,
// apprenants actifs). Aucun nom ni donnée par élève. Lecture seule ; réponse gardée 5 minutes en cache.

import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=300",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: HEADERS });
  if (req.method !== "GET") return new Response(JSON.stringify({ error: "GET only" }), { status: 405, headers: HEADERS });
  const { data, error } = await db.rpc("review_stats");
  if (error) return new Response(JSON.stringify({ error: "stats unavailable" }), { status: 500, headers: HEADERS });
  return new Response(JSON.stringify(data), { headers: HEADERS });
});
