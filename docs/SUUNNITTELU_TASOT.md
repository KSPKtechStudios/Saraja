# Materiaalitasot ja eteneminen – suunnittelumuistio

Elävä muistio pelin etenemisen suunnittelusta. Päätökset merkitty **[PÄÄTETTY]**, avoimet **[AUKI]**.

## Perusajatus

Pelaaja ei saa hypätä tasolta toiselle Minecraft-tyyliin ("kivihakku → heti seuraava hakku").
Jokaisen tason pitää **pakottaa** elämään hetki edellisen tason työkaluilla: seuraavan tason
raaka-aineen saaminen vaatii edellisen tason työkaluilla tehtyä työtä, ei pelkkää uutta reseptiä.

## Työkalujen ja aseiden periaate (ohje 329)

- **[PÄÄTETTY]** Ei samaa sarjaa (hakku, miekka, kirves…) uudelleen joka materiaalista. Jokaisella esineellä on oma käyttötarkoitus, ja pelin eri vaiheissa on keskenään erilaisia esineitä.
- **[PÄÄTETTY]** Tierit ovat vain projektin apuväline, jolla pysytään kärryillä. Niitä ei näytetä pelaajalle.
- Tarkistus ennen uutta esinettä: mitä sillä voi tehdä, mitä millään aiemmalla ei voi? Jos vastaus on "sama, mutta isompi luku", esinettä ei lisätä.

| Tier | Materiaalit | Esineet nyt | Mihin |
|---|---|---|---|
| 1 | puu, kivi, tuohi, luu, nahka | kivipuukko | nylkeminen, nopea lyhyt ase |
| 1 | | kivikirves | pienet puut |
| 1 | | nuija | nopea taisteluase |
| 1 | | puumiekka | helpoin oikea-aikainen torjunta (0,24 s), kevyt sarja; heikompi kuin nuija |
| 1 | | puukilpi | torjuu lähes kaiken vasemmalla kädellä, työntö |
| 1 | | hirvensarvikilpi | raskas tornikilpi, sarvet satuttavat lyöjää |
| 1 | | kivilapio | maan kaivaminen (toiminto tulee myöhemmin) |
| 1 | | kivikuokka | maan muokkaus ja viljely (toiminto tulee myöhemmin) |
| 1 | | keihäs | pisin ulottuvuus, kova yksittäinen isku |
| 1 | | vasara | rakentaminen |
| 1 | | jousi, puunuolet | kaukaa |
| 1 | | soihtu | valo, sytyttäminen |
| 1 | | tuohiastia | vesi |
| 2 | sarvi, kvartsi | sarvihakku | haljenneen kvartsin irrotus (avain tier 2:een) |
| 2 | | kvartsikirves | järeät ja kovat puut |
| 3 | rauta (suomalmi) | seinäsoihtu (rauta 1, puu 1, pihka 1), kattokruunu (rauta 6, pihka 3) | valaisimet; mallit valmiina, avautuvat kun rautaa saa (ohje 538) |

- **[PÄÄTETTY]** Vasen käsi (ohjeet 331 ja 349): valittu kilpi tai soihtu on oikeassa kädessä, kunnes se siirretään vasempaan F:llä tai repussa hiiren oikealla. Pikavalikko ohjaa vain oikeaa kättä. Kahden käden työkalun ajaksi kilpi menee selkään ja soihtu pois, joten valo tai suoja ja kova työkalu ovat valinta.
- **[PÄÄTETTY]** Uusilla aseilla on oma isku ja torjunta. Lapiolta ja kuokalta niitä ei vaadita (ohje 331).

- **[PÄÄTETTY]** Sarvet ovat harvinaisia (ohjeet 339-340): hirvi antaa parin 38 % todennäköisyydellä, muulloin ei yhtään. Peurasta ei saa sarvia. Sarviesineiden pitää tuntua ansaituilta.

## Aseiden mittarit ja valtit (ohje 333)
- **[PÄÄTETTY]** Jokaisella aseella on samat neljä mittaria (vahinko, nopeus, ulottuvuus, torjunta) ja yksi oma valtti, jota muilla ei ole. Vahinko on sama kaikkiin kohteisiin.
- Valtti ohjaa tapaan taistella: sen ehdon voi pelaaja itse järjestää. Uudelle aseelle keksitään aina uusi ehto (`src/valtti.js`).

| Ase | Vahinko | Nopeus | Ulottuvuus | Torjunta | Valtti |
|---|---|---|---|---|---|
| kivipuukko | 11 | 1,8/s | 2,0 m | 45 % | Selkäisku +7: kohde on selin |
| puumiekka | 17 | 1,4/s | 2,7 m | 80 % | Vastaisku +12: heti väistön tai kilven ajoitetun torjunnan jälkeen |
| nuija | 25 | 1,1/s | 2,4 m | 75 % | Kolmas isku +12: joka kolmas perättäinen osuma |
| keihäs | 34 | 0,8/s | 3,3 m | 75 % | Pitkä varsi +9: kohde yli 2,2 m päässä |
| jousi | 30 | 1,0/s | kauas | 50 % | Yllätys +15: kohde ei ole huomannut |
| puukilpi | 8 | 1,3/s | 2,2 m | 92 % | Tönäisy ×2,4 |
| hirvensarvikilpi | 14 | 1,0/s | 2,3 m | 90 % | Sarvet vastassa +10: lyöjä saa sarvista, kun torjut |

- **[PÄÄTETTY]** Ajoitettu torjunta (parry) onnistuu vain kilvellä (ohje 630). Aseella, työkalulla ja nyrkeillä suojaus vain vaimentaa iskua.
- Kilpien ero: puukilpi on kevyt (torjuttu isku vie kestävyyttä 7) ja työntää kauas. Hirvensarvikilpi on raskas (11), peittää myös kyljen, ja ajoitettuun torjuntaan on vähemmän aikaa (0,18 s, puukilvellä 0,22 s).

## Työkalujen speksit ja valtit (ohje 335)
- **[PÄÄTETTY]** Taistelumittarit ja taisteluvaltit ovat vain aseilla. Työkaluilla on tehokkuus, työtahti ja kestävyys sekä oma valtti, joka auttaa työssä (`src/tyokalut.js`).
- Työkalu ei hajoa. Tylsänä se puree puolet huonommin, kunnes se teroitetaan. Taistelu ei kuluta terää. (Oma ehdotus, luvut saa säätää.)
- Työkalulla voi yhä lyödä vihollista, mutta ilman etuja.

| Työkalu | Tehokkuus | Työtahti | Kestävyys | Teroitus | Valtti |
|---|---|---|---|---|---|
| kivikirves | ×2 | 0,8/s | 120 iskua | 1 kivi | Puree nuoreen puuhun +1 |
| kvartsikirves | ×3 | 0,8/s | 300 iskua | 1 kvartsi | Puree hirsipuuhun +1 (honka, kelo, konkelo) |
| sarvihakku | ×2 | 0,5/s | 160 iskua | 1 kivi | Puree kvartsiin: ainoa, joka irrottaa sen |
| kivilapio | – | – | – | – | Puree pehmeään maahan (tulossa) |
| kivikuokka | – | – | – | – | Puree peltomaahan (tulossa) |
| vasara | – | – | – | – | Rakentajan käsi |
| soihtu | – | – | – | – | Tarttuva tuli |

- **Työisku ja taisteluisku (ohje 332):** sama työkalu lyö puuhun ja kiveen hitaasti olan takaa ja vihollista vastaan nopeammin. Peli valitsee sen mukaan, mitä edessä on.

## Tasot

| Taso | Työkalut | Kaatuu | Puutyyppi |
|---|---|---|---|
| 0 Nyrkki | – | taimet, suopuut | vähän puuta |
| 1 Lohkottu kivi | kivipuukko (vain sillä nyljetään), nuija, kivikirves, keihäs | vain pienet: nuoret kuuset ja männyt, ohutkoivu, tervaleppä, taimet, suopuut | puu |
| 2 Kvartsi / hiottu kivi | hiottu kirves, kvartsiveitsi, jousi | + järeät kuuset, männyt ja koivut, aarnikuusi, honka, kelo | ydinpuu, jalopuu |
| 3 Rauta (suomalmi) | rautakirves, puukko | kaikki | myöhemmin |

- **[PÄÄTETTY]** Kivikirves kaataa vain pienet puut (puutyypeittäin: pienet variantit); kaikki järeät kuuset, männyt ja koivut vaativat vähintään kvartsityökalun. (v0.80)
- **[PÄÄTETTY]** Liian kovia puita (honka, kelo) ei voi kaataa alemman tason kirveellä lainkaan:
  terä kimpoaa ja peli ilmoittaa, että puulaji on liian kova tälle työkalulle. (Toteutettu v0.74.)
- **[PÄÄTETTY]** Kelo ei anna omaa puutyyppiä, vaan ydinpuuta.
- **[PÄÄTETTY]** Suomalmi = tason 3 avain. Sen saanti suunnitellaan myöhemmin (iso kokonaisuus).
- **[PÄÄTETTY]** Rakentamisen hintoja nostetaan, koska puuta tulee nyt n. 10x. Ehdotus kerroin ~3. [AUKI: lopullinen kerroin]

## Kvartsi (taso 2) – miten sen saanti tehdään vaikeaksi

Historiallinen pohja: Suomen kivikaudella kvartsi oli yleisin työkalukivi (iskokset, kaapimet,
nuolenkärjet). Kirveet taas hiottiin sitkeästä kivestä hiekalla. Kalliota louhittiin
**tulenteolla**: kallio kuumennettiin nuotiolla ja jäähdytettiin vedellä, jolloin se halkeili.

Ongelma: jos kvartsia voi vain hakata tai poimia, pelaaja ohittaa kivikauden heti.

### Ehdotettu ketju [AUKI, odottaa hyväksyntää]

0. **[TEHTY v0.81, uusittu v0.82–v0.84: maaston omat jyrkät reunat muuttuvat lohkareisiksi kalliojyrkänteiksi, joissa on irtokiviä, siirtolohkareita ja sammalmattoa]** Kalliojyrkänteet (graniittilaatat, loivat porrastetut jyrkänteet, rantakalliot, kulmikas louhikko, sammal ja kitukasvuinen puusto) maastoon kvartsisuonten paikoiksi. Kvartsisuoni sopii luontevasti laatan pystyrakoon tai hyllyn reunaan.
   - v0.86: karheat lohkareet, graniittirae, enemmän sammalta, kalliosta kasvavat kitumännyt ja -koivut.
   - **Kalliomaalaukset (v0.86, pääsiäismuna):** harvinaisia, haaleita punamultamaalauksia pystyhköissä seinissä, useimmiten veden äärellä. Aiheina hirvet, veneet, sarvipäinen hahmo, kämmenet, aurinko ja ihmisrivit.
     - **[TEHTY v0.87]** Maalauksen löytäminen (alle 5 m päässä tai katsoo sitä) avaa saavutuksen **Muinaismuistoja**.
     - Ideoita jatkoon: tarinan pala (lore), jonkin jumalan siunaus tai vihje kvartsisuonen paikasta.
     - Pelaaja voisi myöhemmin itse maalata punamullalla (rautaokra ja rasva) omia merkkejään kallioon.
**[TEHTY v0.87, yksinkertaistettu versio: kohdat 1–3 ja hiottu kirves. Iskostaminen, sarvipainin, hiomakivi ja kvartsihiekka odottavat.]**

1. **Kvartsisuoni kallion kyljessä.** Näkyy, mutta kivityökaluilla siihen ei pysty (kvartsi on kovempaa kuin työkalu).
   Hiekkakankailta ei saa valmiita työkalukiviä, korkeintaan kvartsihiekkaa (hiontaan).
2. **Hirven sarvi (pudotus).** Hirvi kaadetaan tason 1 keihäällä. Vaarallinen ja hidas metsästys, ja juuri se
   pitää pelaajan kivikaudessa. Sarvesta tehdään:
   - **sarvikuokka**, jolla haljennutta kalliota väännetään irti (historiallisesti sarvikuokkia käytettiin louhinnassa);
   - **sarvipainin**, jolla kvartsia iskostetaan.
3. **Tulenteko.** Nuotio suonen kylkeen, paljon polttopuuta (kivikirveellä kaadettua) ja palamisaika.
   Sitten vesi tuohiastiasta kuumaan kallioon, ja kallio halkeaa. Sarvikuokalla irtoaa **kvartsimöhkäleitä**.
4. **Iskostaminen.** Möhkäle + vasarakivi + sarvipainin → kvartsi-iskos. Epäonnistumisen mahdollisuus pienenee
   taidon kasvaessa (taito kasvaa kivityökalujen käytöstä, eli taas syy olla kivikaudessa).
5. **Hiomakivi** (työpiste): hiottu kirves = kivi + varsi + kvartsihiekka + nahkahihna, hiominen vie aikaa.

**Näin se toimii v0.87:ssä:**
- Kvartsisuoni on valkoinen, aaltoileva juoni kallion pystytahkossa (noin joka kahdeksas sopiva korkea lohkare). Kivityökalut kimpoavat siitä kipinöiden kera, ja kehote kertoo seuraavan askeleen.
- Nuotio (B) suonen viereen: suoni kuumenee 30 sekunnissa ja hehkuu oranssina. Kuuma suoni jäähtyy, jos nuotio sammuu.
- Tuohiastia (2 tuohta + pihka) täytetään vedestä (E vedenrajassa). Vesi kuumaan suoneen (E) sihisee ja halkaisee kallion; haljennut suoni jää harmaaksi ja tallentuu.
- Sarvikuokka (hirvensarvi + 2 puuta + nahka): hirvi pudottaa sarven. Haljennut suoni irtoaa sarvikuokalla: 2–3 kvartsia ja kivi.
- Hiottu kirves (3 puuta, 2 kiveä, 2 kvartsia, nahka) on tason 2 kirves: kvartsi toimii hiomahiekkana. Se kaataa järeät puut, hongat ja kelot.
- Saavutus: Kiveä kovempi (ensimmäinen kvartsi). Tulta ja vettä poistettiin v0.88:ssa (ei oleellinen).

Näin tason 2 vaatimukset ovat paljon puuta, hirven metsästys, astia, nuotio ja taito, eli kaikki tason 1 työtä.

### Tarinakoukku [AUKI]

