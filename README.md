# avraror.no – versjon 2 (desember 2026)

Ny, ren utgave av nettsiden til Avra Rør AS. Den erstatter den statiske WordPress-kopien fra Sidesone (3 900 filer og 115 MB) med 5 sider og ca. 1 MB.

## Innhold

| Fil / mappe | Hva |
|---|---|
| `site/*.html` | Sidene: forside, tjenester, om oss, gratis befaring, personvern, 404 |
| `site/assets/style.css` | All design i én fil |
| `site/assets/site.js` | Mobilmeny, skjema og samtykke til Google Ads |
| `site/assets/img/` | Bilder (WebP) og logo |
| `site/assets/fonts/` | Skrifttypen Figtree, lagret lokalt (ingen Google Fonts, bra for personvern) |
| `server.js` | Express-server: viser sidene, sender skjemaet på e-post og videresender gamle adresser |

## Endre tekst

Tekstene står rett i HTML-filene. Topp- og bunnmenyen er lik på alle sidene, så endrer du telefonnummer eller adresse, må du endre det i alle filene.

## Kontaktskjemaet (Google Workspace)

Skjemaet sender e-post via deres egen Google-konto, ikke via Sidesone.

1. Slå på 2-trinns verifisering på kontoen som skal sende.
2. Lag et app-passord: Google-konto → Sikkerhet → App-passord.
3. Kopier `.env.example` til `.env` og fyll inn `SMTP_USER` (avsenderkontoen), `SMTP_PASS` (app-passordet) og `CONTACT_TO` (hvem som skal motta).

Hvis app-passord er slått av for organisasjonen, kan det slås på i Google Admin. Et alternativ er å bruke SMTP-relé (`smtp-relay.gmail.com`).

## Kjøre lokalt

```
npm install
cp .env.example .env
npm start        # http://localhost:3000
```

Eller med Docker:

```
docker build -t avra-ror .
docker run -p 3000:3000 --env-file .env avra-ror
```

## Flytte fra Sidesone

1. Sett opp hosting som kan kjøre Node 20 eller Docker, med SSL (https).
2. Last opp pakken, legg inn `.env` og start.
3. Test alle sidene og send en test fra skjemaet.
4. Hos one.com: endre A-recordene for `avraror.no` og `www.avraror.no` til den nye serveren. **Ikke rør MX-recordene** (e-posten går via Google).
5. Gi Sidesone beskjed, så kan de skru av sin server.
6. Legg inn `https://avraror.no/sitemap.xml` i Google Search Console.

Gamle adresser (`/tjenester/`, `/om-oss/`, `/gratis-befaring/`, `/omrader/`, `/blogg/`) blir videresendt med 301 til de nye sidene, så plasseringen i Google ikke går tapt.

## Google Ads

Taggen `AW-17847342826` lastes bare etter at den besøkende har trykket «Godta» (krav i ekomloven fra 2025). ID-en står øverst i `site/assets/site.js`. Sjekk at den hører til deres egen Ads-konto.
