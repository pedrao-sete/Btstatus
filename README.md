# Bora Pro Play

Free mobile-first PWA for beach tennis in Santos/SP, Brazil. The first delivery is the installable shell, the point list and map, and a same-day weather verdict per point. The second delivery adds login, check-in, and intent to play.

UI copy is pt-BR. There is no nickname, avatar, profile, or friends yet. Check-ins and intents stay out of the static catalog in `src/lib/points.ts`.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS. `npm run build` is enough for Vercel; there is no extra platform config.

```bash
npm install
npm run dev
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

## Points

| Point | Kind | Coordinate | How it was obtained |
| --- | --- | --- | --- |
| Arena Santista de Beach Tennis, R. Batista Pereira 313, Macuco | arena | -23.959173, -46.317490 | Esri World Geocoder point-address for “Rua Baptista Pereira 313, Macuco, Santos” (the Correios spelling of the street). Nominatim has the street as “Rua Doutor Batista Pereira” (OSM way 1025315824) but no door number. Reverse geocoding the point-address lands on that way. A nearby Esri POI named “Arena Santista de Beach Tennis” is about 15 m away (-23.959221, -46.317401). |
| Família Beach Tennis Oficial, R. Conselheiro João Alfredo 281, Macuco | arena | -23.960964, -46.312347 | Esri World Geocoder point-address, score 98.72, “Rua Conselheiro Joao Alfredo 281”, CEP 11015-220 (ViaCEP: Rua Conselheiro João Alfredo, Macuco). OSM maps the same street as “Rua João Alfredo” (ways 359695870 and 195729016). Nominatim reverse of this coordinate returns that street. Neighboring point-addresses (50 and 200) fall along the same ways as the number increases. |
| Point do Lelis, beach at Canal 1 | beach | -23.9704177, -46.3456649 | OpenStreetMap. Southern vertex of waterway “Canal 1” (way 368068231), coincident with the coastline, in Pompéia / José Menino. Queried through the public Overpass instance at overpass.openstreetmap.fr (planet timestamp 2026-11-28). |
| Point do Italiano, beach in front of Av. Conselheiro Nébias | beach | -23.9734367, -46.3239932 | On the sand, 8 m seaward of the landward edge of Praia do Boqueirão. That edge is OSM way 359695716, outer of relation 5353923 (natural=beach). The old pin was the waterline on coastline way 190679021 (-23.9747005, -46.3243877), 146 m closer to the sea. |
| Arena BTS, R. Alexandre Martins 80, Aparecida (Praiamar Shopping, G4; same place as Arena EVO) | arena | -23.9774575, -46.3093253 | OSM Nominatim centroid of Praiamar Shopping. This is the mall centroid, not an exact court position. |

The brief also described Point do Italiano as between Canal 4 and Canal 5. On OSM the numbered canal mouths put the Nébias shoreline between Canal 3 (-46.329544) and Canal 4 (-46.322551), about 170 m west of the Canal 4 mouth, not between Canal 4 and Canal 5. The pin uses the avenue landmark, which is unambiguous on the map and matches how the spot is usually named (Conselheiro Nébias, Boqueirão). It is not a midpoint invented between Canal 4 and Canal 5.

Arena BTS is the only `covered: true` point. Its verdict ignores rain and still uses the wind, temperature, and cloud cutoffs. It has 5 courts, 3 covered, so a rainy day says the covered courts still play instead of "Praia só até". The other points stay uncovered.

## Weather

Forecasts come from the [Open-Meteo](https://open-meteo.com/) free API. No API key.

Open-Meteo’s [terms](https://open-meteo.com/en/terms) allow the free API for non-commercial use (under 10,000 calls/day) and require the [CC BY 4.0](https://open-meteo.com/en/license) attribution. **Bora Pro Play is a free non-commercial app**: no subscription, no ads. The screens credit “Clima por Open-Meteo”.

`/api/weather` asks for all four points in one request (`America/Sao_Paulo`). Rain is the hourly millimetres at the clock hour (mm/h), not the daily total. If the API fails or the payload is incomplete, the UI shows an error and a retry. It does not invent a temperature or a verdict.

The labels and cutoffs live in `src/lib/verdict-rules.ts` so they can be edited in one place. The final level is the worst variable. Wind by itself never reaches “não recomendado” (above 35 km/h it stays “arriscado”). Cloud cover never goes past “bom”.

| | ótimo pra play | bom pra play | arriscado | não recomendado |
| --- | --- | --- | --- | --- |
| Vento | ≤ 12 km/h | 13–20 | 21–35, and above 35 (capped) | — |
| Chuva na hora | 0 mm/h | ≤ 0,2 | > 0,2 e < 1 | ≥ 1 |
| Temperatura | 22–30 °C | 18–21 ou 31–34 | < 18 ou 35–37 | ≥ 38 |
| Nuvem | ≤ 40% | > 40% | — | — |

## PWA

The visible name, the document title, and the manifest `name` / `short_name` all read `APP_NAME` in `src/lib/brand.ts`. It is **Bora Pro Play** for now (the old name was btstatus). Renaming the app is that one string. The logo is the plain text placeholder in `src/components/logo.tsx`.

`src/app/manifest.ts` is `standalone`, theme `#0A4A8F`, background `#FFFBF2`. Icons in `public/icons/` are the designer’s pin marks (`marca/`). `public/sw.js` is a service worker with a fetch handler: it precaches the shell and same-origin assets, and it does **not** cache `/api/weather`. Offline, the shell opens and the weather block shows the error state.