- **Ukonvaaja.** Kansanuskossa kivikirveiden uskottiin olevan salaman jättämiä ukonvaajia. Ukkosmyrsky voisi
  harvoin iskeä kallioon ja halkaista kvartsisuonen valmiiksi. Se olisi onnekas ja tarinallinen ensikosketus
  kvartsiin, mutta ei luotettava lähde.
- Seita tai haltija voisi opettaa tulenteon tai iskostamisen (tarinan kautta avautuva tieto).

## Muut avoimet

- **[PÄÄTETTY]** Kaikki työkalut tekevät isoihin puihin pienen, työkalun mukaan vaihtelevan vahingon; käytännössä vain kirves kaataa. Puut eivät toivu iskuista. (v0.79)
- Jousi: varsi katajasta tai ydinpuusta, jänne nahasta, nuolet kvartsikärjillä. [AUKI]
- Valmistus: käsin vain yksinkertaiset esineet, kaikki muu työpöydällä (ohje 344). Uusi resepti on oletuksena työpöydän resepti.
- Jalopuu: veisto työpöydällä vaatisi kvartsiveitsen. [AUKI]
- **[PÄÄTETTY]** Nälkäpalkki poistettu; ruoka on palkinto (palkkibonukset), ei pakko. (v0.79)
- **[PÄÄTETTY]** Lahoaminen: neljä vaihetta, ulkona nopeasti, katon alla hitaasti, kova sade kiihdyttää. Alkupelin talon pitää kestää ilman tervaakin, eikä vääntymä saa näyttää epärealistiselta (ohjeet 385-388).
- **[PÄÄTETTY]** Lattia uppoaa oletuksena orsien kehikkoon, ei makaa sen päällä (ohje 388).
- **[PÄÄTETTY]** Seinä, akkuna ja ovi menevät samoin pylväiden ja orsien väliseen aukkoon: alareuna alaorren päälle, yläpää saa upota yläorteen (ohje 413).
- **[PÄÄTETTY]** Ovi aukeaa avaajasta poispäin ja on kiinteä joka asennossa (ohje 412).
- **[PÄÄTETTY]** Alkupelissä ei ole lasia: akkuna on tyhjä aukko ilman ristipuita. Eri rakennuspaloilla on eri puun sävy (ohjeet 394-395).
- **[PÄÄTETTY]** Ovi ja akkuna ovat metrin levyisiä. Ovessa ei ole seinää mukana, ja akkuna on samaa ainetta kuin viereinen seinä (ohjeet 398-400).
- Honkapylväs, honkaorsi ja kauniimpi honkahirsiseinä tehdään myöhemmin (ohje 393). [AUKI]
- **[PÄÄTETTY]** Reseptejä ei spoilata: esineen tiedot ja kuvaus eivät kerro, mitä siitä voi tehdä (ohje 405).
- **[PÄÄTETTY]** Valvottaja (ohje 402): haamu tulee yöllä, kun pelaaja ei ole nukkunut kolmeen yöhön. Se liikkuu puiden latvoissa ja välillä maassa. Laverilla nukuttu yö nollaa valvomisen.
- Valvottajan portti: myöhemmin se tulee vasta, kun ensimmäinen pomo on kaadettu tai peliä on pelattu tietty tuntimäärä. Koodissa paikka on valmiina (`saaTulla`, `src/valvottaja.js`). [AUKI: kumpi ehto ja montako tuntia]
- Tervanpoltto: terva hidastaa lahoamista (tason 3 jälkeen). [AUKI]

## Toteutusjärjestys (ehdotus)

1. Pohja [osin tehty v0.87: sarvi, kvartsi, tuohiastia]: rakentamisen hinnat noin 3x, hirvi pudottaa sarven, uudet esineet (sarvi, kvartsimöhkäle, kvartsi-iskos, kvartsihiekka).
2. Kvartsisuonet kallioihin (kivityökalu kimpoaa), kvartsihiekka kankailta, sarvikuokka ja sarvipainin.
3. [TEHTY v0.87] Tulenteko: nuotio suonen viereen, kallio kuumenee, tuohiastialla vettä, suoni halkeaa, sarvikuokalla möhkäleitä.
4. Iskostaminen (taito), hiomakivi, hiottu kirves [kirves tehty v0.87 ilman hiomakiveä] (honka, kelo, ydinpuu), kvartsiveitsi (jalopuun veisto).
5. Myöhemmin: jousi, ukonvaaja, tarina.

## Saavutusten kuvakkeet (v0.87)

Jokaisella saavutuksella on oma kullattu pikselikuvake samaan tyyliin kuin valikon joutsen (`achIcon` tiedostossa `logo.js`). Avaamaton saavutus näkyy harmaana.
- Tervetuloa Sarajaan: joutsen (pelin tunnus).
- Muinaismuistoja: kalliomaalauksen hirvi.
- Kiveä kovempi: kvartsikiteet.

Uudelle saavutukselle piirretään oma kuvake `ACH_ICONS`-listaan. Ilman sitä kuvakkeena on joutsen.

## Nimet (v0.89)

- Sarvikuokka on nyt **Sarvihakku** ja hiottu kirves **Kvartsikirves**. Kvartsikirveen terä on maitokvartsia. Koodin avaimet ovat edelleen `sarvikuokka` ja `hiottukirves` (tallennusten vuoksi).

## HUD: minikartta ja tilavaikutukset (v0.90.0)
- Oikeassa yläkulmassa on pyöreä minikartta pienellä puu- ja pronssikehyksellä (sama tyyli kuin palkeissa). Pohjoinen on ylhäällä.
- Kehyksen päällä on pelin oma **maailmanmerkki: halkaistu muna ja taivaannaula** (Kalevalan sotkan muna: taivas, maa, aurinko, tähdet; pohjoisen taivaannaula). Kyljissä ovat pienet kultaiset pikselikuvakkeet: kuunsirppi vasemmalla ja Pohjantähti oikealla. Hannunvaakunaa ei käytetä, koska se on jo muualla pelissä. Hevonen kokeiltiin ja hylättiin rumana.
- **Periaate:** pienet HUD-symbolit piirretään käsin pikseli kerrallaan (kaavoista lasketut hajoavat).
- Minikartan koko alue on aina paljastettu (näkösäde 92 m).
- Tilavaikutukset ovat pyöreinä kuvakkeina kartan ulkokehällä: ensimmäinen vasemmalla hieman keskilinjan alapuolella, ja seuraavat kasautuvat vuorotellen ylös ja alas. Nimi näkyy hetken alkaessa ja osoittimen ollessa päällä.

## Yötaivas (v0.91.3)
Realismin ja pikselitaiteen fuusio: tähdet ja Linnunrata ovat pikseleitä (Linnunrata on rakennettu tähdistä, ja seassa on hentoa usvaa). Revontulet ovat sileitä ja realistisia, ja niissä on vain siellä täällä pikseleitä. Revontulet ovat satunnainen tapahtuma (ei joka yö), ja tähdenlentoja näkyy silloin tällöin. Pilvet peittävät taivaan.

## Kuu ja savu (v0.91.5)
Kuu on kalevalainen tulkinta: kultainen tai hopeinen, "kumottava" elävä kiekko, ja sen tummat alueet muodostavat kehrääjäneidon rukin ääressä (vaihtoehtoisesti tervaaja Rahko tai kaskenpolttaja). Tähdet ovat himmeitä, ja vain harva tuikkii hennosti. Revontulten aikana Linnunrata himmenee, jotta ne eivät kilpaile. Savu on oikea fysiikka (noste, jäähtyminen, tuuli, pyörteet, pelaajan ilmavirta) ja pikselimäisesti ditheröity, ei isoja neliöitä.

## Maailmanpylväs (v0.92.0)

- **Ajatus (käyttäjä):** taivaalla näkyy aina, päivällä ja yöllä, valtava ja henkeäsalpaava maailmanpylväs. Se on pelkkä näky, ei saavutettava paikka. Muinaissuomalaisten maailmankuvassa taivaankantta tuki keskeltä maailmanpylväs, joka seisoi äärimmäisessä pohjoisessa ja oli juurtunut maaemoon. Sen yläpään ja taivaankannen liitti yhteen Pohjantähti eli Pohjannaula, jonka ympäri taivas kiertyy. Pelin tähtitaivas kiertyy jo navan ympäri (napa pohjoisessa, 62° korkeudella), joten pylvään yläpää on siinä.
- **Ei puuta eikä Valheimin Yggdrasilin kopiota:** ei oksia eikä lehviä. Pylvään ulkonäöstä ei ole olemassa vanhoja kuvituksia, joten ilme suunnitellaan itse, omana tulkintana. Vaihtoehdot esitetään käyttäjälle ennen rakentamista.
- **Valittu ilme: taottu pylväs (Ilmarisen työ).** Pylväs on viisteinen nelikanttirauta, jonka tahkoissa on harjanteet. Osa siitä on kierretty, ja kärki kiertyy Pohjannaulaan. Siinä on kaulukset, kärjen holkit ja pronssivanteet sahalaitakaiverruksin ja niitein. Tyvellä on lohjennut maaemon kumpu. Ylimpänä on Pohjannaula: kirkas tähti, jolla on lyhyet ristisäteet, ja sen ympärillä kirjokannen turkoosi-violetti pyörre. Maaemon lohkareet kiertävät tiiviisti pylvään ympärillä, tiheimmin naulan luona.
- **Yöllä ei liian kirkas (käyttäjä):** pylväs on yöllä tumma ja juhlallinen siluetti. Hehku on vain hillitty korostus, ei valonheitin.
- **Tekniikka (kokeiltu):** verkko seuraa kameraa kuten taivaskupu (aina äärettömän kaukana). Kolmiot lajitellaan kaukaisimmasta lähimpään, eikä syvyyttä kirjoiteta, joten jälkikäsittely näkee pylvään taivaana ja maasto piirtyy sen päälle. Utu, pilvet ja vuorokauden valo lasketaan samoista arvoista kuin taivaskuvussa.

## Eläinten liike: hirvi ensin (v0.93.0)

- Reitinhaku on kunnossa, liikkeen pitää näyttää elävältä eikä robotilta. Hirvi tehdään ensin, muut eläimet sen jälkeen samalla pohjalla (`src/gait.js`).
- Sorkka pysyy tukivaiheessa paikallaan maassa ja keho kulkee sen yli. Jalat seuraavat maaston muotoa.
- Käynti on nelitahtinen (vasen taka, vasen etu, oikea taka, oikea etu), ja pää nyökkää askeleen mukana. Pakoaskel on ravi, jossa ristikkäiset jalat liikkuvat yhdessä. Laukkaa hirvellä ei ole.
- Hirven tunnistaa korkealle nousevasta etupolvesta, pitkälle taakse työntävistä takajaloista, tasaisesta selästä ja ravissa ojossa pysyvästä päästä.
- Lapa liukuu askeleen mukana ja keho painuu sen verran, että jalat yltävät. Jokainen askel on hieman erilainen.

### Hirven arki ja eleet (`src/eleet.js`)

- Hirvi ei koskaan vain seiso. Se kulkee puskalta toiselle ja tekee omia asioitaan, eikä sama ele toistu heti perään.
- Syö oksista (pajupuska ja pihlajapensas mieluiten, myös matala koivu, suomänty, vadelma ja horsma): turpa menee oikeaan lehteen, oksa taipuu, irtoaa ja heilahtaa takaisin, lehtiä varisee ja tupsu jää suuhun.
- Syö maasta etujalat harallaan, koska kaula on lyhyt. Matalat varvut ensin, muuten ruoho.
- Muut eleet: vilkuilu, kuuntelu, tuulen haistelu, märehtiminen, ravistelu, kyljen nuoleminen, polkaisu, sarvien hankaus runkoon, juominen kahlaten sekä makuulle käynti ja venyttely noustessa. Yöllä lepää enemmän.
- Epävarma ääni: ensin korvat kääntyvät ja pureskelu taukoaa, sitten pää nousee, vasta sitten valppaus ja pako. Tarkkaavainen metsästäjä näkee tämän eleistä. Makaava hirvi nousee ensin, joten sillä kestää lähteä.
- Peura elää samoin mutta omalla tavallaan: syö enemmän maasta kuin puskista, kuopii etusorkalla syötävää esiin, rapsuttaa takasorkalla niskaansa, käy nuuhkimassa lajitovereitaan ja pysyy laumassa. Pakenee laukaten ja loikkien. Lajien erot ovat taulukossa `LIFE`.

### Osuma ja paniikki

- Osuma ei saa näyttää samalta kuin säikähdys. Eläin nytkähtää iskusta ja parkaisee, potkaisee taakse (osuma takaa) tai karahtaa pystyyn ja heittäytyy ympäri (osuma edestä tai kyljestä).
- Sitten 6–12 s paniikkia: täyttä vauhtia mutkitellen, kompuroiden ja potkien, mutta aina poispäin lyöjästä. Koko lauma hajoaa mukana.
- Haavoittunut ontuu eikä jaksa täyttä vauhtia, joten sen saa sitkeällä seuraamisella kiinni. Se on pari minuuttia tavallista varuillaan.
- Ohi mennyt nuoli säikäyttää lähellä olevat. Jänis kiljaisee, pomppaa ilmaan ja säntää ristiin rastiin.

## Kartta, reppu ja rakennusvalikko: karsittu linja (v0.94.0)

