# STHLM Kart

Svenskt arkadracingspel för 1–4 personer. Välj förarnamn och en av fyra folkdräktsinspirerade förare. Kör tre varv och vinn dalahästen. Banorna är fria tolkningar av Stockholm. Avstånd, höjdskillnader och gatunät har anpassats till racing.

## Spela

**Kör solo** startar ett lopp mot tre datorförare utan rumskod. Solosimuleringen körs på enheten när spelet har laddats.

**Skapa lopp** öppnar banval och sedan ett rum. Dela inbjudan eller ge kompisarna den fem tecken långa rumskoden. Varje spelare använder sin egen telefon. På startsidan väljer de **Gå med**, eller rumsknappen om de har öppnat en inbjudningslänk. Värden startar när alla är med.

Gasa på rakorna och släpp gasen eller bromsa inför kurvorna. Styr med pilarna. Dra tummen mellan knapparna för att växla. Håll gasen inne och styr in i en kurva i fart för att drifta. Släpp styrningen när indikatorn blir gul och håll kvar gasen för att få boost. När du släpper gasen avbryts boosten och bilen rullar tills den stannar. På tangentbord används WASD eller piltangenterna. Först efter tre varv vinner. Övriga får 45 sekunder på sig efter vinnaren. Maximal tävlingstid är sex minuter.

Toppfarten är ungefär 184 km/h och med boost kan du nå 220 km/h. Går du in i en kurva för fort kan bilen börja sladda. Släpp gasen och styr tillbaka mot körbanan. Det finns inga sargkanter. Trottoaren bromsar bilen och du kan krocka med fasader, träd, stolpar och parkerade bilar. Efter en krasch ställs bilen tillbaka på gatan.

I både sololopp och privata rum kan en polisbil börja jaga en snabb förare. Den jagade ser avståndet och en backspegel. Alla ser polisen på kartan. Håll undan tills jakten tar slut. Vid kontakt med polisen tappar du fart.

| Bana | Hållpunkter |
| --- | --- |
| Stureplansrundan | Svampen, Humlegården, Kungstornen |
| Gamla stan | Skeppsbron, Slottsbacken, Stortorget |
| Södermalm | Slussen, Katarinahissen, Medborgarplatsen |
| Strandvägen | Nybroplan, Dramaten, spårvagn och kaj |
| Vasastan | Odenplan, Gustav Vasa kyrka, Stadsbiblioteket |
| Brovarvet | Centralbron, Riddarholmen, Västerbron, Stadshuset |

Vid banvalet öppnar **Visa karta** en karta med norr uppåt, startflagga och färdriktning. Gator och kajer är förenklade för de korta varven. I loppet visar minikartan spelarna, körriktningen och eventuell polis.

## Kör på eget nätverk

Installera Node.js 24. Kör `npm ci` och `npm run dev` i projektmappen. Öppna den utskrivna adressen för datorns lokala nätverk (t.ex. http://192.168.1.20:3000) på mobilerna som är anslutna till samma wifi. Spelet behöver en modern webbläsare med WebGL 2. Den lokala servern sparar rum i minnet och fungerar utan internet när beroendena installerats.

## Teknik och test

`npm test` testar fysik, målgång, rum, styrning, omspel och solo med simulerade klienter. `npm run build` bygger Worker-modulen med inbäddade resurser i dist/server. D1-bindningen DB använder migreringen i drizzle/. Servern räknar på gemensamma positioner och tider, och varje klient uppskattar rörelser mellan uppdateringar. Fysiken räknas i steg om 1/60 s. Inaktiva rum förfaller efter en timme och rensas när nya rum skapas. Förarnamn och vald dräkt sparas på enheten. Spelarens rumsnyckel lagras separat i flikens sessionStorage för återanslutning efter omladdning. Spelare utan kontakt i 30 sekunder kan förlora sin plats.

## Mobilikon och offlinekörning

Öppna sidan i Safari på iPhone eller Chrome på Android och välj **Lägg på hemskärmen** i spelet. Bekräfta i mobilens meny. Starta sedan från ikonen med internet första gången. Service workern sparar spelets filer för solokörning och lämnar nätverksanrop till /api utanför cachen. Flerspelarläget kräver anslutning.

## Publicering

`npm run build` bygger också webbversionen i `dist/web`. Vercel använder `vercel.json` och skickar /api till samma publicerade Sites-server som originalspelet. Håll Sites-servern publicerad för att behålla flerspelarläget. Vid ändringar av serverlogik eller banor behöver servern och webbversionen uppdateras tillsammans.

På produktionsdomänen sthlm-kart.vercel.app går positionsuppdateringarna direkt till spelservern när webbläsaren tillåter det. Inga cookies skickas. Vid nätverksfel används Vercels /api-väg igen.
