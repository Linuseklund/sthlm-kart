# STHLM Kart

Svenskt arkadracingspel för 1–4 personer. Välj förarnamn och en av fyra folkdräktsinspirerade förare. Först över mål vinner dalahästen. Alla sex banorna bygger på Stockholms gatunät och byggnadskonturer från OpenStreetMap.

## Spela

**Kör solo** startar ett lopp mot tre datorförare utan rumskod. Solosimuleringen körs på enheten när spelet har laddats.

**Skapa lopp** öppnar banval och sedan ett rum. Dela inbjudan eller ge kompisarna den fem tecken långa rumskoden. Varje spelare använder sin egen telefon. På startsidan väljer de **Gå med**, eller rumsknappen om de har öppnat en inbjudningslänk. Värden startar när alla är med.

När alla i rummet har uppdaterat spelet står det **Direktstyrning** under Stureplan. Om en äldre version visas kan den spelaren stänga spelet, öppna det igen och gå med i ett nytt rum. Äldre versioner kan fortfarande tävla med den tidigare synkroniseringen.

Gasa på rakorna och släpp gasen eller bromsa inför kurvorna. Välj Pilar eller Spak på startsidan. Du kan även byta i menyn under ett lopp. Dra tummen mellan pilarna för att växla riktning. Med spaken ger små rörelser i sidled mjuka svängar och ytterlägena fullt rattutslag. Håll gasen inne och styr bestämt in i en kurva i fart för att drifta. Styr emot kort för att räta upp bilen utan att förlora laddningen. Släpp styrningen när indikatorn blir gul och håll kvar gasen för att få boost. När du släpper gasen avbryts boosten och bilen rullar tills den stannar. På tangentbord används WASD eller piltangenterna. Övriga får upp till 45 sekunder på sig efter vinnaren, 75 sekunder på Brovarvet. Tidsgränsen är sex minuter, på Brovarvet drygt åtta minuter.

Gasen bygger upp dragkraften gradvis. På plan väg når karten ungefär 17 km/h efter en sekund, 44 km/h efter två och 100 km/h på 4,2 sekunder. Luftmotståndet ökar med farten. Korta styrtryck ger små korrigeringar på rakorna. Håll kvar pilen eller spaken för att svänga snävt. Toppfarten är ungefär 184 km/h och med boost kan du nå 220 km/h. Går du in i en kurva för fort kan bilen börja sladda. Släpp gasen och styr tillbaka mot körbanan. Det finns inga sargkanter. Trottoaren bromsar bilen och du kan krocka med fasader, träd, stolpar och parkerade bilar. Vid en krock tappar karten fart och studsar tillbaka mot körbanan. Det går att bromsa under studsen. Hamnar karten i vattnet lyfts den tillbaka till bron.

I både sololopp och privata rum kan en polisbil börja jaga en snabb förare. Den jagade ser avståndet och en backspegel. Alla ser polisen på kartan. Håll undan tills jakten tar slut. Vid kontakt med polisen tappar du fart.

| Bana | Längd | Varv | Hållpunkter |
| --- | ---: | ---: | --- |
| Stureplansrundan | 1107 m | 3 | Svampen, Humlegården, Östermalmstorg |
| Gamla stan | 1516 m | 3 | Skeppsbron, Slottsbacken, Stortorget |
| Södermalm | 2576 m | 2 | Slussen, Katarinahissen, Medborgarplatsen |
| Strandvägen | 2548 m | 2 | Nybroplan, Dramaten, spårvagn och kaj |
| Vasastan | 1116 m | 3 | Odenplan, Gustaf Vasa kyrka, Stadsbiblioteket |
| Brovarvet | 7577 m | 1 | Centralbron, Riddarholmen, Västerbron, Stadshuset |

Vid banvalet öppnar **Visa karta** en karta med norr uppåt, startflagga och färdriktning. Kartan och körvyn använder samma koordinater i meter. I loppet visar minikartan spelarna, körriktningen och eventuell polis.

## Kartdata och licens