**Periaate:** esineet, kartta ja teksti ovat pääosassa, käyttöliittymä itse on lähes huomaamaton. Koristeellinen v0.93.0 (villavaate, pronssitangot, kehykset, riipukset) näytti halvalta juuri siksi, että jokainen reuna oli koristeltu.
- **Tummat paneelit reunoilla, pelimaailma keskellä (ohjeet 369-375).** Pinta on tervattua lautaa: leveät vaakalaudat, joiden syyt ja oksat erottuvat juuri ja juuri. Paneeli on lähes peittävä (alfa 243/255), ja sen läpi kuultaa vain aavistus maailmaa. Hahmon kohdalla ei ole mitään pelin päällä. Kokeiltu ja hylätty: teksti suoraan pelikuvan päällä, koko ruudun tumma pohja maisemakuvalla ja sama pohja symbolikuviolla ("tuo on ruma").
- **Napit ovat pikselipiirrettyjä lautoja (ohje 374).** Tumma ääriviiva, puun syyt, valo yläreunassa ja laudan paksuus alareunassa. Osoitettuna lauta vaalenee, painettuna se laskeutuu, ja pois käytöstä se on harmaa. Kuvan piirtää `nappi()` (`src/uiskin.js`) napin koon mukaan.
- **Yksi korostusväri** (tuli #FFC274) kertoo vain valinnan: osoitettu painike, resepti, pala ja lokero. Osoitettu tekstikohta on oranssi, ja valitulla reseptillä on oranssi reuna. Muu on luunvaaleaa.
- **Elinvoima- ja kestävyyspalkit:** pelinäkymässä pidetään koristeelliset palkit ennallaan (pyöreä pronssisolki, kierukkanauha ja vinoneliöpääty), eikä niitä muuteta ilman käyttäjän pyyntöä. Repussa samat arvot näkyvät yksinkertaisina palkkeina.
- **Fontti** on sama kuin päävalikossa: Cinzel otsikoissa, välilehdissä, painikkeissa ja nimissä, EB Garamond leipätekstissä. Ei pikselikirjaimia.
- **Kartta** on tarkka ja yksityiskohtainen, ja se pidetään sellaisena kuin versiossa 0.93.0: rypistynyt paperikäärö puukepeissä, vesiväriä ja mustetta, piirretyt puut, suot ja tunturit, monisakarainen kompassi. Paperin pitää olla rauhallinen, koska se kuultaa piirroksen läpi. Särmikäs low poly -paperi kokeiltiin, ja se sotki piirroksen. Vain fontti ja painikkeet ovat karsitun linjan mukaiset.
- **Mittapiirros** on vaalealla tuohella. Seidat ovat särmikkäitä kiviä, joihin herätessä ilmestyy punamultamaalaus; nukkuva kivi on sammaleinen.
- **Rakennuspalojen mallit** tehdään yksi kerrallaan. Sama puu, mutta joka palalla on oma muotonsa: tukipylväs ja orsi ovat kuorittuja runkoja, portaat veistettyä lankkua. Pelkkä sama runko eri asennossa ei riitä (ohje 382). Palojen pitää jatkua toisistaan sivulle ja ylös (ohje 383), ja osista on 2 m:n ja 1 m:n versio (ohje 384).
- **Rakennuspalat** näkyvät valikossa tarkkoina kuvina pelin omista malleista, suoraan edestä (2D) tai vinosti (3D). Kytkin "3D-kuvat" on palojen alla, ja valinta muistetaan (ohje 381). Ei pikselipiirroksia.
- **Kuvien tyyli:** low poly ja pikselit tasapainossa. Muodot ovat karkeita ja särmikkäitä, ja jokainen tahko on yksi tasainen väri. Ei kohinaa, kiiltoja eikä liukuja.

**Työtapa (samalla tavalla voi tehdä uusia osia):**
1. `tools/ui_draw.py [nimi]` piirtää kuvat suoraan taidepikseleinä: 2 taidepikseliä käyttöliittymän yksikköä kohden, käsin valittu paletti joka aineelle. Tulos: `assets/ui/*.webp`. Kartan paperi ja puukepit ovat Blender-malleista (`arkisto/ui-093/tools`). Lokerot ja mittarit ovat pelkkiä tyylisääntöjä (src/index.html), ja paneelit ja napit piirtää koodi (`paneeli` ja `nappi`, src/uiskin.js).
2. `src/uiskin.js` skaalaa kuvat ruudulle niin, että pikselit ovat tasakokoisia ja teräviä myös silloin, kun suurennus ei ole kokonaisluku. Näkymä on 480 × 270 yksikköä, joten 1920 × 1080 -näytöllä taidepikseli on tasan 2 × 2 näytön pikseliä.
3. Esineiden kuvakkeet tehdään pelin omista malleista ja muunnetaan samaan pikselityyliin (`toPixels`), joten uusi esine saa oikean kuvakkeen itsestään. Uusi rakennuspala tarvitsee lisäksi piirroksen (`piece2` tiedostossa tools/ui_draw.py ja nimi listaan `KUVAT` tiedostossa src/buildui.js).

**Asettelu:** sama tieto näytetään vain kerran. Vasemmalla on resepti ja sen aineet, oikealla osoitetun esineen (tai reseptin tuotteen) tiedot. Pienellä ruudulla jätetään pois näppäinvihjeet ja pitkät kuvaukset.

**Aiemmat ulkoasut** saa takaisin kansioista `arkisto/ui-vanha` (ennen v0.93.0), `arkisto/ui-093` (v0.93.0) ja `arkisto/ui-102` (v0.102.0, tummat paneelit).

## Esineiden tyyli (v0.89.1)

- **Mallityö on kivikirves.** Esineet ovat low poly -malleja (litteä varjostus, vähän tahkoja). Tekstuuri on pieni ja käsin harkittu pikselitekstuuri (64 × 64 px), ja siinä on rajattu väriportaikko.
- Ei satunnaiskohinaa eikä "realistisia" fotomaisia tekstuureja; jokainen pikseli tulee harkitusta muodosta (halkeama, syy, lohkeama, kiilto).
- Esineet tehdään uudelleen **yksi kerrallaan**, ja tyyli sovitaan käyttäjän kanssa. Valmiit: kivikirves, kvartsikirves, hirvensarvi (luunvalkoinen, ruusuke, kaikki haarat lähtevät pehmeästi kuin oksat, kolmihaarainen kruunu) ja sarvihakku (sarven runko vaakasuorassa varren yläpään läpi: ruusuke takana nuppina, eteen suippea piikki, yksi lyhyt haara, joka lähtee pehmeästi kuin oksa ja jossa on vähän vihreää sammalta; oksainen varsi, tuohisidonta, vähän naavaa). Puulaadut (v0.89.9): kuvassa on aina yksi pala. Puu on keloutunut, halkeillut pala, jossa on koholla olevia oksankohtia, Hirsipuu (entinen ydinpuu) tukeva hirrenpätkä ja jalopuu hienostunut koivuhalko. Nuija (v0.90.6) on hieman kiero pesäpallomaila: vuoltu kuorittu puu, kaksi oksankohtaa ja raakanahkahihna kahvassa, ei piikkejä eikä tuohta. Soihtu (v0.91.2): tervaspäresoihtu, jossa tiivis päreniputin, kaksi narukierrosta, hiiltyneet latvat ja pihkanorot; pidetään korkealla pystyssä, sammuu veteen ja sytytetään nuotiosta. Kaikki liekit ovat fysiikkaliekkejä (flame.js), kipinät ja savu pikselimäisiä. **Jokainen esine on uniikki: kahvaan ei aina tehdä kulunutta, kuorittua kohtaa.** Jousi ja puunuoli (v0.91.1): kiero risujousi, nahkakahva ja kuitujänne; nuoli on teroitettu oksa, jossa on kolme sidottua sulkaa. Vasara (v0.91.0): uurrettu graniittinen rantakivi, koivunvitsa ja nahkahihna. Keihäs (v0.90.9): kuorittu kuusivarsi, lehdenmuotoinen lohkottu kivikärki, pihka ja jännesidonta. Marjat (v0.90.8): kuvakkeessa on pelkät marjat, ei lehtiä eikä varsia (mustikka: kolme marjaa ja kruunu, vadelma: kolme kartiota, onkalo ei näy, lakka: kolme marjaa, joista kahdessa kanta). Sarvi tehtiin ensin yksinään ja kiinnitettiin vasta sitten: hyvä työtapa myös muille esineille. Materiaalit ja ruoat (v0.91.7): kivi on lohkeillut rantakivi, jossa on jäkälää. Raaka liha ja paisti ovat paloja ilman keppiä. Nahka on turkki jalkoineen, luu reisiluu ja sieni herkkutatti. Tuohi on kaartuva tuohen pala, ei rulla. Pihka on kiiltävä meripihkamöykky, ei litteää mönjää. Kvartsi on yksi sirpale, ei möhkäle kiteineen.
- **Astiat ja täyttö (v0.91.7):** täytetty astia ei ole oma esineensä, vaan saman esineen muoto. Tuohiastian sisältö (nyt vesi) on repun paikan tieto, ja uusia sisältöjä lisätään FILLS-tauluun.
- Tasojen tuntu: kivikirves on kyhätty (kiero risu, naru). Kvartsikirves on jalompi: suora, osin kuorittu varsi ja paksunnettuun päähän kiilattu, hiottu terä ilman narua.


## Esineiden otteet ja kanto (v0.94.0)
- **Periaate:** kantava käsi ei ole jäykkä. Animaation oma käsivarren heilahdus siirtyy jousen kautta kantoasentoon (`carrySway`, `carryArm` tiedostossa src/fight.js). Uusi ote on uusi asento-funktio: olkavarren, kyynärvarren ja varren suunta.
- **Soihtu:** pystyssä pään sivulla. Käsi pumppaa juostessa ja nousee hypyssä, ja soihdun pää jää liikkeestä hieman jälkeen.
- **Nuija:** paino lepää oikealla olalla paikallaan ja kävellessä. Nuija lasketaan joka ruudussa kiinni olan todelliseen ihopintaan (`restGap`), joten väliin ei jää ilmaa. Juostessa, hypätessä ja hiipiessä nuija on irti olalta. Suojassa se on vinosti kasvojen edessä.
- **Nuijan korjaus (ohje 291):** ote on nahkahihnan kohdalla nupin vieressä (`userData.grip`), ja kahden käden iskussa oikea käsi liukuu ylemmäs (`slideGrip`). Kosketus olkaan ratkaistaan aina lepoasennossa ja häivytetään; aiemmin laskusuunta katosi varren ollessa pystyssä ja käsi singahti jopa 11 cm ruudussa. Irrotus kestää 0,45 s ja paluu 0,6 s.
- **Seuraavaksi:** nuijan oma iskuanimaatio (nyt sama kuin kirveellä), sitten muiden aseiden ja työkalujen otteet ja iskut.
- **Vasara (v0.95.0):** yhden käden rakennusisku, kun pala asetetaan tai puretaan. Nosto korvan viereen, nopea isku ja pieni kimmahdus. Pala ilmestyy ja ääni kuuluu osumahetkellä (0,21 s). Hahmo kääntyy palaan päin, ja isku suuntautuu palan korkeudelle. Nopea klikkaus jatkaa suoraan uuteen iskuun. Koodi: `hammerPhase` (src/hammer.js), `startHammer` (src/player.js), `commit` ja `dismantle` (src/builds.js).

## Hiisi (v0.96.0)

- **Malli:** `assets/models/hiisi_kauhu.glb`, käyttäjän oma. Pelissä 2,3–2,8 m sarvineen (käyttäjä toivoi alkuperäistä lyhyempää), 7 692 kolmiota, 29 luuta, hehkuvat silmät. Animaatiot: Idle, Walk, Run, Roar, Attack_Swipe, Attack_Slam, Hit, Death. Kaikki ovat käytössä (src/hiisi.js).
- **Käytös:** huomaa pelaajan, pysähtyy ja karjaisee, juoksee kohti ja lyö. Kuollessaan kaatuu, silmät sammuvat ja ruumis haihtuu savuksi.
- **Reilu taistelu:** vahinko tulee vasta, kun kynnet osuvat (kynsäisy 0,58 s ja 12 vahinkoa, maahan lyönti 0,86 s ja 18 vahinkoa). Suunta lukittuu 0,22 s ennen osumaa, joten sivulle ehtii väistää.
- **Jalat eivät luista:** askelten tahti lasketaan todellisesta vauhdista (mitattu tukijalasta: kävely 0,73 m/s, juoksu 2,51 m/s).

## Aarnimetsä pelottavaksi (v0.97.0)

- **Käyttäjän idea:** aarnimetsä ei ole rauhallinen alkubiomi, vaan pelottava ja vaarallinen.
- **Vaaniminen** (`stalk`, src/hiisi.js): aarnimetsässä hiisi piileskelee puiden takana ja lähestyy, kun pelaaja ei katso. Katsottaessa se jähmettyy tuijottamaan ja vetäytyy noin kolmen sekunnin päästä. Vaanijalla ei ole nimikylttiä.
- **Rohkeus** kasvaa päivällä noin 55 sekunnissa ja yöllä 35 sekunnissa. Juokseminen ja haavoittuminen nopeuttavat, hiipiminen ja katsominen hidastavat. Hiisi hyökkää rohkeuden täytyttyä mieluiten selän takaa, tai heti alle 6,5 metrin päässä.
- **[PÄÄTETTY] Aarnimetsän yö on hankala (ohje 634):** hiisiä on 4–7, rohkeus kasvaa 17 sekunnissa, vaanija ennakoi kulkijan reitin ja pysyy kävelevän perässä, ja kaksi saa hyökätä yhtä aikaa. Juoksemalla (6,2 m/s) pääsee karkuun (ryntäys 4,5 m/s). Luvut: `AARNI_YO`.
- **Turva:** nuotion äärellä hiisi pysyy loitolla. Päivällä vaaniva hiisi ei astu metsän reunan yli. Karannut pelaaja pääsee rauhaan, ja hiisi alkaa vaania alusta.
- **Tunnelma:** oksien rasahduksia ja hengitystä, metsä hiljenee vaanijan lähestyessä, ja metsän sydämessä on hämärämpää.
- **Jahdin taktiikat** (`tactic`): rynnäkkö, kiertely, pakoreitin katkaisu sivulta, harhautus ja perääntyminen iskun jälkeen. Useasta hiidestä vain yksi hyökkää kerrallaan (yli neljän joukossa kaksi), muut kiertävät.
- **Luovutus** (ohje 285): hiisi kadottaa jäljen, kun pelaaja on yli 23 m päässä 2 sekuntia, tai väsyy noin 15–25 sekunnin takaa-ajossa (vauhti hidastuu).
  Se karjaisee turhautuneena ja kävelee pois. Se palaa jahtiin vain, jos pelaaja tulee itse 9 m päähän (hiipien 5 m; ensimmäiset 9 sekuntia vasta 2,6 m päästä). Uusi hiisi ilmestyy aikaisintaan 40 s päästä.
  Vaanija luovuttaa, kun väliä on yli 36 m. Hiisi huomaa pelaajan 20 m päästä (hiipivän 10 m). Haavoittunut hiisi voi yhä paeta kerran.
- **Askellukset** (ohje 287, `src/hiisigait.js`): mallin oma kävely ja juoksu on korvattu, koska kädet harittivat sivuille ja lyhyt askel naputti. Kolme askellajia: kävely 0,68 m/s (noin 1,2 askelta sekunnissa), hiipivä lönkytys noin 2 m/s ja juoksu 3–5 m/s. Kädet roikkuvat vartalon vieressä ja keinuvat vain eteen ja taakse, tukijalka pysyy maassa.
- **Katse:** kiertäessään ja vaaniessaan hiisi kulkee menosuuntaan, mutta pää kääntyy pelaajaa kohti.
- **Päivänvalo:** rohkea hiisi voi rynnätä päivällä metsän reunan yli. Valossa se alkaa käryä, parkaisee, menettää elinvoimaa ja säntää mutkitellen lähimpään aarnimetsän pimeyteen. Sen jälkeen se ei enää uskaltaudu valoon.

## Näkki (jemmassa, ei vielä pelissä)

- **Käyttäjän malli** `assets/models/nakki_haltija.glb` veden rannoille. Peli ei vielä lataa sitä.
- 4 044 kolmiota, 25 luuta, korkeus 1,74 m. Animaatiot: Idle, Walk, Run, Swim, Lurk, Rest, Attack_Claw, Attack_Grab, Hit, Death.

## Linnut (v0.98.0)

- **Taivaan linnut** (src/birds.js): korppi, haukka, lokki (veden äärellä), rastasparvi ja joutsenpari silloin tällöin, noin 1,5–4 minuutin välein. Kurkien tai joutsenten aura noin 6–13 minuutin välein. Pelkkä koriste, ei metsästettävissä.
- Kärkilintu vaihtuu aurassa, siiveniskut kulkevat aaltona haaroja pitkin, ja haukka kaartelee liitäen. Ei yöllä, sateella eikä aarnimetsän yllä.
- **Myöhemmin:** käyttäjän oma 3D-malli metsästettävälle linnulle, joka lähtee oksalta tai maasta lentoon. Äänet tehdään lopuksi kaikki kerralla.

### Metsästettävät linnut (käyttäjän harakkamalli, ohjeet 283 ja 284)

- Käyttäjän harakkamallista (`assets/models/harakka.glb`) tehdään kuusi eri näköistä lintua: oma tekstuuri (`tools/linnut_tekstuurit.py`)
  ja pienet muutokset kokoon, nokkaan, pyrstöön, päähän ja vartaloon. Ulkonäön esikuvat: harakka, varis, korppi, kuukkeli, teeri, rastas.
- **Pelissä kaikkien nimi on vain "Lintu".** Lajinimiä ei näytetä missään (paitsi kehittäjävalikossa).
- Saalis: 2–4 höyhentä aina ja 1 raaka liha (pienistä vain joka toisesta). Höyhen on uusi materiaali, jolla ei vielä ole reseptiä.
- Lintu lähtee aina pakoon: juoksija säikäyttää 26 m, kävelijä 19 m ja paikallaan seisova 11 m päästä. Hiipien edestä 8–11 m,
  sivulta 6 m, suoraan takaa 2,7 m. Käytännössä vain jousi tai keihäs (ulottuma 3,3 m) riittää. Muu parvi pakenee mukana.
- Istumapaikat ovat näkyviä: latvat, paljaat oksat, kivet, kannot ja maapuut. Maahan laskeudutaan vain, missä heinä ei peitä lintua.
- Aarnimetsässä ei ole lintuja: hiljaisuus kuuluu sen pelottavuuteen.
- Koodi: `src/wildbirds.js`, höyhen `src/feather.js`.

## Maahinen ja maahan pudotetut esineet (ohje 286)
- **Koko:** noin 1,1 m (käyttäjän toive: hitusen suurempi kuin ensimmäinen 0,95 m). Väinämöisen laulu siirtyi Q:sta T:hen.
- **Luonne:** jekuttaja ja ärsyttäjä, ei vihollinen. Tarkoitus on säikytellä. Se ei koskaan tapa: kun elinvoimaa on alle 8, se vain nauraa ja säikyttelee.
- **Paikat:** mäntymetsä ja aarnimetsä. Mätäs ilmestyy 13–36 m päähän näkymättömissä, paljaaseen kohtaan ruohotuppaiden väliin, enintään kuusi kerrallaan. Oikeitakin mättäitä on, joten ansan voi erottaa vain tarkkaavainen (sieni ja puolukat, välillä kurkistavat silmät).
- **Herääminen:** ponkaisee esiin, kun pelaaja on noin 4,5 m päässä (selän takana 7 m, hiipivälle 2,6 m). Jos metsässä on kuljettu 20 s ilman kohtaamista, lähin mätäs nousee itse ja lähtee hiipimään perään tai heittää kävyn (ohje 287: maahisia ei löytynyt). Kamera hätkähtää hetken. Vain yksi maahinen kerrallaan on hereillä, ja jekkujen jälkeen metsä on rauhassa 40–75 s.
- **Jekut (3–5 kohtaamista kohti):** käpyheitto (2 vahinkoa), selän taakse hiipiminen ja näpäytys kepillä (3 vahinkoa, seuraavilla kerroilla useimmiten vain nauru korvan juuressa), pinkaisu, piiloutuminen takaisin mättääksi, naurut. Katsottaessa hiipijä jähmettyy. Lopuksi se sukeltaa maan alle.
- **Varastaminen:** maahan pudotettu esine 16–24 m sisällä houkuttelee sen. Se nappaa esineen ja juoksee karkuun. Osuma pudottaa saaliin. Jos se pääsee maan alle, tavara jää maahisten piiloon (tallentuu), ja seuraava maahinen kantaa sitä: mitään ei katoa lopullisesti.
- **Kestävyys:** 40, yksi lyönti vie enintään 20. Kahdesta osumasta se saa tarpeekseen, pudottaa sieniä ja pakenee maan alle.
- **Pudottaminen (Minecraftin tapaan):** Q pudottaa pikavalikon valitun esineen. Repussa Q pudottaa yhden osoittimen alta ja Shift + Q koko pinon, tai esine raahataan lokeroiden ohi maailman päälle, jolloin osoittimessa lukee ”Pudota maahan” (myös kädessä oleva osa pinosta). Esine lentää pienessä kaaressa, jää maahan omana mallinaan ja välähtää välillä. E poimii. Enintään 60 esinettä, tallentuvat peliin.

## Jänikset (ohje 288)
- **Paikat:** lehto (enintään 8), niitty (7) ja satunnaisesti mäntymetsä (2). Aarnimetsään ne eivät ilmesty eivätkä mene edes paetessaan. Usein 1–3 yhdessä, enintään 12 pelaajan ympärillä.
- **Koko:** noin 0,62 m korvineen (alun perin 0,42).
- **Näkyminen:** heinä peitti jänikset kokonaan. Nyt ne painavat ruohoa (`pressGrass`, sama kartta kuin pelaajan jalanjäljissä): istuvan ympärillä on matala pesä ja pakeneva jättää vanan. Pakoloikista joka neljäs nousee heinän yli.
- **Arkuus:** kävelijää pakoon 10 m, juoksijaa 17 m, hiipijää 3,5 m päästä.

## Pohjola ja Louhi (tulevaisuus, vasta kun muu on valmiina, ohje 289)
- Kartan yläreunaan, meren taakse, tulee **Pohjola**: täysin luminen, maaginen paikka.
- Siellä piilee pelin viimeinen pomo **Louhi**. Käyttäjän malli on jemmassa: `assets/models/louhi_kokko.glb` (Louhi kokkona eli jättikotkana). Peli ei vielä lataa sitä, joten se ei kasvata pelin kokoa.
- **Mallin tiedot:** 7 306 kolmiota, siipiväli noin 17 m, korkeus noin 7 m, 2 materiaalia (keho ja kortit), 3 kuvaa. Animaatiot: Leijuu, Lentää, Liitää, Vaanii, Laskeutuu, Nousee, Syöksy, Viikateisku, Siipimyrsky, Miehet maahan, Osuma, Osuma maassa, Hylky, Kyhäytyy, Hajoaa.
- Hylky, Kyhäytyy ja Hajoaa viittaavat Kalevalan Sammon ryöstöön: Louhi kyhää itsensä kokoksi laivan hylystä. Sopii pomotaistelun alkuun ja loppuun.
- Muistettavaa: tarina valmiiksi tähän suuntaan (Louhi varasti Sammon, `docs/TODO.md`), ja karttaa tai merta laajennettaessa pohjoinen jätetään Pohjolalle.

## Lihat (ohje 290)
| Raaka | Saalis | Paistoaika | Kypsä | Vaikutus |
|---|---|---|---|---|
| Riistaliha (`raakaliha`) | hirvi 5, peura 3 | 6 s | Riistapaisti (`paisti`) | elinvoimapalkki +30, 4 min, heti +10 |
| Liha (`liha`) | jänis 1, lintu 0–1 | 3 s | Paistettu liha (`paistettuliha`) | elinvoimapalkki +10, 2 min, heti +4 |

- Kumpikin vaikuttaa yhtä aikaa, joten paistettu liha on myös lisä riistapaistin päälle (kolmen eri ruoan raja pätee).
- Vanhojen tallennusten raaka liha ja paisti muuttuvat riistalihaksi ja riistapaistiksi, koska tunnisteet ovat samat.
- Nuotiolla paistuu kädessä valittu liha, muuten riistaliha ensin.
- Nimet: metsästyksessä jänis ja linnut ovat pienriistaa, hirvieläimet suurriistaa. Pelissä pidetään yksinkertaiset nimet Liha ja Riistaliha.

## Maailman rakenne ja generointi (ohje 292)
- **Kosmos:** Saraja on litteä ympyrä, joka leijuu avaruudessa. Alhaalla (etelässä) on normaali pelimaailma, sen yläpuolella valtameri tursaineen ja ylimpänä Pohjola. Käyttäjän luonnokset: `docs/luonnokset/maailma_avaruudessa.jpg` ja `maailma_rakenne.jpg`. **Tätä ei tehdä vielä.** Nykyinen maailma on pyöreä saari, jota meri ympäröi joka puolelta.
- **Biomien järjestys (tehty, generaattori 2, `src/terrain.js`):** hidas kohina "villeys" jakaa maailman vyöhykkeisiin: niitty + lehto → havumetsä + suo + vaarat → aarnimetsä.
  - Aarnimetsän ja niityn tai lehdon välissä on aina havumetsää, vähintään noin 40 m.
  - Lehto kulkee niityn kanssa ja reunustaa niittyjen vesiä ja jokivarsia. Suo kulkee havumetsän kanssa ja täyttää sen notkoja ja rantoja.
  - Järviä, lampia ja jokia on missä vain, paitsi vaaroilla.
  - **Vaara (ohje 293, tunturin tilalla):** pieni, noin 300 m leveä ja 12–20 m ympäristöään korkeampi kalliomäki havumetsän keskellä. Laella on avokalliota, jäkälää, mäntyjä ja katajaa. Noin 40 % reunasta on jyrkkää seinämää, jonka juurella on louhikkoa ja kvartsisuonia. Muualta rinne on loiva, joten laelle pääsee aina kävellen. Kaksi vaaraa ei kasva yhteen. Lunta ei ole: luminen maisema säästetään Pohjolaan.
- **Koot:** biomisolujen väli on 340 m (ennen 460). Suot kutistuivat noin 480 metristä 250 metriin. Lehdot ovat yhtenäisiä, noin 150 m, eivätkä 70 m:n silppua.
- **Aloitus:** nollapisteen ympärillä on noin 200 m niittyä. Suo alkaa aikaisintaan noin 330 m:n aarnimetsä noin 500 m:n ja vaara noin 360 m:n päässä.
- **Vanhat tallennukset:** tallennuksessa on `gen`. Ilman sitä käytetään jäädytettyä `src/terrain1.js`:ää, joten vanhat maailmat ja rakennukset pysyvät ennallaan. Uusi generointi näkyy vain uudessa maailmassa.
- **Seidat:** uusissa maailmoissa jokainen seita haetaan omaan biomiinsa laajemmalta alueelta (Ukko vaara, Tapio aarnimetsä, Ahti ranta, Mielikki niitty tai havumetsä, Väinämöinen suo).

## Luolat (v0.100.0, ohje 294)
- Vain vaaran jyrkässä kallioseinämässä, 0–2 luolaa vaaraa kohti (noin 35 / 45 / 20 %). Vain uusissa maailmoissa (`gen: 2`).
- **Pieni:** noin 80–150 m käytävää, 13–30 m syvä, 2–5 kammiota. **Suuri:** noin 200–400 m, 34–74 m syvä, 2–10 kammiota, 5–8 haaraa ja joskus silmukka.
- Tunnelma: suuaukon päivänvalo loppuu noin 15 metrissä, sen jälkeen näkee vain soihdun tai nuotion valossa. Kosteat seinät kiiltävät, katosta tippuu vettä, kammioissa on tippukiviä, pylväitä ja lätäköitä.
- Sisään kävellään suoraan, ilman latausruutua. Luolaan voi tehdä nuotion, pudottaa tavaraa ja tallentaa. Rakentaa ei voi. Maanpinnan eläimet ja viholliset odottavat, kun pelaaja on syvällä.
- **Myöhemmin:** mobit ja aarteet. Paikat ovat valmiina: `cave.nodes`, `room` = kammio, `tip` = haaran pää, `end` = perimmäinen kammio. Lisäksi äänet ja löydetyn luolan merkki kartalle.

## Järvivesi (ohje 295)
- **Aallot** ovat lyhyitä ja epäsäännöllisiä, harjat poikittain tuuleen. Ei pitkiä raitoja eikä muovikelmumaista pintaa.
- **Väri** syvyyden mukaan: rannassa kirkas ja vihertävä, syvällä sinivihreä ja tumma. Matalassa pohjalla väreilee hento valoverkko.
- **Heijastus** venyy pystysuunnassa aaltojen mukaan ja pehmenee kaukana. Kirkkaat pilvet eivät saa näkyä valkoisina laikkuina.
- **Vaahto** on ohuita, verkkomaisia pikselijuovia vain tuulella. Pikseliruutu on aina 5 cm: se ei saa kasvaa kaukana laataksi.
- Vesi ei saa välkkyä: näyttöpikseliä pienemmät aallot pehmentävät heijastusta eivätkä piirry.

## Maahisten määrä ja yön värit (ohjeet 296, 297 ja 352)
- Maahiset ovat yön väkeä: yöllä enintään 3 mätästä, noin 4 kohtaamista 10 minuutissa. Päivällä harvinainen, yksi mätäs noin 3–7 minuutin välein.
- Yö on hämärä, ei mustavalkoinen. Ruohon, puiden ja ihon värit erottuvat ilman soihtuakin.

## Susi (ohjeet 299-301)
- **Rooli:** yön pelote, haaste ja kiusa. Ei pudota toistaiseksi mitään, ja ruumis vajoaa maahan.
- **Missä:** havumetsät ja vaarat, harvemmin lehto ja aarnimetsä. Niitylle eksytään vain yöllä silloin tällöin, myös aloitusniitylle.
- **Lauma:** yleensä 2-4 sutta, joskus yksinäinen. Kerrallaan ympärillä on yksi lauma.
- **Päivällä** arka: katsoo kaukaa ja väistyy. Puolustautuu, jos sitä lyö.
- **Yöllä** saartaa, murisee varoitukseksi ja puree vuorotellen. Juokseminen rohkaisee, soihtu hidastaa, nuotiolle ei tulla. Pakoon pääsee, koska susi väsyy.
- **Vahinko** on pieni (4 / puraisu): susi on kiusa, ei tappaja.
- **Ulvonta** yöllä silloin tällöin, täysikuun aikaan noin kaksi kertaa useammin.
- **Liikkeet:** mallin omat seisonta, kävely, ravi, murina ja puraisu. Laukka, ulvonta, osuma ja kaatuminen lasketaan (`src/susigait.js`).

## Jokaisella esineellä oma torjunta ja isku (ohjeet 303 ja 304)
- Tavoite: jokaisella kädessä pidettävällä esineellä on oma torjunta- ja lyöntianimaatio. Tehdään yksi kerrallaan.
- Kirveen torjunta (ohje 312, kivikirves ja kvartsikirves): varsi vinossa rinnan edessä kaksin käsin, oikea käsi varren tyvessä ja vasen terän alla, terä vihollista kohti. Eri näköinen kuin nuijan vaakasuora torjunta. Oikea käsi liukuu tyveen torjunnan ajaksi (`gripR` / `GUARDS`, `src/axe.js`).
- Valmiina: nuijan torjunta (poikittain edessä kaksin käsin) ja nopeampi isku (0,68 s, ohjeet 348 ja 353), vasaran oma rakennusisku, soihdun ja kivipuukon isku ja torjunta.
- Nuijan isku (ohje 318): kirveen puunhakkuuliike ei toiminut nopeana, joten nuijalla on oma sarja (`MAULS`, `src/torchfight.js`): viisto isku suoraan olalta, takakämmenellä takaisin ja kaksin käsin ylhäältä. Muut esineet käyttävät toistaiseksi kirveen iskua ja nyrkkisuojaa.
- Jonossa: kirveiden taisteluisku, sarvikuokka, keihäs, jousi.
- Torjunta-asennot ovat taulukossa `GUARDS` (`src/axe.js`), iskun kesto ja kestävyys taulukossa `WEAPONS` (`src/inventory.js`, `t` ja `st`).

## Taistelu-uudistus (ohjeet 422–423, hyväksytty; kaikki vaiheet tehty, aseiden omat osumaäänet odottavat tiedostoja)
**Tavoite:** peli tottelee painallusta heti, ja jokaisesta vihollisesta näkee, milloin suojata ja milloin lyödä. Taistelu saa olla vaarallista, mutta ei kankeaa.

**Mitattu nykytila (v0.107.1, 60 kuvaa/s, testipenkki `tahti.cjs`)**
- Painallus katoaa, jos se tulee kesken iskun, horjahduksen tai väistön. Tämä koskee lyöntiä ja väistöä kaikilla aseilla.
- Suojan saa ylös vasta iskun jälkeen: puumiekka 0,57 s, nuija 0,70 s, kirves 1,00 s. Suden purema osuu 0,58 s hyökkäyksen alusta.
- Susi on purtuaan paikallaan noin 0,5 s ja juoksee sitten 1,2-2,2 s ajan 4,6 m/s poispäin. Pelaaja kävelee 3,2 m/s ja lyödessä 1,6 m/s. Nuijan osuma tulee 0,40 s ja kirveen 0,58 s kohdalla.
- Kestävyys loppuu, kun lyönti on pohjassa: puumiekka 5 osumaa (85 vahinkoa), nuija 4 (100). Susi kestää 84 ja hiisi 120, eli hiisi ei kaadu yhdellä kestävyydellä kummallakaan. Täysi palautuminen kestää noin 7 s.
- Osuma ei pysäytä eikä horjauta vihollista (ohje 326), joten lyönti ei tunnu miltään.

**Perussääntö (ohje 426):** pelkkä hakkaaminen ei saa voittaa. Vihollinen on joko valmiina (kestää iskut) tai avoinna (oman iskun jälkeen, horjuessa tai selin). Taito on torjua tai väistää ja iskeä aukkoon.

**Suoja (ohjeet 429 ja 430):** puolustaminen palkitaan: torjunnan jälkeen kestävyys palautuu nopeammin, ja kilpi työntää lyöjän kauemmas kuin ase. Suoja ylhäällä hahmo katsoo kameran suuntaan. Suojaan jäänyt isku ei saa näyttää osumalta.

**Vaihe 1: ohjaus**
- Painallusjono 0,35 s (suunniteltu 0,25 s ei olisi kattanut kirveen palautusta): lyönti, suoja ja väistö toteutuvat heti, kun se on mahdollista.
- Iskun alkunoston (ennen kuin ase lähtee eteen) voi perua suojaan tai väistöön. Osuman jälkeen suoja ja väistö katkaisevat palautuksen. Itse iskua ei voi perua, joten ajoituksella on yhä väliä.
- Lyönti kääntyy lähimpään viholliseen, jos se on enintään noin 39 astetta sivussa ja lähes ulottuvilla. Lyödessä voi astua (vauhti 50 % -> 75 %).
- Asetus "Tähtäysapu" päälle ja pois.

**Vaihe 2: kestävyys ja huti**
- Osumien hinta ei enää kasva sarjassa; huti maksaa enemmän kuin osuma. Tavoite: täydellä kestävyydellä kaataa yhden suden ja jää varaa kahteen väistöön.
- Palautuminen alkaa 0,7 s kuluttua (nyt 1,3 s). Onnistunut torjunta antaa kestävyyttä takaisin.
- Huti: lyhyempi horjahdus, jonka voi katkaista väistöllä.

**Vaihe 3: viholliset**
- Jokaisella hyökkäyksellä on kolme osaa: ennakko (näkyvä ja kuuluva), isku ja selvä aukko. Aukko on aina niin pitkä, että hitainkin ase ehtii osua kerran.
- Susi: 1 s aukko ohi menneen pureman jälkeen, perääntyy hitaammin ja lyhyemmin. Hiisi: maahan lyönti jättää 1,4 s aukon.
- Horjahdusmittari: kevyt osuma nytkäyttää, ja muutama osuma peräkkäin tai raskas ase horjauttaa hetkeksi. Aloitettu hyökkäys ei keskeydy kevyestä osumasta. Muuttaa ohjetta 326.
- Vain yksi hyökkää kerrallaan (sudet jo nyt), ja selän takaa tuleva hyökkäys kuuluu aina.

**Vaihe 4: osuman tuntu ja animaatiot**
- Osumapysäys 0,04-0,09 s aseen painon mukaan, pieni kameran tärähdys (asetus pois päältä), vihollisen nytkähdys iskun suuntaan ja aseen kimmahdus.
- Iskun painotus: pidempi ennakko ja nopea veto samassa kokonaisajassa. Vartalo ja askel mukaan.
- Jokaiselle aseelle oma osumaääni, kun äänitiedostot saadaan.

**Vaihe 5: aseiden erot (tehty, ohje 427).** Neljä mittaria ja valtit pysyvät. Nuija horjauttaa, miekka torjuu ja vastaa, keihäs yltää kauas, puukko on nopea ja paras selän takaa. Kirveet ovat työkaluja, eivätkä ne saa olla parhaita aseita.

**Mittaus: miksi hiisi kaatuu kombottamalla (ohje 656; kohdat 1 ja 2 tehty ohjeessa 658).** Botti, puumiekka, 50 elinvoimaa ja 75 kestävyyttä:
- Nappi pohjassa häviää 10/10. Kun botti astuu puoli sekuntia taakse jokaisen iskun alta ja lyö sitten sarjan, se voittaa 10/10 noin 7 sekunnissa menettämättä elinvoimaa.
- Aukko (0,95-1,4 s, vahinko 1,5-kertainen) riittää koko kolmen iskun sarjaan: 94 vahinkoa hiiden 120:stä.
- Samaa pelitapaa ei estänyt mikään näistä: hiiden elinvoima x2, vahinko x2, iskujen kestävyyshinta x1,7, ohi menneen iskun perään toinen isku, lyhyempi aukko (8/8 voittoa, ei menetyksiä).
- Perääntyjän kiinni ottava 2,2 m:n syöksy: puolessa iskuista 8/8 voittoa ja 10 elinvoiman menetys, kaikissa iskuissa 1/8 voittoa.
- Ehdotettu järjestys: hiiden iskut (takaa-ajava syöksy, joka väistetään sivulle tai torjutaan) -> aukon pituus ja kerroin -> kestävyys -> elinvoima ja vahinko.

**Järjestys:** vaiheet 1 ja 2 ensin yhtenä testiversiona (ohjaus on suurin vika), sitten 3 ja 4 susi edellä, hiisi, maahinen ja Valvottaja perässä.

## Taistelu: sarja ja huti (ohje 324)
- **Muutettu ohjeessa 423:** osumien hinta on tasainen, huti maksaa puolet lisää ja sen horjahdus on 75 % alla olevista kestoista, ja iskun voi perua. Ks. Taistelu-uudistus.
- **Sarja väsyttää (poistettu):** perättäisten osumien hinta kasvaa kertoimilla 1 / 1,4 / 1,9 / 2,5 / 3,2 (`COMBO_ST`). Sarja nollautuu, kun edellisestä osumasta on 1,2 s. Koskee nuijaa, puukkoa, soihtua ja nyrkkiä. Kirveillä ja muilla hitailla esineillä hinta on tasainen.
- **Huti horjauttaa:** sarja katkeaa, ylävartalo jatkaa iskun mukana mutta hahmo pysyy paikallaan (ohje 348), eikä voi lyödä eikä juosta. Kesto `WEAPONS.huti` (0,35-0,6 s), ja kesken sarjan enintään 0,12 s lisää. Suojan saa nostettua, kun horjahduksesta on mennyt 60 %.
- **Ei horjahdusta:** puuhun tai kiveen osuessa, kaatuneen eläimen kohdalla, eikä kirveellä, sarvihakulla tai nyrkillä, kun ketään ei ole 10 metrin sisällä. Puunhakkuu ei siis kärsi.
- **Muutettu vaiheessa 3:** täysi horjahdusmittari katkaisee vihollisen iskun (`src/horjahdus.js`).
- **Viholliset lyövät läpi (ohje 326):** iskut eivät horjauta hiittä, sutta eivätkä maahista eivätkä keskeytä niiden omaa lyöntiä. Osuma näkyy välähdyksenä, lukuna ja pienenä tönäisynä. Vain oikea-aikainen torjunta horjauttaa.
- **Oikea-aikainen torjunta:** suoja nostettu enintään 0,17 s ennen osumaa (puukilpi 0,22, sarvikilpi 0,18, puumiekka 0,24; tiukennettu ohjeessa 536): ei vahinkoa eikä kestävyyden menetystä, hiisi sekaisin 1,7 s, susi 1,3 s, maahinen reilun sekunnin. Suojan on pitänyt olla alhaalla 0,7 s, joten näpyttely ei auta. Pohjassa pidetty suoja toimii kuten ennen.
- **Väistö:** suoja + välilyönti, 15 kestävyyttä, 2 m liikesuuntaan (muuten taaksepäin), katse kääntyy lähimpään viholliseen. Isku menee ohi ensimmäiset 0,3 s. Horjahduksesta ja lyönnistä pääsee väistämään, paitsi juuri ennen osumaa (ohje 423).
- **Kesto:** hiisi 120 (ennen 60), susi 84, maahinen 82, hirvi 165, peura 82 (nostettu ohjeessa 333, kun aseiden vahinko yhtenäistyi). Jänis ja linnut ennallaan, jotta pienriista kaatuu yhdestä osumasta. Auringon poltto ja nuoli tekevät hiiteen enemmän vahinkoa samassa suhteessa, joten ne eivät heikentyneet paljon.

## Eläinten ja hiisien paino (ohjeet 319 ja 322)
- Liikkeen pitää näyttää painavalta: vauhti kiihtyy ja hidastuu, suunta kaartuu, ja askelten tahti seuraa vauhtia.
- Jänis: rauhassa yksi loikka 0,95 s, eteen mennään vain ilmassa. Pako 4,5 m/s eli pelaajan juoksua (6,2) hitaampi (ohje 348).
- Hiisi: rynnäkkö 3,7 m/s, eli kävelevän pelaajan (3,2) saa kiinni mutta juoksevaa ei.

## Kivipuukko ja nylkeminen (ohje 314)
- **Pelin alku:** ilman puukkoa saaliista ei saa mitään, joten aluksi eletään marjoilla. Puukko tehdään risusta ja kahdesta kivestä (1 puu, 2 kiveä).
- **Vain puukko nylkee** (toistaiseksi). Se koskee kaikkia ruhoja: hirvi, peura, jänis ja linnut (kyniminen). Puukon ei tarvitse olla valittuna, kunhan se on mukana: hahmo ottaa sen käteen työn ajaksi.
- **Nylkeminen on työ, ei napsautus.** E ruhon vieressä: hahmo kävelee kyljen viereen, polvistuu, vasen käsi nostaa nahkaa ja oikea leikkaa sen alta. Hirvi vie noin 8 s, peura 6 s, jänis 4 s ja lintu 4 s. Isolla eläimellä polvistutaan vatsan puolelle jalkojen väliin tai selän viereen, kumpi on lähempänä.
- **Liike, isku, hyppy, torjunta tai osuma keskeyttää.** Työ jatkuu siitä, mihin se jäi. Yöllä nylkeminen on siis riski.
- Turkki punertuu työn edetessä, ja nyljetty raato vajoaa maahan. Kädessä ollut palava soihtu pistetään maahan viereen siksi aikaa.
- **Aseena** puukko on nopein (isku 0,56 s, sarjassa noin 0,45 s) mutta lyhyt ja heikko: 11 vahinkoa, ulottuvuus 2,0 m. Sekunnissa se tekee vähemmän vahinkoa kuin nuija. Isku: viilto oikealta, viilto takaisin ja pisto. Torjunta: vasen kyynärvarsi edessä, terä sen takana.
- Koodi: malli `src/knife.js`, nylkeminen `src/nylky.js` (kestot ja mitat taulukossa `LAJI`), iskut `src/torchfight.js` (`STABS`).

## Suden askeltiheys (ohje 305)
- Mallin oma ravi on lyhytaskelinen: vauhdissa 3-4 m/s jalat tekivät 2,9-3,7 kiertoa sekunnissa. Oikealla sudella ravi on noin 2.
- `src/susigait.js` laskee pitkäaskelisen ravin (`LOPE`, 3,1 m/s ja 1,8 kiertoa/s), jota käytetään vauhdista 2,1 m/s ylöspäin. Laukka alkaa vauhdista 3,8 m/s, ja sen askel on hieman pidempi.
- Susien vauhti ei muuttunut, vain jalkojen tahti.

## Joutoliikkeet vain tyhjin käsin (ohje 306)
- Rapsutus, puuska ja vilkuilu alkavat vain, kun kädessä ei ole työkalua tai asetta. Jos työkalu otetaan käteen kesken liikkeen, liike häipyy 0,2 sekunnissa.
- Hengitys, painonsiirto ja pienet päänliikkeet jäävät. Vedestä noustessa pää pudistuu, mutta työkalukädellä ei pyyhitä kasvoja.

## Kivien muoto ja pelin sujuvuus (ohje 308)
- Kiven osuma-alue on sen näkyvä muoto (`src/kivet.js`: mallin kupera kuori kiven omalla matriisilla). Ei laatikoita eikä ympyröitä: uusi kivi tai lohkare saa törmäyksen samasta funktiosta. Lohkareen päällä voi seistä.
- Mikään kasvi ei kasva lohkareen läpi. Kallion päällä kasvaa vain kitupuita, ja nekin avoimella, loivalla pinnalla.
- Maailma rakennetaan pieninä paloina (generaattorit, muutama ms kuvaa kohden). Uusi raskas rakennustyö tehdään samalla tavalla, ei kerralla.
- Varjokartta ja veden heijastus piirtävät puut kevyillä malleilla. Uusi yli 1 000 kolmion kasvi tarvitsee kevyen mallin tai harvennuksen (`thinGeometry`).
- Piirtotarkkuus laskee itsestään, kun peli jää alle noin 38 kuvaan sekunnissa, ja palaa, jos laskusta ei ole apua.

## Soihtu lyödessä ja palavat olennot (ohje 309)
- **[PÄÄTETTY]** Tuli kädessä on yöllä vaihtokauppa (ohje 631): sudet ja hiidet näkevät sen 62 m päästä aukealla ja 38 m päästä metsässä (ilman tulta 34 ja 20 m), eikä hiipiminen auta. Vastineeksi ne pysyvät valopiirin reunalla ja rohkaistuvat hitaammin. Soihdun laittaminen pois auttaa karistamaan ne. Uusi yöllinen peto käyttää samaa `game.valoNakyy()`-etäisyyttä.
- Soihtu ei ole ase. Oma vahinko on pieni (8), mutta palavan soihdun osuma sytyttää: noin 6 s paloa, 4 vahinkoa sekunnissa. Sammunut soihtu vain kolhii.
- Huitominen (`src/torchfight.js`): yhdellä kädellä oikealta, takaisin vasemmalta ja ylhäältä. Pohjassa pidetty nappi jatkaa edellisen asennosta. Tauon jälkeen alkaa taas oikealta.
- Käden rajat kaikissa lyönneissä (ohje 311): kyynärpää ei mene hartian taakse, kyynärvarsi kiertyy alle 90° ja ranne taittuu alle 30°. Varsi on noin 50° kulmassa kyynärvarteen. Sivuttaisliike tehdään vartalon kierrolla. Mitataan jokaisesta uudesta lyönnistä.
- Sarja on yhtä liikettä (ohje 313): uusi huitaisu alkaa edellisen asennosta ja vauhdista, myös jaloissa ja vartalossa (`torchMotion`, `chainLegs`). Mikään ruumiinosa ei saa hypätä yhdessä ruudussa. Torjunnassa soihtu keinuu hitaasti, ei työntöjä.
- Torjunta: soihtu työnnetään suoralla kädellä eteen, sitä heilutellaan ja tyrkitään noin kerran sekunnissa, ja vapaa käsi suojaa kasvoja kuumuudelta. Liekki pysyy yli 0,6 m päässä päästä.
- Palaminen (`src/palo.js`): olennon oma malli piirretään päällekkäisinä, nousevina kuorina (`src/palokuori.js`), joten tuli noudattaa kehon muotoa, ja turkki hiiltyy. Irralliset pystyliekit näyttivät kynttilöiltä, niitä ei käytetä. Valo tulee nuotioiden valoista, uusia valoja ei lisätä. Vesi sammuttaa heti, sade nopeuttaa sammumista.
- Paniikki on lajin oma pako, joka lukee tilan `o.fire`: susi säntäilee ja muu lauma säikähtää, hiisi pakenee huitoen, maahinen juoksee kiljuen ja sukeltaa maan alle sammumaan, sorkkaeläimet ja jänis käyttävät omaa paniikkiaan. Uusi olento tarvitsee rivin `KIND`-tauluun ja haaran `panic()`-kohtaan.

## Tuli: nuotio ja soihtu (ohje 310)
- Liekki on kolmiulotteinen (`src/flame.js`): varjostin kulkee laatikon läpi ja kerää hehkua nousevasta kohinasta. Ei litteitä liekkitasoja. Sama liekki on nuotiossa ja soihdussa, ja halot peittävät sen oikein.
- Tulen värit valitaan näytön arvoina ja muunnetaan varjostimessa lineaarisiksi. Muuten jälkikäsittely vaalentaa tulen valkoiseksi.
- Nuotio paukahtaa 1,5-7,5 sekunnin välein ja sinkoaa 1-5 kekälettä. Ne lentävät kaaressa, pomppaavat maasta ja hiipuvat keltaisesta punaisen kautta mustaksi. Ne eivät satuta eivätkä sytytä mitään.
- Nuotion ympärillä (1,15 m) ei kasva ruohoa.

## Nuotio, sade ja seinät (ohje 328)

- Uusi nuotio palaa 10 min eli yhden yön (`FIRE_START`), yksi puu lisää 2 min, enintään 20 min. Sade 2,5-kertaistaa ja myrsky 3,5-kertaistaa kulutuksen. Katto tai luola suojaa.
- Sammunut nuotio ei lämmitä, valaise, paista, kuumenna kvartsisuonta eikä karkota ketään. Se syttyy uudelleen yhdellä puulla ja pysyy herätyspaikkana.
- Sade kastelee pelaajan, jos pään päällä ei ole kattoa.
- Seinät pysäyttävät hiidet, maahiset ja sudet sekä iskut, puremat, kävyt ja nuolet molempiin suuntiin. Avoimesta ovesta hiisi tulee sisään. Aidan yli ylettyy lyömään.
- Keihäs: 34 vahinkoa hiiteen ja 3,6 m ulottuvuus (nuija 25 ja 2,7 m), mutta hitaampi.

## Otteet ja työn rytmi (ohjeet 349-351)
- Käsi puristaa esineen vartta tai kahvaa, eikä mene minkään läpi. Sormet lasketaan varren paksuudesta, joten uusi esine tarvitsee vain paksuutensa (`VARSI`, `src/sormet.js`).
- Isku ei koskaan siirrä hahmoa. Jalan saa ottaa tueksi eteen.
- Kun työtä jatketaan pohjassa pidetyllä napilla, kädet eivät käy sivuilla iskujen välissä. Työkalu nousee osumasta suoraan seuraavaan iskuun.
- Mikään ei kulje pään tai parran läpi: ei käsi, varsi, jänne eikä kilpi.
- Rytmi (ohje 353): nosto on ripeä, isku painava ja palautus lyhyt, eikä ylhäällä seisota. Kevyt ase osuu noin 0,3 sekunnissa, raskas noin 0,5:ssä. Tätä nopeampi näyttää typerältä.

## Asetukset (ohjeet 358-360)
- Jokaisella uudella ominaisuudella, joka on raskas, äänekäs tai näppäimen takana, on paikka asetuksissa: raskas tehoste `EFEKTIT`-listaan ja tasoihin (`TASOT`), ääni oikealle väylälle ja näppäin `RYHMAT`-taulukkoon.
- Pelin tekstissä ei lue näppäimen nimeä suoraan, vaan se haetaan (`vihje`, `vihjeSana`, `tayta`), koska pelaaja voi vaihtaa sen.
- Selite kertoo, mitä asetus muuttaa kuvassa tai pelissä. Raskaille asetuksille merkitään kuormitus 1–3.
- Peli tehdään tietokoneelle: hiiri ja näppäimistö.

## Menukuvat (ohjeet 362-364)
- Kuvat otetaan aina pelin sisältä (`tools/menukuvat`), ei kuvageneraattorilla. Poikkeus on latausruudun suokuva, joka jää.
- Tapahtumat ovat kuvan oikealla puoliskolla. Vasemmalla on rauhallinen alue tekstille, mutta silläkin on katsottavaa, koska kuva näkyy läpi.
- Yhdessä kuvassa on yksi selvä tapahtuma ja yksi vahva valonlähde (aurinko, soihtu, nuotio, salama, revontulet).
- Kuva elää, mutta hahmo pysyy paikallaan: vesi, kasvit, tuli, savu, sade, pilvet ja kameran hidas liike riittävät.
- Kun peliin tulee uusi olento tai paikka, siitä voi tehdä kohtauksen lisää: tiedosto `kohtaukset`-kansioon (hahmot luetellaan `S.hahmot`-listassa) ja rivi `src/valikko/kuvat.js`:n `KUVAT`-listaan.

## Valikoiden tyyli (ohjeet 365-374)
- Päävalikossa, asetuksissa ja tauolla kuva näkyy läpi koko ajan. Ei paneeleita, kehyksiä eikä laatikoita: teksti on suoraan kuvan päällä, ja kuva vain tummenee tekstin alta. Pelin omissa näkymissä (reppu, rakentaminen) on tummat paneelit, katso Kartta, reppu ja rakennusvalikko.
- Vähän asioita kerrallaan. Päävalikossa on vain kohdat ja tallennuksen päivä ja paikka. Muu tieto on omalla sivullaan.
- Moderni osuus on asettelussa: yksi vasen linja, selvä kokojärjestys, tasainen rytmi ja paljon tilaa. Kotoisuus tulee kuvista ja kivilogosta.
- Pikselitaidetta on kaksi asiaa: kivilogo ja saavutusten kuvakkeet. Avaamaton saavutus on pimeänä munalukon takana (ohje 376). Niiden pikseli on samankokoinen.
- Värit: luu #F1EADD (teksti), himmeä luu #C9C0B2 (toissijainen teksti) ja tuli #FFC274 (valinta). Muita korostusvärejä ei ole.
- Fontit: Cinzel otsikoihin ja kohtiin, EB Garamond kaikkeen muuhun.
- Valittu kohta: teksti muuttuu oranssiksi. Ei liekkiä vieressä, käyttäjä ei pidä siitä (ohje 377). Asetuksissa valinnat ovat tekstiä, jonka alla on viiva, ja säätimet ohuita.
- **Linjat ovat yhteiset kaikille näkymille, myös pelin sisällä.** Mitat ovat `:root`-muuttujina (`src/index.html`): vasen linja `--L` (124), ylälinja `--T` (104), alarivi `--B` (60) ja sarakkeet `--s2`, `--s3`, `--s4`, kaikki 1920 x 1080 -ruudun pikseleinä kerrottuna `--v`:llä. Kaikki teksti on tasattu vasempaan. Oikean reunan tieto (näppäinvihjeet, lukumäärät) päättyy saman levyiseen marginaaliin.
- Alarivillä on vasemmalla aina paluu (Takaisin tai Sulje) ja oikealla näppäimet. Päätoiminto (Valmista, Rakenna, Ota kaikki) on oman sarakkeensa lopussa.
- Pelin päällä olevan pienen tekstin varjo on `--hvarjo`, jotta se erottuu kirkkaasta ruohosta ja taivaasta.
- Uusi pelin sisäinen näkymä: luokka `ui`, osat luokalla `osa` ja niille `paneeli()`, otsikko `ots`, lokerot `kolo`, rivit `rivi()` (`src/valikko/rivi.js`) ja näppäimet `keyRow()` (`src/uiskin.js`).
- Uusi näkymä päävalikkoon: metodi `Menu`-luokkaan (`valikko.js`), joka palauttaa otsikon, sisällön ja listan kohdat.

## Ruoat ja syömisäänet (ohje 416)
- **[PÄÄTETTY]** Jokaisella ruokatyypillä on oma syömisäänensä. Marjat ja liha ovat valmiina. Uudelle ruoalle merkitään laji kohtaan `aani` (`src/food.js`).
- **[PÄÄTETTY]** Ruoka syödään F:llä: pikavalikosta valittuna tai repussa hiiren alta.
- **[AUKI]** Sienen oma ääni ja rapea ruoka, jolle sipsiäänen puraisu sopii.

## Päävalikon uutiset (ohje 415)
- **[PÄÄTETTY]** Ei erillistä ikkunaa kuvan päälle. Uutinen vuorottelee kuvan tekstin kanssa oikeassa yläkulmassa, ja valikossa on rivi Uutiset. Päivitykset tulevat itsestään muutoslokista. Kirjoitukset ja ilmoitukset kirjoitetaan käsin tiedostoon `src/valikko/uutiset.md`.

## Rakentamisen uudistus (ohje 446)
**[PÄÄTETTY]** Hyväksytty ohjeessa 448. Kiinnittyminen ja rakennusasetusten ikkuna ovat pelissä, tarkkuustyökalut (haamun lukitus, siirto nuolilla, rivin veto, kumoaminen) puuttuvat.

**Mitattu nykytilanne (v0.111.1):** pelaaja seisoo lattian vieressä ja tähtää yli viereiseen ruutuun. Uusi lattia osuu samaan tasoon 0–5 % tähtäyksistä. Muuten se menee vanhan päälle, väärälle korkeudelle tai toiseen ruutuun.
- Korkeus otetaan maastosta joka palalle erikseen (`snap()`, src/builds.js), ellei tähtäin osu vanhan lattian 20 cm korkeaan kylkeen.
- Lattian yläpintaan tähtääminen pinoaa uuden lattian vanhan päälle.
- Seinä valitsee suuntansa lähimmästä ruudun reunasta: kierto 0, 45 ja 90 astetta antavat saman tuloksen. Koko ruudukko on sidottu ilmansuuntiin.

**Vaihe 1: kiinnittyminen ja kierto**
- Jokaisella rakennuksella on oma runko (paikka, suunta, korkeus). Ensimmäinen pala asetetaan vapaasti mihin suuntaan tahansa, ja muut palat jatkavat sen tasoa ja suuntaa.
- Haamu valitsee tähtäintä lähimmän vapaan liitoskohdan. Lattia jatkuu samassa tasossa, vaikka tähtäisi vanhan lattian päälle tai maahan sen vieressä. Näppäin vaihtaa seuraavaan mahdolliseen kohtaan.
- Lattia ei tee itselleen tukia (ohje 489). Se kantaa, jos jokin kohta koskettaa maata tai sitä tukee toinen pala. Muuten pelaaja rakentaa pylväät itse.
- Rulla kääntää aina sitä, mitä näkee, myös seinää.
- Törmäykset, tähtäys ja kantavuus lasketaan rakennuksen omassa suunnassa (nyt laatikot ovat ilmansuuntien mukaisia). Vanhat tallennukset saavat rungon, jonka suunta on 0 astetta.
- Asetukset pois rakennusvalikosta. Pikanäppäimet rakentaessa ja pieni oma ikkuna, joka aukeaa näppäimestä.

**Vaihe 2: tarkkuus ja nopeus:** haamun lukitus ja siirto nuolilla 10 cm kerrallaan, rivin veto kerralla, tähdätyn palan poiminta käteen, viimeisen palan peruminen.

**Vaihe 3: koneet:** oma lukunsa alla. Käyttäjä on innostunein tästä (ohje 447), joten koneet tehdään heti vaiheen 1 jälkeen.

**Vaihe 4: talo herää.** Kun taloon on asettunut haltija, sen saa herätettyä. Nurkkien alta nousee kantojalkoja, ja koko itse rakennettu talo lähtee kävelemään.
- Rakenne ratkaisee: paino, jalkojen määrä ja paikat sekä painopiste määräävät nopeuden ja tasapainon. Huonosti tehty talo ontuu, kallistuu tai pudottaa paloja.
- Talo on olento eikä ajoneuvo: sitä pyydetään, ei ohjata. Laho ja laiminlyöty talo ei tottele, hyvin hoidettu potkii hiidet pihalta.
- Tausta: kannon nokkaan juurijalkojen varaan rakennetut varastoaitat, joista kananjalkamökinkin on arveltu saaneen alkunsa (yksi useista selityksistä).
- Käveleviä tukikohtia on jo peleissä (Last Oasis, Driftholm), mutta niissä ne ovat kulkuneuvoja. Tässä tavallinen talo herää henkiin.
- Tekniikka: talo liikkuu siirtämällä vaiheen 1 runkoa, joten vaihe 1 on tämän pohja.

## Koneet (ohje 447)
**[PÄÄTETTY]** (ohje 448; tekojärjestyksen kohta 1 on pelissä) Redstonen kaltainen rakentelu ilman sähköä ja taikaa. Kaikki toimii vedolla, pyörityksellä ja painolla, ja toiminnan näkee koneesta.

**Kaksi voimaa**
- **Veto** kulkee köyttä pitkin: köysi on kireällä tai löysällä, ja siinä vaikuttaa kiloja. Väkipyörä kääntää suunnan, ja taljapyörä kaksinkertaistaa voiman puolella matkalla.
- **Pyöritys** kulkee akselia pitkin: nopeus ja vääntö. Ratasparin koot vaihtavat nopeutta väännöksi. Liian raskas kuorma pysäyttää koneen.

**Osat**
- Voimanlähteet: kampi, kivikori (paino, jonka kivimäärä säädetään), vesiratas, tuulimylly.
- Välitys: köysi, väkipyörä, kela, akseli, hammasratas, vipu, salpa.
- Aistit: astinlauta, ansalanka, koho (veden pinta), sadeastia (täyttyy sateella ja painaa), palava köysi (kertakäyttöinen ajastin).
- Työtä tekevät: nostoportti, laskusilta, luukku, hissi, putoava tukki, heittovipu, vesivasara, myllynkivi, saha, kello.

**Logiikka syntyy mekaniikasta**
- JA: kaksi salpaa samassa portissa. TAI: kaksi köyttä samassa vivussa. EI: vastapaino, joka kääntää toiminnan.
- Muisti: salpa jää asentoonsa. Kello: vesikeinu täyttyy, kaatuu ja vetää köydestä tasaisin välein.
- Kynnysarvo: kiviä lisäämällä säädetään, kuinka painava askel laukaisee. Jänis ei laukaise, hiisi laukaisee.

**Käytettävyys:** köysi vedetään osasta toiseen kahdella napsautuksella. Vasara kädessä näkyy, mihin suuntaan voima kulkee, ja jumissa oleva kohta näkyy punaisena syineen ("Vastapaino on 20 kg liian kevyt").

**Tekniikka:** ei vapaata fysiikkaa. Koneet ovat verkko, joka lasketaan kiintein askelin ja samalla tuloksella joka kerta; muuttumaton kone ei kuluta tehoa. Kaukaiset koneet nukkuvat.

**Tekojärjestys**
1. Köysi, väkipyörä, kivikori, vipu, salpa, astinlauta, nostoportti ja putoava tukki. Näillä syntyvät jo kaikki logiikan peruspalat.
2. Vesiratas, akseli, rattaat, kela, hissi, vesivasara ja vesikeinu.
3. Tuulimylly, sadeastia, koho, saha, mylly ja heittovipu.

**Heräävä talo ja koneet:** kantojalat ovat koneen osia ja talon haltija on moottori, joka pyörittää akselia. Pelaaja rakentaa voimansiirron itse, joten askellus riippuu rattaista.

**Voimat pelissä (kohta 1):** vipu 50 kg, pelaaja astinlaudalla 80, hiisi 110, susi 40, maahinen 30, jänis 4. Nostoportti 40 kg, kivikori 5 kg, jokainen säätökivi 10 kg. Astinlaudan kivet vähentävät sen vetoa.
**Rakennusvalikon osastot (ohje 448):** Rakennuspalat, Kalusteet (arkut, vuoteet, nuotio, työpisteet) ja Mekaniikka (kaikki koneet).
**Koneiden ulkonäkö (ohje 449):** koneet eivät saa näyttää keskenään samalta. Jokaisella on oma puulajien yhdistelmänsä, ja punamulta merkitsee osia, joihin koneen toiminta liittyy. Koneiden rungoissa ei käytetä koivua (ohje 451).
**Honkahirret (ohje 452):** honkapylväs, honkaorsi ja hirsiseinä ovat pyöreää, melko suoraa hirttä. Ei neliskanttisia parruja.
**Limitys (ohje 453):** rakennuspalat eivät estä toisiaan. Asettamisen estävät vain pelaaja, otus, puu, kivi ja täsmälleen samassa paikassa oleva samanlainen pala.

## Puunkaato (ohje 481)
**[TEHTY]** Lovi syntyy osumakohtaan, puu kaatuu fysiikalla ja runko pilkotaan maassa. Suunta = iskut + puun oma kallistus + rinne + tuuli, joten kaatosuuntaan voi vaikuttaa mutta siihen ei voi täysin luottaa.
**Jatkoideoita:** kaatuva puu kaataa pienempiä puita ja rikkoo rakennuksia, rungon vetäminen köydellä, tukkiränni, uitto (rungot kelluvat jo), oma kaatoääni ja narina.

## Esineen tarkastelu (ohje 484)
**[TEHTY]** Jokainen löydetty esine avautuu omaan ikkunaansa samalla näppäimellä kaikissa valikoissa. Ikkuna on sekä toimintovalikko että tarkastelu: malli keskellä, kuvaus ja toiminnot vasemmalla, luvut oikealla. Tuntematonta esinettä ei voi tarkastella, eikä ikkuna paljasta avaamattomia reseptejä.
**Sääntö (ohje 485):** enintään viisi lukua ja valtti. Näytetään vain se, mikä auttaa valitsemaan. Iskun paino, väsytys, torjunnan ajoitus, ote ja vastaavat jäävät pois.
- Ase ja kilpi: vahinko, nopeus, ulottuvuus, torjunta + valtti.
- Työkalu: tehokkuus, työtahti, kestävyys, mihin pystyy + valtti.
- Rakennuspala: koko, kantokyky, kestävyys ulkona, lujuus.
- Aine: ei lukupaneelia, ellei aineella ole omaa ominaisuutta.

## Seitakivet (ohjeet 489–491: "Tehää toi pia")
**Ehto:** voimat eivät tule pomoilta, eikä kiviin ripusteta palkintoja tai kutsuta niillä pomoa (liian lähellä Valheimia).
**Suositus, "Valkoinen poro":** harvinainen valkoinen poro johdattaa nukkuvalle seidalle. Sitä ei saa säikyttää eikä metsästää. Seidan alla on luola, joka aukeaa vain poron perässä. Jokaisen haltijan luola on oma koettelemuksensa ilman pomoa: Ahti vesi ja hengen pidätys, Tapio hiipiminen pimeässä, Ukko ukkonen ja korkeat paikat, Mielikki eläimen auttaminen, Väinämöinen sävelmän toistaminen. Lopussa voima.
**Muut vaihtoehdot:** porotokka oman seidan hoidettavana; lovi (matka eläimen hahmossa); pelkkä harvinainen luola ilman poroa.

**Käyttäjän valinta (ohje 513): valkoinen poro ja ilmestykset.** Kun pelaaja on nähnyt valkoisen poron ensimmäisen kerran, haltijat alkavat joskus näyttäytyä kaukana.
**Poro näkyy vain yöllä (ohje 616, tehty).** Ensimmäisellä kerralla se vain pakenee. Kun Tapion ehto täyttyy, poro ei enää pakene vaan odottaa ja johdattaa seidalle (ohje 617, tehty). Nukkuva seita on pelkkä kivi, jossa on punamultamaalaus. Mielikin, Ahdin, Ukon ja Väinämöisen omat ehdot ja ilmestykset puuttuvat vielä; siihen asti poro vie niille järjestyksessä vähintään 3 päivän välein. Luolakoetukset myöhemmin.
**Ehdotus ilmestyksiksi (hyväksytty, ohje 514):**
- Ahti: aamu-usvassa kaukana merellä, vajoaa veteen. Ukko: ukonilmalla pilvien takana, näkyy salaman välähdyksessä. Tapio: hämärässä metsänrajassa, luullaan ensin puuksi. Mielikki: yöttömän yön tai aamun niityllä eläinten keskellä. Väinämöinen: tyynellä järvellä tai suolla revontulten aikaan, kantele kuuluu ennen kuin hahmo näkyy.
- Tapio on pieni näky kaukana metsässä, joka voi jopa säikäyttää. Se katoaa savuksi, heti jos sitä lähestyy (ohje 618). Sama periaate sopii muihinkin haltijoihin: ei koskaan läheltä eikä selkeästi.
- Harvinaisia ja lyhyitä. Ei ilmoitusta, merkkiä eikä ääntä, joka paljastaa ne. Haihtuvat, kun lähestyy. Pelaaja voi jäädä epävarmaksi näkemästään.
- Ilmestys näkyy oman seidan suunnassa, joten se on samalla vihje. Seidan herättyä sama haltija voi näyttäytyä lähempänä.
- Ehdotus: nukkuva seita ei hehku; punamultamaalaus riimujen tilalle; voimat muuttavat pelaamista eivätkä vain lukuja.

**Ilmestykset ja ehdot:** kaukaiset ilmestykset alkavat heti, kun poro on nähty, ja kertovat vain, että saarella on jotakin. Ehto ratkaisee, milloin seita voi herätä ja milloin ilmestys alkaa näyttää sen suunnan.

**Milloin kukin seita voi herätä (ohjeet 514 ja 516, PÄÄTETTY):** haltija alkaa näyttäytyä vasta, kun sen ehto täyttyy, ja poro johdattaa vain sille seidalle, joka on vuorossa. Ennen sitä kivi on pelkkä kivi. Pomo voi avata tien, mutta voima tulee aina seidalta. Peli ei näytä ehtoja listana. Seitojen välissä kuluu vähintään muutama päivä.
1. Tapio: valkoinen poro nähty ja vähintään 8 yötä selvitty. Yö, jona kuolee, ei kelpaa.
2. Mielikki: eläimen auttaminen, esimerkiksi suden ajaman vasan pelastaminen.
3. Ahti: Näkki päihitetty (malli `nakki_haltija.glb` on jo jemmassa). Pomo.
4. Ukko: ukonilma koettu tunturin laella, parempi kirves tehty. Myöhemmin tähän voi tulla pomo.
5. Väinämöinen: muut neljä hereillä ja oma kantele tehty. Tämän jälkeen Louhi.

## Unet (ohje 492, MYÖHEMMIN)
**Unet kertovat tarinaa (ohje 641):** järjestys on kohdassa "Tarinan kulku ja pomot".
Nukkuessa on 7 sekuntia pimeää, jonka aikana nurkassa pyörii hannunvaakuna. Siihen voi myöhemmin tulla unia: esimerkiksi vilaus valkoisesta porosta ja suunnasta, josta sen löytää.

## Hahmon ulkonäkö (ohje 495)
- Ulkonäkö vaihdetaan päävalikosta tai tauolta milloin vain, eikä se maksa mitään tai vaikuta peliin. Valinta on pelaajan, ei tarinan.
- Ihonsävyt ovat vaalean eri sävyjä, kuten käyttäjä toivoi. Oletus on lähellä entistä hahmoa: taakse kammattu ruskea tukka ja täysparta.
- Tukka, parta ja pää ovat erillisiä malleja samassa luurangossa. Uusi malli lisätään `hiukset.js`:n tai `parrat.js`:n `MALLIT`-listaan ja `ulkonako.js`:n valintoihin; näkymä piirtää pikkukuvan itse.
- Sama rakenne sopii myöhemmin vaatteille (oma verkko samaan luurankoon).
- **Vaatteet (ohjeet 524-526):** jokainen kappale on oma esineensä: hattu, takki, housut ja saappaat. Nahasta ei puhuta kypäränä. Takki on aina hihallinen. Tuohesta tehdään hattu ja virsut. Ulkoasu (527): kerroksia, ei yhtä pintaa. Hillitty mokka alla, tumma nahka päällä, turkista reunoissa, leveä vyö ja siteitä. **[PÄÄTETTY 528]** Turkisasu (turkislakki, turkistakki, mokkahousut, turkissaappaat) kuuluu myöhempään peliin ja on tallessa koodissa. Alkupelin nahka-asu on karumpi ja suojaa vähemmän. Turkisasun taso, reseptit ja mahdollinen susiturkis ovat auki.

## Maasoihtu (ohje 535)
- Kaluste, joka seisoo kolmella jalalla maassa tai lattialla. Pystytetään sammuneena, ja tuli kannetaan siihen palavalla käsisoihdulla.
- Palaa ilman polttoainetta. Tavallinen sade pienentää liekkiä, ja vain myrsky taivasalla sammuttaa sen, joten katon alla se palaa aina.
- Sammunut käsisoihtu syttyy maasoihdusta. Maasoihtu ei suojaa hiisiltä eikä lämmitä niin kuin nuotio.

## Lapio ja maaston muokkaus (ohje 562)
- Lapion virka on maaston muokkaus: vasen nostaa, oikea laskee, rullan painallus tekee polkua. Omaa valikkoa ei ole, koska kolme nappia riittää.
- Muokattu maa jää paljaaksi mullaksi. Korkeusviivat saa näkyviin ja pois.
- Nosto ei maksa multaa eikä lasku anna sitä.
- Lapiolla on omat tarttumisasetukset (ohje 563), jotta talon pohjan saa samaan suuntaan ja tasoon kuin rakennuksen.

## Tulinuoli (ohje 563)
- Virka: valo ja tuli kauas. Osuma itsessään on puunuolta heikompi, ja nuoli maksaa tuohta ja pihkaa.
- Nuolta vaihdetaan jousi kädessä, eikä sitä tarvitse pitää pikavalikossa.

## Kuokka ja viljely (ohjeet 565–568)
- Työnjako: kirves kaataa puut, lapio muotoilee ja raivaa maan, kuokka tekee viljelymaan ja palauttaa ruohon.
- Pelto ei saa näyttää laatoitetulta (ohje 569): muoto voi olla neliömäinen, mutta reuna on rosoinen ja haalistuu maahan.
- Kuokassa on nyt vain nämä kaksi toimintoa. Istutus tulee myöhemmin: ehdotus on, että siemen otetaan käteen ja istutetaan osoitettuun kohtaan ilman ikkunaa (ei vielä päätetty).

## Sää (ohje 635)
- **Sateella on vaiheet:** tihku, sade, rankkasade, ukkonen, ukkosmyrsky. Tavallinen sade pysyy hillittynä, jotta kaatosade ja myrsky tuntuvat.
- **Myrskyllä on kaari:** taivas tummuu ja tyyntyy, kaukana välkkyy, puuska ja sade iskevät kerralla, lopuksi sade hiipuu tihkuksi ja maa jää höyryämään.
- **Kaatosade** nostaa maasta vesihöyryä, jota tuuli ajaa. Katon alla ilma on kirkas.
- **Salama** voi kaataa puun mutta ei koske pelaajaan, rakennuksiin eikä nuotioon.

## Tarinan kulku ja pomot (ohje 638) [EHDOTUS, käyttäjä ei ole vielä hyväksynyt]

### Juonen kooste (ohje 643)
Halla vie sadot pelaajan kotona etelässä. Hän lähtee laivalla pohjoiseen ottamaan selvää, jokin upottaa laivan, ja hän herää Sarajassa, autiolla saarella maailman pohjoislaidalla. Raunioista, unista ja hylyn paloista selviää, että Louhi on lukinnut Sammon Pohjolan kivimäkeen ja sen juuret imevät lämmön muilta mailta: ensin Sarajasta, nyt pelaajan kotoa. Valkoinen poro johdattaa seidoille, joista saa haltijoiden voimat. Isosta tammesta saa laivan puun ja Vipuselta puuttuvat sanat. Laivan upottanut Iku-Turso kaatuu ja meri aukeaa, mutta Louhi vie auringon ja kuun. Pitkä yö pakottaa Pohjolaan. Louhen kaaduttua aurinko nousee, Sampo särkyy ja sen muruset elvyttävät maat.
**Auki:** ensimmäinen pomo (Näkki vai Hiiden hirvi; hirvi muistuttaa Valheimin ensimmäistä pomoa), Ison tammen taistelu puunkaatona eikä puujättinä (Valheimin toinen pomo), Sarajan väen kohtalo, Pohjolan esivastus, jääkö pelaaja lopuksi Sarajaan.
**Käyttäjän rajat:** monta pomoa, ei yhtä loppupomoa, ei pomoa joka biomiin. Aarnimetsään puupomo, jonka juuret nousevat maasta (ensimmäinen tai toinen). Luolaan pomo. Pohjola luminen, kuolleita henkiä, lumimyrskyt, tykkylumi, jäljet lumessa, Louhi. Kalevala pohjana, fiktio sallittu.
**Punainen lanka:** Louhi vei Sammon Pohjolan kivimäkeen. Sampo juurtui, ja sen juuret kasvavat meren ali Sarajaan ja imevät saarelta elämän (juuret Kalevalasta, meren alitus omaa). Pelaaja tarvitsee veneen Pohjolaan: tammi antaa puun, Vipunen puuttuvat sanat.
**Ero Valheimiin:** pomoja ei kutsuta alttarilla, vaan ne tulevat vastaan tapahtumina. Pomo muuttaa maailmaa pysyvästi ja avaa tien, voima tulee seidalta.
1. **Hiiden hirvi** (havumetsä ja suo, kivikausi): hiisien lahopuusta ja oksista kyhäämä jättihirvi. Jahti, ei areena. Jälkeen valvottaja alkaa liikkua.
2. **Näkki** (järvi, yö): avaa Ahdin seidan. Malli valmiina.
3. **Iso tammi** (aarnimetsän sydän, hiottu kirves): peittää auringon. Juuret iskevät maasta, juuret poikki kirveellä ja polttaen, lopuksi kaato. Jälkeen valo pääsee aarnimetsään. Pudottaa veneen puun.
4. **Antero Vipunen** (suurin luola): suuaukko on jättiläisen suu, taistelu vatsassa. Antaa sanat, ei kuole. Jälkeen Louhi piilottaa auringon ja kuun muutamaksi päiväksi.
5. **Iku-Turso** (meri, venematka).
6. **Louhi** (Pohjola): kyhäytyy laivan hylystä kokoksi. Vaiheet mallin animaatioista. Ensin Pohjolan esivastus, esim. Tuonelan väki tai Pakkanen.
**Loppu:** Sampo särkyy mereen, ja muruset ajautuvat Sarajan rantoihin. Saari elpyy, peli jatkuu.
**Valinnaiset:** Otso (kunnioitettava karhu, ei pahis), Surma (Tuonelan hurtta), Ukon koetus ilman pomoa.
**Auki:** Hiiden hirvi vai Näkki ensin, tammi toisena vai kolmantena, auringon katoaminen, kuka pelaaja on (ehdotus: runon mereltä noussut pikku mies).

### Tarkennukset (ohje 639)
- **[PÄÄTETTY] Saraja on tavallista maailmaa,** sen pohjoinen laita. Ei rinnakkaismaailma, tuonpuoleinen eikä jumalien lähettämä sankari (liian lähellä Valheimia). Pohjoisessa on meri ja sen takana Pohjola. Pelaaja herää Sarajassa. Siellä on joskus ollut vähän ihmisiä, mutta nyt ei ketään (ohje 640 korjasi ohjetta 639).
- **[PÄÄTETTY] Pitkä yö:** kun toiseksi viimeinen pomo on voitettu, Louhi vie auringon ja kuun. Oma välianimaatio. Yö jatkuu, kunnes Louhi on voitettu. Hiisiä tulee paljon enemmän ja paine kasvaa, joten pelaajan on lähdettävä.
- **[PÄÄTETTY, ohje 640] Pelaajan tausta:** kotona etelässä halla vie sadot, ja hän lähtee laivalla pohjoiseen ottamaan selvää miksi. Syypää on Pohjolan emäntä Louhi. Laivan upottaa Iku-Turso.
- [EHDOTUS] Iku-Turso taistellaan Sarajan rannikolla ennen pitkää yötä, jolloin se on toiseksi viimeinen pomo. Sen kaatuminen avaa meren ja herättää Louhen huomion.
- [EHDOTUS] Pitkän yön eteneminen: 1) hiidet tulevat niitylle asti, 2) ne hakeutuvat nuotioille ja rakennuksille, 3) laumat, pakkanen ja ensimmäinen lumi pohjoisrannalla. Paineella on katto, ja herätetyt seidat ovat turvapaikkoja, jottei tallennus jää umpikujaan. Valona revontulet ja tähdet, ei pelkkä musta. Marjat eivät kasva. Louhen jälkeen aurinko nousee.
- **[PÄÄTETTY, ohje 640] Entiset asukkaat:** kalliomaalaukset ovat heidän. Myöhemmin myös vanhoja kiviraunioita, kivijalkoja ja temppeleitä.
- **[HYVÄKSYTTY, ohje 641]** Miten halla syntyy: Louhi lukitsi Sammon kivimäkeen yhdeksän lukon taakse, jotta sen onni jää Pohjolaan. Sammon juuret imevät lämmön muilta mailta, pohjoisesta alkaen. Halla vei ensin Sarajan väen, ja nyt se on ehtinyt pelaajan kotiin. Rauniot näyttävät siis, mitä kotona on tulossa.
- **[HYVÄKSYTTY, ohje 641]** Alun välianimaatio (noin minuutti, kertoja on pelaaja itse): paleltunut pelto, lähtö, laiva merellä, sumu ja kylmä, jokin iso liikkuu laivan alla, isku, musta ruutu, herääminen rannalla. Pelaaja tietää, miksi lähti, mutta ei, mikä laivan upotti.
- **[HYVÄKSYTTY, ohje 641]** Vihjeet järjestyksessä: 1) hylyn palat aloitusrannalla ja niissä oudot jäljet, 2) unet, 3) raunioiden kuvat merihirviöstä ja hallasta, 4) Vipunen kertoo Sammosta, 5) Iku-Turson kyljessä roikkuu pelaajan laivan masto ja köysi, 6) se vartioi merta Louhen puolesta.
- **[PÄÄTETTY, ohje 641] Unet kuuluvat tarinaan.** Ne ovat pelaajan omia muistoja laivamatkasta ja kodista, ja ne täydentävät alun välianimaation musta ruutu -kohdan. Paikka on nukkumisen 7 sekunnin pimeä (ks. "Unet", ohje 492).
- [EHDOTUS] Unien järjestys. Uni vaihtuu tarinan edetessä, ei pelkän öiden määrän mukaan, ja sama uni voi toistua hieman pidempänä:
  1. Ensimmäiset yöt: aaltojen ääni, laivan narina, kylmä hengitys.
  2. Hylyn palat löydetty: isku, kaatuva masto, vettä kaikkialla.
  3. Valkoinen poro nähty: poro seisoo lumessa ja katsoo pohjoiseen (vihje seidan suunnasta).
  4. Rauniot löydetty: kotipelto huurteessa, ja sen paikalla hetken Sarajan rauniot.
  5. Iso tammi kaadettu: juuret kulkevat meren pohjassa kohti pohjoista.
  6. Vipunen kohdattu: valtava silmä tai kylki aukeaa vedessä laivan alla. Hahmo jää vielä epäselväksi.
  7. Iku-Turso voitettu: uni upotuksesta kokonaan.
  8. Pitkä yö: ei unta lainkaan, vain pimeä ja siipien ääni.
  9. Louhi voitettu: kotipelto vihreänä.