## Design

The low-poly look is driven by `src/styles/tokens.css` (from the design delivery) and `src/styles/lowpoly.css`. Illustrations live in `public/ilustracoes/`. Band labels on screen are “ótimo pro play”, “bom pro play”, “arriscado”, and “não recomendado”. The scoring cutoffs stay in `src/lib/verdict-rules.ts`. The header logo is plain text from `APP_NAME`. Counts of players, friends, and points in the mockups are not seeded.

## Map

MapLibre GL with `src/styles/map-style.json` and OpenFreeMap vector tiles. No API key. The “© OpenStreetMap” credit stays on the map. Tap a pin for the summary sheet and “Ver point”.

Point do Italiano is still open. The app keeps the shoreline in front of Av. Conselheiro Nébias (between canals 3 and 4). `mapa/pins-geo.json` places it between canals 4 and 5. There is a TODO on that coordinate in `src/lib/points.ts`. Do not swap it until the owner decides.

## Entrega 3 — amigos e gamificação

Migration, run by hand in the Supabase SQL editor (the whole file, safe to run again): `supabase/migrations/20261217000000_social.sql`. It creates profiles, friendships, matches, the XP ledger, and achievements. The browser cannot insert XP. Check-in points are granted by a trigger; a confirmed score is granted by `confirm_match`.

Provisional numbers (check-in +10, score +5, win +3, intent kept +5, achievement +20, levels 0/150/400/800/1500, one confirmation, 48 hours, super tie-break on, scores with non-friends off) live in `src/lib/play-config.ts` and are repeated in that SQL file. Química is `round(100*(vitórias+2)/(jogos+4))` from confirmed scores only, hidden until 3 games, and always labeled with the game count. Self-assessment never enters points, ranking, or química. XP only adds. The weekly ranking resets Monday 00:00 America/Sao_Paulo.

Demo friends exist only when `next dev` is running with `NEXT_PUBLIC_DEV_AUTH=1`. Production ignores that flag and does not seed users.

## Login, check-in, and intent

Weather cutoffs are unchanged. Login, check-in, and “vou jogar” are new routes and do not rewrite the verdict.

Configurable numbers live in `src/lib/play-config.ts`:

| Setting | Default |
| --- | --- |
| Check-in radius | 200 m |
| GPS accuracy that asks the player to try again | 50 m |
| Points per accepted check-in | +10 |
| One check-in per point per local day | on, until the points rule exists |
| Magic link lifetime | 15 minutes |
| Resend wait | 60 seconds |
| “Chamar amigos” | Web Share API, then copy the link. Invite text is a placeholder. |

Counts are distinct players from stored check-ins (today, America/Sao_Paulo) and intents (same point, local day, and hour). Zero stays zero. The UI does not invent friends or a points total.

### What Pedrão has to create

Nothing is provisioned yet. Until the variables below exist, production shows “Login ainda não configurado” and does not create users.

1. A free [Supabase](https://supabase.com/) project.
2. In that project, Authentication → Providers → Email enabled (magic link, no password).
3. Authentication → Providers → Google, using a Google Cloud OAuth client (Web). Authorized JavaScript origins: the Vercel URL and `http://localhost:3000`. Authorized redirect URI in Google: the Supabase callback (`https://<project-ref>.supabase.co/auth/v1/callback`).
4. In Supabase URL configuration, add the site origin and `https://<the-app>/entrar/callback` (and `http://localhost:3000/entrar/callback` for local Supabase tests) as redirect URLs.
5. Run `supabase/migrations/20261215000000_presence.sql` in the SQL editor. It creates `check_ins` and `play_intents` with row level security: any signed-in player can read them; only the owner can insert, and only the owner can update or delete an intent.
6. Put these in the host environment (Vercel and `.env.local`). `.env.example` lists the names. Do not commit values.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
```

Google sign-in uses the official Google Identity Services button when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set, then `signInWithIdToken` on Supabase. Email uses `signInWithOtp` and returns to `/entrar/callback`.

### Local mode (no accounts)

`NEXT_PUBLIC_DEV_AUTH=1` stores the session, the magic link, check-ins, and intents in `localStorage` (`bpp-dev-auth-v1`). It is for `next dev` only. A production build (`NODE_ENV=production`) ignores the flag even if it is set. `?devGps=near` and `?devGps=far` place a fake GPS fix 37 m and 1,5 km north of the chosen point, and only while that dev flag is on. They are not used in production.