Kartdata © [OpenStreetMaps bidragsgivare](https://www.openstreetmap.org/copyright), hämtade via [BBBike Stockholm](https://download.bbbike.org/osm/bbbike/Stockholm/Stockholm.osm.pbf). Den bearbetade databasen finns i [src/geo på GitHub](https://github.com/Linuseklund/sthlm-kart/tree/main/src/geo) och delas under [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

`path*.json` innehåller rundor på det kartlagda vägnätet, gatunamn, korsningar och avstånd till fasader. `city*.json` innehåller byggnadskonturer, sidogator, parker, träd och vatten. Plan geometri har origo vid 59,33° N och 18,07° Ö. X växer österut och Z söderut. Linjer och polygoner lagras i femtedels meter. Träd och avlägsna hus har heltalskoordinater i meter.

Bankartan använder de ursprungliga vägpunkterna. Den körbara mittlinjen rundas av i skarpa svängar. I denna version ligger 99,8 % av de 16 440 mätpunkterna inom en meter från den valda rutten i källan. Största uppmätta avvikelsen är cirka 1,2 meter. Detta mäter bearbetningen av kartan, inte avvikelsen från en fysisk inmätning. Gatubredd och körfält utgår från kartan. För att ge fyra kartar plats att köra om har vi breddat körbanan där fasaderna tillåter det. Medelbredden varierar mellan 12,7 och 16,9 meter per bana. Trottoarer, cykelställ och planteringar följer den nya bredden. Vissa träd har flyttats ut eller utelämnats för att ge plats. Färjor, uteserveringar, åskådare och extra träd i parker ingår i spelets scenografi. Upplösningen justeras under loppet efter bildfrekvensen. Spelrutten kan gå mot enkelriktat, på gågator och över torg. I Gamla stans smalaste gränder sänks hastigheten och kartarna kör på led. Fasaderna är stiliserade. Höjder som saknas i underlaget uppskattas och broar, tunnlar, marknivåer, möblering och vissa landmärken är modellerade för spelet. Använd inte banorna för navigering.

### Generera om data

Det vanliga spelbygget använder de färdiga JSON-filerna. För att bearbeta en ny karta lokalt, kör följande i en separat Python-miljö från projektroten.

```sh
python -m pip install osmium "shapely>=2.1" networkx numpy
curl -fLO https://download.bbbike.org/osm/bbbike/Stockholm/Stockholm.osm.pbf
python tools/extract.py Stockholm.osm.pbf stockholm.pk
python tools/export.py stockholm.pk
npm test
```

Använd bara den lokalt genererade mellanfilen med pickle. Nya kartversioner kan ändra vägval. Kontrollera även skyltar, kameror, broarnas längd och landmärken när avstånden ändras.

## Mått och 3D-modeller

En enhet motsvarar en meter. Förebilden är en vuxen tävlingskart. Modellmåtten är 1,90 m längd, 1,40 m bredd över bakdäcken, 1,05 m hjulbas, 32 mm ramrör och 35 mm markfrigång. Framdäcken har diametern 254 mm och bakdäcken 280 mm. Ramen, de välvda plastkåporna, sätet, motorn, avgasröret och däckens tvärsnitt genereras i kod. Kontakt mellan kartar beräknas med längd och bredd i banans koordinater. Förarna och kläderna är stiliserade.

Taket följer husets ytterväggar och öppningar för innergårdar. Programmet beräknar takfall, taklister och murade skorstenar från konturen. På större fasadytor längs banan ligger glaset upp till 21 cm innanför väggen. Takvinklar, skorstenarnas placering och fönsterdjup är modellval. Enklare fasader används på avstånd.

Gatsten, fönsterspröjs, listverk, skorstenskrön och kartens fjädrar ritas med instancing. Varje sort delar en modell och får små variationer med bestämda slumptal så att de ser likadana ut för alla förare. Spelet byter ut detaljerna runt kameran under färden. Ytorna har egna värden för färg, råhet och metallhalt. Ett gemensamt texturmönster ger puts, ärgad koppar, asfalt och lack olika slags slitage.

## Kvällsljus och dimma

Himlen bygger på [Evening Road 01 (Pure Sky)](https://polyhaven.com/a/evening_road_01_puresky) från Poly Haven, fotograferad av Sergej Majboroda och bearbetad av Jarod Guest (CC0). Panoramat ger både reflektioner och färgat omgivningsljus. Solen står 7° över horisonten i västnordväst (294°). En lokal skuggkarta ger skarpare skuggor vid kontakt och bredare kanter längre bort. Rörliga fordon har förenklade projektioner på körbanan.

Ljus från himlen och en varm ljusstuds från solbelysta väggar förberäknas utifrån byggnaderna. Diset blir tätare med avståndet och dimman avtar med höjden över kartans vatten. Spelet tar tre till sex prover längs siktlinjen mot solens skuggkarta för att uppskatta hur husen skuggar luften. På nära håll används en enklare beräkning.

För att generera om ljuset behövs ImageMagick med kommandot `convert` och panoramats HDR-fil i 2K. De färdiga filerna ingår i projektet. Kör de två sista stegen igen om kartan ändras.

```sh
node tools/sky.mjs evening_road_01_puresky_2k.hdr
node tools/bounce.mjs
node tools/water.mjs
npm test
npm run build
```

## Kamera, rörelseoskärpa och färg

Fysiken körs i 60 steg per sekund. Mellan stegen beräknar spelet nästa position på en separat kopia och visar en mellanposition för den aktuella bildrutan. Kameran mjukar upp rotation, avstånd och synfält var för sig. I stående läge tittar den kortare framåt för att hålla karten i bild.

Kameran har 180° slutare. Exponeringen motsvarar halva intervallet mellan de två senaste bildrutorna, exempelvis 1/120 sekund vid 60 bilder per sekund. Spelet uppskattar varje bildpunkts rörelse från djupet och kamerans förflyttning, vridning och synfält. Övriga kartar och polisbilen har egna rörelseberäkningar. Den egna karten och föraren hålls skarpa. Backspegeln och instrumenten visas utan oskärpa.

Det här är en approximation med den synliga bilden. Ytor bakom föremål eller utanför bild kan inte återges exakt under exponeringen. Spelet minskar antalet prover i snabba svängar och vid låg upplösning, hoppar över effekten vid kameraklipp och längre pauser och följer enhetens inställning för minskad rörelse när loppet börjar.

Himlen och belysta material får en mjuk övergång till vitt innan bilden lagras. Efter rörelseoskärpan får ljusa ytor en varm ton och skuggorna en kallare ton. Solglöden följer solskivan och avtar när föremål skymmer den. Kameran mörkar bildhörnen svagt och lägger till fint, enfärgat filmkorn. Kornmönstret växlar 24 gånger per sekund och ligger stilla vid minskad rörelse. Instrument och knappar ligger ovanpå effekterna.

## Kör på eget nätverk

Installera Node.js 24. Kör `npm ci` och `npm run dev` i projektmappen. Öppna den utskrivna adressen för datorns lokala nätverk (t.ex. http://192.168.1.20:3000) på mobilerna som är anslutna till samma wifi. Spelet behöver en modern webbläsare med WebGL 2. Den lokala servern sparar rum i minnet och fungerar utan internet när beroendena installerats.

## Teknik och test

`npm test` testar fysik, målgång, rum, styrning, omspel och solo med simulerade klienter. `npm run build` bygger Worker-modulen med inbäddade resurser i dist/server. D1-bindningen DB använder migreringen i drizzle/. Servern räknar på gemensamma positioner och tider, och varje klient uppskattar rörelser mellan uppdateringar. Fysiken räknas i steg om 1/60 s. Med direktstyrning tidsstämplar mobilen varje styrändring och kör fysiken direkt. Servern låser resultatet 1,5 sekunder senare så att sena kommandon från alla fyra hinner räknas med. När svar anländer räknar klienten fram till aktuell tid igen med alla ännu obekräftade knapptryck. Vid längre avbrott kan positionen korrigeras. Efter tre sekunder utan uppdatering stannar den lokala simuleringen i väntan på kontakt. Flerspelarläget begränsar upplösningen, skuggornas storlek och avlägsna detaljer. Backspegeln visar en förenklad 3D-vy under polisjakter. Inaktiva rum förfaller efter en timme och rensas när nya rum skapas. Förarnamn, styrning och vald dräkt sparas på enheten. Spelarens rumsnyckel lagras separat i flikens sessionStorage för återanslutning efter omladdning. Spelare utan kontakt i 30 sekunder kan förlora sin plats.

## Mobilikon och offlinekörning

Öppna sidan i Safari på iPhone eller Chrome på Android och välj **Lägg på hemskärmen** i spelet. Bekräfta i mobilens meny. Starta sedan från ikonen med internet första gången. Service workern sparar spelets filer för solokörning och lämnar nätverksanrop till /api utanför cachen. Flerspelarläget kräver anslutning.

## Publicering

`npm run build` bygger också webbversionen i `dist/web`. Vercel använder `vercel.json` och skickar /api till samma publicerade Sites-server som originalspelet. Håll Sites-servern publicerad för att behålla flerspelarläget. Vid ändringar av serverlogik eller banor behöver servern och webbversionen uppdateras tillsammans.

På produktionsdomänen sthlm-kart.vercel.app går positionsuppdateringarna direkt till spelservern när webbläsaren tillåter det. Inga cookies skickas. Vid nätverksfel används Vercels /api-väg igen.