- **[AUKI]** Mitä Sarajan väelle kävi: kuolivat hallaan, lähtivät etelään vai muuttuivat hiisiksi?

## Pyöveli (ohje 659) [tehty, tarkoitus auki]
Käyttäjä halusi pelin viholliseksi pyövelin, mutta ei vielä tiennyt, mihin tarkoitukseen. Siksi se ei ilmesty maailmaan itsestään eikä pudota mitään. Sen voi kutsua kehittäjätyökaluista.
- **Ulkoasu:** säkkikankainen huppu, jossa on epätasaiset silmänreiät, paikka poskessa ja köysi kaulassa. Nahkainen hartiasuoja ja pitkä esiliina, jonka rintaan on piirretty tukkimiehen kirjanpito. Köysikieppi vyöllä, säärikääreet, pitkävartinen mestauskirves.
- **Luonne:** ei karju eikä juokse. Seisoo kirveeseensä nojaten, ja pää kääntyy pelaajan perään ennen kuin mies liikkuu. Raahaa kirvestä perässään, ja raapiva ääni kuuluu ennen kuin hänet näkee.
- **Taistelu:** kolme iskua, joista jokaiseen on oma vastaus. Mestaukseen sivuaskel (kirves jää maahan kiinni, pisin aukko), pyyhkäisyyn väistö tai ajoitettu torjunta, tuuppaukseen liikkeellä pysyminen.
- **Ehdotuksia tarkoitukseksi (käyttäjä ei ole valinnut):** 1) vanhan kylän raunioiden vartija, joka liittyy siihen, mitä Sarajan ihmisille kävi; kirjanpito esiliinassa kertoo, kuinka monta. 2) Pohjolan portin vartija ennen Louhea.

