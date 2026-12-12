# Gjett julefilmen – 13. desember

Spilleren skriver inn navn og mobilnummer, leser reglene og spiller to deler:

- **Del 1, farger:** Tre faste runder med fire filmer hver. I hver runde trekkes én av de fire tilfeldig, og spilleren ser fargepaletten og gjetter hvilken av de fire det er.
- **Del 2, tidspunkt:** Tre tilfeldige filmer. Spilleren velger ett av ti tidspunkter, ser bildet fra det minuttet og gjetter filmen.

Det er **10 sekunder** per bilde. I del 2 går klokka først fra bildet vises. Med **4 av 6** riktige er spilleren med i trekningen. Serveren sjekker selv at svaret kom i tide.

## Del 1: rundene

`runderDel1` i `frontend/content/julefilm/filmer.json` bestemmer hvilke fire mapper som hører til hver runde. Hver mappe i en runde trenger:

1. `palett.webp`, `palett.png` eller `palett.jpg` i `frontend/content/julefilm/filmer/<mappe>/`
2. en `tittel` under `filmer` i `filmer.json`. Det er den spilleren ser som svaralternativ:

   ```json
   { "tittel": "Home Alone", "mappe": "home-alone" }
   ```

De fire filmene i en runde bør ha paletter det går an å skille fra hverandre.

## Del 2: stillbilder

Legg ti bilder i mappen til en film, der filnavnet er minuttet: `5.jpg`, `12.jpg` … `95.jpg`. Minst tre filmer trenger dette. Det kan være de samme filmene som i del 1 eller andre. Svaralternativene hentes fra alle titlene og fra `ekstraFilmer`, så bruk originaltitler overalt.

## Sjekk

Kjør `npm run julefilm:sjekk`. Konkurransen starter ikke på den ekte siden før alt er på plass. Lokalt (`npm run dev`) vises plassholdere der noe mangler.

Bilder kan være maks 3 MB, men under 500 kB laster raskere.

| Felt                  | Betydning                                    |
| --------------------- | -------------------------------------------- |
| `sekunderPerSporsmal` | Tid per bilde (10)                           |
| `runderDel1`          | Rundene i del 1, fire mapper i hver          |
| `filmerDel2`          | Runder i del 2 (3)                           |
| `tidspunkterPerFilm`  | Tidspunkter å velge mellom i del 2 (10)      |
| `riktigeForTrekning`  | Riktige totalt som trengs for trekningen (4) |
| `svaralternativer`    | Antall filmalternativer i del 2 (4)          |
| `ekstraFilmer`        | Ekstra titler brukt som feil svar i del 2    |

Endres antallet runder eller riktige, må også reglene i `Challenge.tsx` og teksten i `content/advent.json` oppdateres.

## Hvordan det henger sammen

- `Challenge.tsx` er skjermbildet i popupen.
- `server/julefilm.ts` er spillmotoren. Den leser filmmappene, og fasiten sendes aldri til nettleseren. Bildene sendes som data-URL uten filnavn, og alt spilleren har svart, ligger i et kryptert spilltoken.
- `server/julefilm-check.ts` er sjekkskriptet bak `npm run julefilm:sjekk`.
- `api/julefilm.ts` er Vercel-funksjonen. `vercel.json` sørger for at `content/julefilm/` blir med i funksjonen.

## Lagring (Vercel Blob)

Samme lager, nøkkel og lagringsfunksjon (`saveCompletion` i `api/dodle.ts`) som dotillion og Dodle. Som i Dodle lagres bare spill med **4 av 6 eller mer**, og bare **det første godkjente resultatet** per mobilnummer beholdes. Med færre riktige lagres ingenting, og spilleren kan prøve igjen. Filene ligger i `julefilm/submissions/`:

```json
{
  "id": "…",
  "name": "Kari Nordmann",
  "mobile": "+4791234567",
  "score": 4,
  "challenge": "julefilm-2026-12-13",
  "completed": true,
  "completedAt": "2026-12-13T10:00:00.000Z"
}
```

Som i dotillion lagres bare navn, nummer og `score` (antall riktige av 6), ikke svarene. Alle filene er med i trekningen. Nedlastede filer kan leses med `node scripts/read-dodle-result.mjs fil.json`.

Feiler lagringen, får spilleren knappen «Lagre på nytt».

`npm run dev` lagrer i samme Blob-lager som Dodle og dotillion når `BLOB_READ_WRITE_TOKEN` står i `frontend/.env.local`. Uten token kjøres spillet som lokal test, og ingenting lagres. Vil du teste en luke lokalt før den er publisert, legg datoen i `devOpenDays` i `vite.config.ts`.

## Publisering

Luken er publisert (`status: "published"` for `2026-12-13` i `content/advent.json`). API-et avviser spill når luken ikke er publisert. Når konkurransen er over, sett den til `"finished"`.

## Begrensninger

Det er ingen innlogging, så navn og nummer er selvoppgitt, og den som avbryter før siste film, har ikke brukt opp forsøket sitt. En teknisk bruker kan i teorien prøve flere svar fra samme spilltoken innenfor tidsfristen. Trengs strengere kontroll, må spilltilstanden lagres på serveren.

Teksten om bruk av mobilnummer i skjemaet bør sjekkes mot det dere faktisk gjør med opplysningene.
