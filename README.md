# STHLM Kart

Ett svenskt arkadracingspel för 1–4 spelare. Kör tre varv på Stureplan, i Gamla stan, på Södermalm eller längs Strandvägen. Banorna är stiliserade tolkningar av platserna.

## Spela

Välj ett namn och en dräkt. Värden väljer **Skapa lopp**, bana och **Skapa rum**. De andra öppnar samma spelsida, väljer **Gå med** och skriver rumskoden. Värden startar när alla är med. Solo ger tre datorstyrda motståndare.

Håll inne gas och styr med pilarna. Driftknappen på mobilen ger samtidigt gas. Håll drift medan du svänger och släpp vid gul indikator för boost. På tangentbord används WASD eller piltangenterna och mellanslag för drift. Först efter tre varv vinner. Övriga får 45 sekunder på sig efter vinnaren. Maximal tävlingstid är sex minuter.

## Kör på eget nätverk

Installera Node.js 24. Kör `npm ci` och `npm run dev` i projektmappen. Öppna den utskrivna adressen för datorns lokala nätverk (t.ex. http://192.168.1.20:3000) på mobilerna som är anslutna till samma wifi. Spelet behöver en modern webbläsare med WebGL 2. Den lokala servern sparar rum i minnet och fungerar utan internet när beroendena installerats.

## Teknik och test

`npm test` testar fysik, målgång, rum och återspel med simulerade klienter. `npm run build` bygger Worker-modulen med inbäddade resurser i dist/server. D1-bindningen DB använder migreringen i drizzle/. Servern räknar på gemensamma positioner och tider, och varje klient uppskattar rörelser mellan uppdateringar. Inaktiva rum förfaller efter en timme och rensas när nya rum skapas. Förarnamn och vald dräkt sparas på enheten. Omladdning av sidan avslutar den lokala spelsessionen.
