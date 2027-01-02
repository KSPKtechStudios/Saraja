# Ohjeloki — käyttäjän pyynnöt ja ohjeet

Kaikki käyttäjän antamat ohjeet kirjataan tähän aikajärjestyksessä, jotta seuraava työsessio näkee,
mitä on pyydetty. Uusimmat merkinnät ovat alimpana.

## 2026-12-12 — Sessio 1

1. **Pelin luominen**: Tee Valheimin kaltainen seikkailu- ja selviytymispeli.
   - Teema: **muinaissuomalainen mytologia**.
   - Grafiikka: **pikseligrafiikan ja hyvän grafiikan yhdistelmä** (kuten Valheim).
   - Kuvakulma: **kolmas persoona**.
   - Nimi: **Saraja**.
   - Alusta: **selain**, pelattava paikallisesti/offline.
2. **Dokumentointi**: Pidä lokeja, muutoslokia ja tehtävälistoja, joista näkee
   - mitä ohjeita käyttäjä on antanut,
   - mitä on tehty ja muokattu,
   - kokonaiskuvan edistymisestä seuraavia sessioita varten.
3. **Ensimmäiset työvaiheet** (käyttäjän järjestys): maailman generointi, hahmon liikkumisen fysiikka,
   pelaajahahmon malli ja muinaissuomalaiset mytologiaelementit.
4. **Repositorio**: Kloonaa `KSPKtechStudios/Game3` ja vie peli sinne. Kaikki Unreal-tiedostot saa poistaa.
   *Huom:* kloonatussa repossa oli vain `README.md`, eikä siinä ollut Unreal-tiedostoja poistettavaksi.
5. **Pelauslinkki GitHubiin**: Peli pitää saada pelattavaksi raw.githackin kautta, ja pelauslinkin pitää näkyä GitHubissa.
   → Peli vietiin `main`-haaraan, ja linkki lisättiin README:n alkuun.
6. **Grafiikan suunta** (referenssikuva Valheimista): tavoitteena on Valheim-tyylinen, melko realistinen
   ympäristö ja muhkea tunnelma, jossa tekstuurit ovat pikselimäisiä. Edellinen versio oli liian pikselitaidetta.
   Tekstuurien ei tarvitse olla huippulaatuisia eikä 4K.
7. **Salaperäinen ja usvainen aarnimetsä**: haluttiin Valheimin Black Forestin kaltainen tunnelma, jossa on hyvin
   korkeita mäntyjä ja kuusia, jotka huojuvat tuulessa. Referensseinä oli kolme valokuvaa suomalaisesta aarnimetsästä:
   pitkärunkoisia honkia, tummaa kuusikkoa ja pitkospuut, sammal- ja mustikkapohja, saniaisia sekä lahopuita.
8. **Aarnimetsän valo**: valoa vähemmän. Kun astuu aarnimetsään, näytön pitää hämärtyä ja ilman muuttua aivan kevyesti
   usvaiseksi. Auringonvalon pitää tulla kevyinä valonsäteinä (god rays) oksiston välistä maahan. Tämä on
   "viimeinen mukava tunnelmanluoja".
9. **Nykyaikainen grafiikka**: geometriset valopylväät näyttivät liian pikselisiltä. Ideana on, että tekstuurit ja mallit
   ovat vähän retroja, mutta grafiikan pitää olla aivan nykypäivää: heijastukset, varjot, god rays, bloom, SSAO, DOF ja niin edelleen.
10. **Selkeämpi näkyvyys latvuston alla**: aarnimetsän matalia kuusia vähemmän.
11. **Paremmat puumallit Blenderillä**: männyt ja osin kuusetkin olivat surkean näköisiä. Mallit tehdään Blenderillä:
    ei 4K-malleja, vaan suhteellisen realistisia, joissa saa olla pientä kantikkuutta. Tekstuurit luovat lopullisen vaikutelman.
    *Huom:* käyttäjän Blender MCP on auki käyttäjän omalla koneella, eikä pilvi-istunto tavoita sitä. Siksi Blender (5.3) asennettiin
    Python-moduulina (`pip install bpy`) ja mallit tehtiin skriptillä `tools/blender/make_trees.py`.
12. **Efektejä liikaa**: v0.4.0:n efektit olivat yhdessä liian voimakkaita. Ne pitää hillitä.
13. **Huonolaatuiset säteet näkyvät edelleen, puut liian lähekkäin; tee männyt ja kuuset kunnolla Blenderissä ja anna niille
    paremmat, tarkemmat ja siistit pikselitekstuurit.**
    *Huom:* käyttäjän kuvakaappauksissa näkyi vanha versio (v0.1–v0.3). Syy oli raw.githackin välimuisti: haaralinkki tarjosi
    yhä ensimmäistä versiota. Korjattu commit-linkillä ja versionumerolla valikossa.
14. **Peli on bugissa, näkyy vain mustaa** (v0.5.0 käyttäjän koneella, oikea näytönohjain).
15. **Palaute v0.5.1:stä:** männyissä liian vähän havuja, kuusen rungon tekstuuri kamala, koivun lehvästöön oksia,
    aarnimetsästä puuttuu pimeä tunnelma (liian vähän puita) ja sumu tekee koko paikasta sumean.
16. **Referenssit:** Valheimin mäntymetsä, jossa korkeat tummat rungot, korkea latvus, auringon suunnassa lämmin oranssi usva
    ja varjon puolella sinivihreä.
17. **Vähemmän bloomia ja outoa usvaa; koivun lehdet ovat tasaisia levyjä, tee paremmiksi.**
18. **Tuuli:** puut huojuvat pienesti, mutta silloin tällöin (etenkin illalla ja yöllä, kun tuuli voimistuu) kaikki, varsinkin
    korkeat puut, taipuvat yhteen suuntaan. Ilmassa lentää pieniä tuulipartikkeleita eli roskaa tuulen mukana. Aarnimetsään
    taustahumina (käyttäjän toimittama mp3), joka ei saa kuulua liian lujaa.
19. **Yöllä näkyy raitoja**, **pikselimössöä** lähellä kameraa ja **kuun säteet ovat överit** (auringolle sopii laskiessa).
20. **Pölyä ja roskaa liikaa**, ja niitä pitäisi olla vain metsissä. Pieniä partikkeleita saa näkyä useammin, kunnon roskia harvemmin.
21. **Kasvit heiluvat liikaa**, ja näyttää kuin olisi jatkuva myrsky. **Yötaivaalla näkyy raitoja** (valkoisia täpliä).
22. **Kehittäjätyökalut** (aika, kuolemattomuus, säätilat yms.), **paremmat marjapuskien mallit ja tekstuurit** sekä
    **lisää elämää aarnimetsään**: harvakseltaan nuoria kuusia, konkeloita ja kelopuita. Vapauksia saa ottaa.
23. **Auringonsäteitä hieman vähemmän.** **Kuva puuroutuu** (myös pelissä, ei vain kuvakaappauksessa).
24. **Ota terävöitys pois**, ei huulipunaa sialle: korjaa sumeuden varsinainen syy, älä peitä sitä efektillä.
25. **Pelaajahahmo Blenderissä**: muodoiltaan melko oikean näköinen, pieni kantikkuus ei haittaa, ja tekstuureista pikselisempiä.
    Kädet olivat liian kapeat ja tikkumaiset, joten suunnaksi otettiin **raavas viikinkityyppinen ukko**.
    *Huom:* käyttäjän Blender MCP on käyttäjän koneella. Remote Control on päällä (kone "Sampan_kone"), mutta kone ei tarjoa kansioita
    pilvi-istunnoille (syy epävarma: sovelluksen päivitys, komentojen esto tai kansion sijainti). Hahmo tehtiin siksi pilven Blenderillä.
26. **Fotoskannattu hahmo pohjaksi** (käyttäjän toimittama Renderpeople "Nathan", animoitu kävely): tee siitä pikseliskin ja
    "huononna" mallia paikoitellen. Malli oli liian korkealaatuinen, joten siitä haluttiin karkeampi. Referensseinä Valheimin hahmo
    (isot pikselit vaatteissa, sileä iho) ja Poly Pizzan low-poly-hahmo (tasainen, veistetty varjostus).
27. **Animaatio bugissa** (käyttäjän video: T-asento välähti kävelyssä, hahmo vääntyi). **Hahmon olemus ei sovi pelin henkeen**:
    leveämmät hartiat, vähän karpaasimainen etukyyry, hieman pidempi. Perusvaatetus ilman haarniskaa: **paljas iho ja
    alkukantaiset housut**, ettei ukon tarvitse olla alasti.
28. **Kasvot Valheim-tyyliin tuimemmiksi.** Hahmon kustomointi (tukka yms.) tehdään myöhemmin. **Kädet eivät saa olla
    koko ajan levällään**: paikallaan ne roikkuvat kuin tavallisella ihmisellä. **Jalat hieman ohuet.** **Kävely aivan liian
    vikkelä.** **Pieni lepoanimaatio**: hento hengitys ja käsien liike näkyvät koko ajan, pään kääntely vasta noin 20 s
    paikallaan olon jälkeen (tai muu sopiva aika).
29. **Laitteen tunnistus, jotta peliä voi testata mobiilissa.**
30. **Naama on erikoinen ja epäselkeä**, ja olemuksessa on **outoja, luonnottomia kulmia**. **Paremmat tekstuurit**, esim.
    pikselitaiteena hienoja yksityiskohtia housuihin. Sen jälkeen animaatiot: kävely on liian vikkelä, siihen kaivataan
    **raskautta ja painoa**. **Juoksu kokonaan omaksi**: hieman etukenossa juokseva ukko, kädet heiluvat vähän sivuilla.
31. **Parta outo**, sen saisi olla kolmiulotteinen. Kroppaan **nännit ja pienet tekstuurin vaihtelut** (karvoja jossain).
    **Käteen jäänyt patti** (alkuperäisen mallin rannekello). **Kävelystä pysähtyessä ärsyttävä nykiminen.**
    **Juoksu naurettava**: liian nopea, ja se näyttää nopealta kävelyltä. Oikeassa juoksussa jalat käyvät ilmassa ja
    käsillä otetaan vauhtia. Lepoanimaation katselu saa alkaa jo **10 s** paikallaan olon jälkeen.
32. **Olkavarret oudot** etenkin liikkuessa: luonnottoman ohuet ja sitten yhtäkkiä paksut. **Juostessa kädet liikkuvat
    liian leveällä ja hitaasti.** **Tarkemmat tekstuurit** (parempi ja tarkempi pikselitaide); etenkin **parta ja naama
    ovat sekavia**. Tukka ja parta saavat olla pikselisiä, mutta yksityiskohtaisia ("high quality"), koska ne huomaa.
33. **Kädet pilalla, täynnä "kasvaimia".** **Naamassa jotain outoa** (kantikkuus?), ja **korvat puuttuvat**. **Parta
    turhankin tuuhea.** **Etukyyryä hillittävä.** Ukko saisi olla **rotevampi ja lihaksikkaampi**, nyt aika ohut luikku.
34. **Kädet edelleen kyhmyiset.** **Sixpack erottuu liian hyvin**: hennompi ja laadukkaampi. **Selkään tekstuuria**:
    lapaluut ja selkäranka saavat erottua vähän. **Peppu liian sileä**: housuihin tekstuuria ja pientä epätasaisuutta.
35. **Naama hämärän mallinen**: silmät ovat syvällä ja erikoisesti. **Hyppyanimaatio**: ei liian korkea hyppy, vaan
    sopiva perus videopelin hyppy, ja hyvä animaatio.
36. **Korvat oudosti upoksissa.**
37. **Toimintatapa:** Claude tekee itse havainnot ja listan, ja muutokset tehdään listan pohjalta (`docs/HAHMO_ARVIO.md`).
    Käyttäjän havainnot: korvien kohdalta koko pää on koholla; kulmakarvat ovat erikoisen muotoiset; sixpack ja selkä
    näyttävät kynällä piirretyiltä; jalat ovat seistessä liian lähellä toisiaan. Työn aikana lisäksi: hypyssä jalat eivät
    ole tasan (toinen jalka nousee), ja kellon patti on kädessä edelleen.
38. Kierros 2: kellon kohdalla on vielä pieni kohouma, korvien alueet ovat erikoiset, hypyssä toisen jalan pitäisi nousta
    vähän enemmän, ja nännit ovat liian alhaalla. Lisäksi kävely on vieläkin hieman liian vikkelä.
39. Kierros 3: hartiat ovat aika ohuet (leveys sopiva, mutta niissä ei ole massaa), korvat ovat liian suuret, korvan
    taakse ei mene tukkaa ja parrassa näkyy ihoa. Tämän jälkeen korjataan Clauden omat havainnot.
40. Kierros 4: kainalon ja hartian kohta on edelleen outo ja häiritsevän ohut, ja hartioita saa kaventaa vähän (nyt
    liiankin leveät). Työn aikana lisäksi: parta on yhtäkkiä oudosti leuan alla, ja hypätessä pelaaja tärisee tai heiluu
    ilmassa.
41. Kierros 5: hartiat ovat edelleen vähän turhan leveät, ja kainalon kohta on liian ohut.
42. **Maailma:**
    - kaatuneet puut, joissa on juurimätäs kiinni, pois (käyttäjä ei pidä niistä)
    - kiville ja sammaloituneille puunrungoille paremmat tekstuurit
    - rungot eivät saa syntyä päällekkäin eivätkä valtaville jyrkänteille
    - kasvit saavat välillä "hepulin" ja tärisevät ja heiluvat vimmatusti; korjattava
    - saniaisille paremmat tekstuurit ja mallit, koska nykyinen suora on aika urpo
43. **Naava** on puissa oudon näköistä: sitä on liikaa, ja se on rumaa kantikasta "levyä". **Saniaiset erottuvammiksi.**
    Metsään satunnaisesti **enemmän puskia**, koska maaperä on liian "nurmikkomainen". **Hartioita vielä pikkuisen
    kapeammiksi.** **Kiven tekstuurit tarkemmiksi.**
44. **Saniaisia vähemmän**, koska nyt kasvaa oikeastaan vain niitä. **Sienestä puuttuu jalka** (pelkkä lakki).
45. **Suobiomi** (nimeltään vain "Suo"), kaksi muunnelmaa: vetisempi suo ja kuivempi. Käyttäjän referenssikuvat:
    nevasuo, aamu-usva, rämemännyt, punaruskea varvikko, saratuppaat, lammikot ja pökkelöt. Osassa soista on enemmän
    lammikoita, osa on käytännössä turvetta ja mätästä. Puusto on yleensä reunoilla ja keskellä on aavempaa ja vettä,
    mutta keskelläkin voi olla puustovyöhykkeitä (entisiä saaria). Mallit Blenderillä, laadukasta pikselitaidetta.
46. **Kuuset metsässä bugissa** (ei runkoa). **Kivet syntyvät puunrunkojen sisään.** **Aarnimetsään oletuksena
    vähän enemmän usvaa** (salaperäinen tunnelma). **Suo:** puita ei saa olla vedessä, koska lammikot ovat aina
    puuttomia. Suo ei vakuuta: maa näkyy matalan ruohikon alta, eikä siinä ole petollista suofiilistä eikä
    vaikeakulkuisuutta.
    Sopimus: Claude käy läpi nevakuvat, hakee tietoa suosta ja tekee listan siitä, mitä suo kaipaa (`docs/SUO_ARVIO.md`).
47. Suolla kulmat ovat liian kantikkaita, ja ukko "bugaa" välillä niin, että se menee ylös ja alas koko ajan.
48. Suolla ei ole oikeastaan puita ollenkaan; satunnaisia ryhmiä pieniä kitukasvuisia puita. Osmankäämejä tms.
49. Valkoisia tupasvilloja ei tarvitse olla joka puolella, vaan nekin ovat aika vyöhykekohtaisia.
50. **Maaston generoituminen edelleen kuutioista**, saisiko pehmeämmäksi.
51. **Vesiefekti** (järvi, joki, suo, mikä tahansa vesi): kun pelaaja kävelee vedessä, vesi loiskahtaa vähän; hypyssä
    tarvittaessa pieni roiskahdus; kohdasta lähtee pieniä aaltoja.
52. **Realistiset, kunnon vesifysiikat**, ei epärealistisia aaltorenkaita. Suon maastoa vielä tiheämmäksi (liian
    kantikasta).
53. **Maailmangenerointi uusiksi Valheim- tai Minecraft-tyyliin:** (1) maailmat generoidaan siemenellä, (2) maailmat
    ovat valtavan kokoisia, (3) biomit ovat isompia, jotta niitä voi tutkia; koot vaihtelevat, mutta pääosin ne ovat
    sopivan suurehkoja, (4) biomien sisällä voi olla pieniä paloja muita biomeja, esim. mänty- tai aarniometsän
    keskellä pieni suo tai järvi.
54. Tulikärpäset pois, niitä ei esiinny Suomessa.
55. Suobiomeissa silloin tällöin keskellä suhteellisen puhdasvetisiä suolampia (referenssikuvat: vihreä sararanta ja
    lumpeet), vaihtelua suohon.
56. Vesiaallot tällä hetkellä vähän turhankin voimakkaat.
57. Paranna ja lisää roiskepartikkeleita. Kartta tuntuu liian suurelta: biomin päästä päähän kävely kestää liian kauan.
    Biomien on hyvä olla suuria (ja niiden koko vaihtelee), mutta nyt hieman liikaa. Claude punnitsee pelaajan
    kävely- ja juoksunopeuden perusteella, minkä kokoiset biomit sopivat open world -seikkailuun: ei kymmenen
    minuutin kävelyä seuraavaan biomiin, mutta ei niin pieniä, että suuren ja loputtoman maailman tunnelma katoaa.
58. Lisää järviä, jokia ja pikkulampia (ne ovat Suomessa tosi yleisiä). Järven rannoille osmankäämiä tms. ruokoja.
59. Vaahto: kun pelaaja kahlaa tai hyppää veteen, syntyy vähän vaahtoa kuten oikeasti, ja vaahto on pikselitaidetta.
    Sitä voi tulla myös järven aalloissa vähän.
60. (Mobiilikuvat) Miksi järvien ja lampien vesi on erilaista kuin suolla: huonon näköistä, ilman aaltofysiikkaa;
    aallot myös lampiin. Lammet generoituvat matalammalle, jolloin syntyy ruma pudotus. Vesistöjen generoinnin pitää
    olla realistinen ja looginen kuten oikeassa elämässä (ei kahta lampea vierekkäin eri korkeudella). Yksittäinen
    osmankäämi keskellä rantaa näyttää oudolta: vesikasvit ryppäinä/vyöhykkeinä rantavedessä, enemmän matalissa kohdissa.
61. (Mobiilikuva suolta) Onko tämä vain suon tyyppi vai virhe, kun vettä on aika vähän? Maasto on edelleen "terävää".
62. Suolla ei ole paljon vettä: onko tarkoitus vai vain tyyppi? Suolla kasvavat männyt ovat usein jättikokoisia; niiden
    pitää olla pieniä ja kitukasvuisia. Osmankäämit näyttävät erikoisilta "tolpilta": paremmat mallit. Vesi on liian
    sinistä ja puhdasta: Valheim-tyylinen vesi, joka heijastaa ja on realistinen mutta jossa on pikselitekstuureja;
    järvessä väri taivaan mukaan (kirkkaana päivänä syvän sininen, rannalla kahlatessa vihreään taittuva).
    Kasvit lyttääntyvät, kun niiden päältä kävelee, ja pusikot reagoivat vähän, kun niiden läpi menee.
63. Miksi suon vesi on kirkkaan sinistä, eikö sen pitänyt olla vihertävää "sontaa"?
64. (Valheimin vesikuvat) Levä ja vaahto ovat liian isopikselisiä: tarkempaa pixel artia. Vesi on mahdottoman
    raskasta, kun se on niin pienipikselistä. Mallia Valheimin vedestä: hyvä blendi realistista vettä, mutta
    esim. myrskyllä ja aalloissa sopivasti pikseligrafiikkaa.
65. (Kuva suolta) Suolla on kitukasvuisia mäntyjä ja pikkukoivuja aika vähän. Miksi suon rakenne on niin terävä
    ja super raitainen, eikö sitä voisi hieman pehmentää? (Tarkennus: puiden määrä taisi olla vain suotyyppi,
    nevalla oli puita.)
66. (Kuva kitumännystä) Männyt näyttävät hölmöiltä, kun neulaset ovat pieninä tuppoina oksien päissä.
67. Tuulessa järvien ym. aallot ovat aivan liian nopeita. Kun kasvin päälle astuu, taittuminen ei toimi oikein:
    kasvi ei kaadu tai taitu vaan väistelee pelaajaa ja venyy aivan erikoisiin muotoihin.
68. (Kuva) Taas pikkukuusi bugissa: litteät tummat levyt ilman runkoa.
69. Pieni twiikki, ei överiksi: nevalla selkeällä säällä päivällä vähän "paahtava" fiilis, koska siellä ei ole puita;
    kuten oikeasti turvesuolla on kesällä valtavan kuuma. Tietynlaista "aavikkomaista" kuumuuden tuntua.
    Tarkennus: ei ehkä väreilyä, tai jos tekee, niin aivan pieni, ettei tule Sahara-tunnelma.
70. (Kaksi videota) Kasvin taittuminen on vieläkin ihan outoa, eikä ihan kaiken (esim. saniaisten) tarvitse edes
    taittua jalkojen alla. Lisäksi vesi tärisee oudosti.
71. (Kuva, kesken työn) Taas puuttuu runko pikkuisesta kuusityypistä.
72. Vesi välkkyy nyt vain kaksi kertaa kauheammin.
73. Tee nopeasti hieno, retrotyylinen mutta tarkka pixel art -päävalikko: Pelaa, Asetukset ja Lopeta. Alkuun kaksi
    kuvaa (korven nuotio, Sammon ryöstö), jotka vaihtuvat minuutin parin välein häivytyksellä. GTA:n
    latausruutujen tapaan kuvat "elävät": aivan hidas ja kevyt zoomi.
74. Painikkeet oikealle puolelle. (Tarkennus ohjeella 75.)
75. Menu nimenomaan vasempaan reunaan.
76. Ei noin low quality 90-luvun pixel artia, vaan Valheim-tyylistä laadukasta ja hieman tarkempaa pixel artia.
77. Valikon kuvat ovat jostain syystä aika huonolaatuisia: miksi, ja voiko niitä parantaa? Kuvien vaihteluvälin
    pitää olla lyhyempi. Katso, miten monen sekunnin välein kuvat vaihtuvat GTA:ssa, koska se on mukava malli.
78. Ei, se menee pilalle tolla terävyysefektillä.
79. Ok, mietin noita kuvia myöhemmin paremmiksi. Missä on se GTA-tyyppinen hidas zoomi? Se olisi mukava. Haluan
    hienomman ja ammattimaisemman valikon, ja siihen tulee uudet kohdat Tekijät ja Kuvastudio (niillä ei tarvitse
    vielä olla toimintoa). Kysele uutta ilmettä toteuttaessa mielipiteitä. Tyyliksi Valheim-inspiroitunut tarkka
    pixel art / low poly -suunta.
80. Vastaukset valikon ilmeestä: pohjana vapaa teksti ja riimukoristeet (ei paneelia), logo kiveen hakattu, valinnan
    korostuksena hehku ja riimut sivuilla, tunnelmaan matala sumu sekä kuvan nimi ja vinkki. Tavoitteena rauhallinen,
    mutta mytologialle tyypillinen "eeppinen" tunnelma.
81. Mielipiteet v0.30.9:stä: pikselisumu ei ehkä ole hyvä; logo isommaksi; kaikki tekstit paitsi logo eivät olekaan
    itse tehtyä pixel artia, vaan jollain sopivalla fontilla. Valikkoon seuraavaksi Tekijät-sivu ja Kuvastudio.
82. Tuo usvaefekti ei ole hieno.
83. (Liitteenä naps1.mp3 ja selaa.mp3.) Kun menussa painaa nappulaa, kuuluu naps1, ja kun hiirellä hoveraa jonkun
    nappulan yli, kuuluu aina selaa. Niissä on pientä kohinaa taustalla, mutta ei kovaa; sen voi yrittää leikata.
84. Eiku se napsahdus on se selaus.
85. (Liitteenä menubeta.mp3.) Kuka tässä nyt huijaa, kun nuo eivät kuulosta ollenkaan niiltä ääniltä, jotka annoin, vai
    ovatko ne niin kovalla? Laita ne kuntoon. Nyt on tällainen (luultavasti ei lopullinen) placeholder-menumusiikki.
    Musiikki hiljemmalle tai klikkaukset kovemmalle: kriteerit ovat, että klikkaukset ja hover-ääni erottuvat
    joukosta ja ettei mikään (musiikki tai napsahdukset) tule liian lujaa.
86. (Liitteenä freesound_community-ui-click-43196.mp3.) Voisiko tuo olla se klikkausääni ennemmin? Ja klikkausäänet
    tulevat minusta aika lujaa, vähän pienemmälle.
87. (Kuva: muinainen suomalainen piirros maailmanluojalinnusta.) Menussa noiden ihme riimujen tilalle voisi laittaa
    vaikka tällaisen kuvan.
88. Hover-ääni on vielä vähän liian lujalla. Se saa olla aika vieno, koska se kuuluu paljon, jos hiirtä liikuttelee
    voimakkaasti.
89. (Liitteenä lesiakower-minimalist-button-hover-sound-effect-399749.mp3.) Tossa myös ääni, joka voisi kuulua
    vaikka kun asetuksista muuttaa asetuksia.
90. (Kuvakaappaus.) Viivan kohdalla joutsenet saisivat olla vähän ylempänä, keskellä viivaa. Joutsenia ei tarvita
    painiketekstien päihin, vaan ainoastaan hehku ja lyhyet viivat päissä riittävät. Hehku tarvitsee häivytyksen.
    Pitkän viivan ja tekstin "Muinaisten jumalten saari" (joka ei ole täysin keskellä) voisi siirtää vähän ylemmäs,
    lähemmäs logoa.
91. Kuvien selitykset saisivat olla pienemmällä tekstillä, etteivät ne pompppaa silmille; hyvä paikka olisi oikea
    yläkulma. Pelivinkkejä ei tarvita, vaan yksi nippelitieto kuvasta. Esimerkiksi Sammon ryöstössä, että se
    perustuu Akseli Gallen-Kallelan 1905 maalaamaan tauluun (loput saa keksiä). Toisessa kuvassa vaikka "korpinen
    leiripaikka" ja jotain hauskaa kuvasta tai jokin lausahdus.
92. Onko painikkeiden hehku ehkä hieman liian AI-tyypillinen? Saisiko siihen jonkin kivan pienen twiikin?
93. (Liitteenä äänitehoste.) Laitetaan Kuvastudion tilalle "Saavutukset", mutta niitä ei vielä ole. Tehdään
    testiksi huumorilla saavutus: kun maailmaan syntyy, saa Tervetuloa-saavutuksen, joka tulee näytön yläreunaan
    (turhan kompassihärdellin saa muutenkin poistaa). Siitä lähtee tämä ääni.
94. (Kuvakaappaus järvestä.) Veden heijastus on edelleen tietyssä kulmassa erikoinen.
95. Kun kasvin tallaa, se singahtaa niin äkkiä takaisin, että se näyttää vähän typerältä.
96. Hyppyanimaatio on aika eloton: ukon pitäisi nostaa käsiä ja ponnahtaa oikealla voimalla, eikä suorilta jaloilta
    kevyesti muka hypätä. Lisäksi ukko ei jostain syystä pääse loikkaamaan kivien päälle tai niiden yli. Aivan
    pienten puuntaimien läpi pitää myös päästä kävelemään.
97. (Kuva: metsänhaltija vanhassa kuusikossa.) Uusi kuva valikkoon.
98. Veden heijastuksissa on tietyissä kuvakulmissa edelleen ongelmia. Hypätessä ponnahdus on asiallinen, mutta se
    kerää vauhdin aivan liian äkkiä: liike lähtee heti kuin tykin suusta. Kasvit pamahtavat edelleen tosi
    erikoisesti, kun niiden yli menee. Juostessa hyppyanimaation pitäisi olla erilainen, koska eihän kukaan
    juostessa pysähdy hyppäämään tasajalkaa: sen pitää olla keskenjuoksun pomppu. Valkoinen vaahto jää liian
    pitkäksi aikaa kellumaan veden pinnalle. Kun pelaaja hyppää veteen, kahlaa tai ui, vaahto voisi olla hieman
    voimakkaampaa.
99. Pikkupuidenkin pitää taittua pelaajan alla.
100. Ei noin suuret taimet, vaan ne suon aivan pikkuiset kitukasvuiset!
101. Paikaltaan pomppu on vieläkin liian nopea ja räjähtävä. Juostessa pomppu taas on sellainen, ettei hahmon jalat
     ja kädet liiku yhtään: se on liian kankea.
102. Hitaampi tasajalkapomppu on nyt ihan ok, mutta juoksuhypyssä on puutteita, kun se ei liiku paljon yhtään.
     Mieti itse, miten ihminen kovaa juostessaan oikeasti harppaa.
103. Muuten toimiva, mutta silloin kun askeleet eivät satu kohdilleen, juoksuhyppy heilahtaa oudosti tosi nopeasti.
     Hitaassa loikassa kädet menevät liian leveälle ja ehkä hieman liian korkealle. Samalla kyykky- eli
     hiipimistila, jota vaihdetaan Ctrl-näppäimellä. Uudet animaatiot: uiminen (kroolaus) ja putoaminen.
     Pienistä pudotuksista ei käy mitään. Vähän korkeammalta ukko heiluttelee käsiä ja jalkoja, kun pyrkii
     laskeutumaan suoraan. Todella korkeista pudotuksista (esim. vuorelta) se sekoilee jaloillaan ja huitoo
     käsillään, alkaa lopulta pudota eri asennoissa (kyljellään, pää alaspäin yms.) ja tömähtää maahan.
104. (Liitteenä Soft_plastic_click_4.mp3.) Taas uusi klikkausääni menuun. Tämä on nyt se oikea, tämä sopii.
105. Ainakin heti huomaan, että se bugi on edelleen läsnä: juostessa ja pomppiessa ukko heiluttaa käsiä ja
     jalkoja julmetusti, jos juoksuaskel ei sovi kohdalleen.
106. (Liitteenä kuva kumaraisesta hiiviskelystä: vartalo eteen, kädet koukussa rinnan edessä.) Kyykyssä hiipiminen
     on huono, sen pitäisi olla tällaista. Kun pelaaja kuolee tai esimerkiksi putoaa, voisiko siihen tulla
     ragdoll-fysiikat? Se olisi putoamiseenkin aika loistava: kun ukko on aikansa heilutellut käsiään ja
     jalkojaan, se muuttuisi ragdolliksi.
107. Juostessa ja pomppiessa ukon jalat vääntyvät aivan miten sattuu, ja kyykyssä hiipiminen ei ole kyllä
     vakuuttava. Mieti nyt itse taas ja hae vaikka netistä tietoa, jos et tiedä, kuinka ihminen hiippailee tai
     vaanii. Ragdoll ei oikein toimi, koska se menee aivan erikoisiin suuntiin ja kaikki raajat menevät vain
     toistensa läpi.
108. (Liitteenä kuva: harmaahiuksinen kanteleensoittaja järven rannalla auringonlaskussa.) Korvaa se menun
     maahiskuva tällä.
109. (Liitteenä kuva: Ukko ylijumala salamoiden keskellä.) Siinä on sitten menuun Ukko ylijumalastakin.
110. Pitäisikö tehdä vielä oikein sellainen graafinen, että kun pelaaja tippuu, ukolta voi vääntyä raajat aivan
     myttyyn, ja kauhea veriläiskä.
111. Ja jotain suolia lentäisi siihen maahan, ja se veri räjähtäisi. Tee niin graafinen kuin pystyt, tämä on ihan
     vain huumoria, aka läppäjuttu.
112. Pääkin voi silloin tällöin irrota.
113. Se sätkii vieläkin ilmassa, ja joskus pudotessa pää tai jokin muu on bugissa ja venyy valtavasti.
     Hiiviskely menee nyt, mutta paikallaan kyykyn pitäisi olla sellainen asento, jossa toinen polvi on maassa.
     (Liitteenä kuvat: nainen polvi maassa ja käsi etupolven päällä, sekä mies syvässä kyykyssä.) Lisäksi
     juoksuhypyssä jalkapohjat vääntyvät oudosti.
114. (Liitteenä kuva: Väinämöinen kallion laella katsomassa taivaalle loistavaa ristiä järven yllä.) Menuun.
     Vielä yksi juttu: päävalikon kuvat saisivat mennä aina satunnaisessa järjestyksessä, niin ettei koskaan
     tiedä, mikä on tällä kertaa ensimmäisenä.
115. Koska olet tehnyt nuo, mennään sen verran asioiden edelle, että tehdään jo valmiiksi pari eläintäkin.
     Ne esiintyvät metsäbiomeissa (koska joskus myöhemmin poistetaan tuo niitty, spoileri alert), ja ne ovat
     hirvi ja peura. Niiden 3D-mallien pitäisi olla suhteellisen laadukkaat, ja tekstuurien siistit ja
     pikselitaidehenkiset, eli koeta Blenderillä työstää ne siistiksi. Kun pelaaja menee tarpeeksi lähelle ja
     katsoo eläintä, sen päälle tulee kyltti, jossa lukee eläimen nimi. Jos eläin havaitsee pelaajan, nimen alle
     tulee silmän symboli, joka kertoo, että sinut on nähty. Hiipimällä pääsee lähemmäksi ilman, että eläimet
     säikähtävät.
116. Koivut kaipaisivat vähän laadukkaampia malleja ja tekstuureja, samoin kannot. (Kannot ja kaatuneet puut
     muuten tarvitsevat hitboxin, ja niiden yli pitää päästä hyppimään.) Rannoilla voisi olla pieniä kivikoita,
     etenkin matalilla rannoilla: rantakivikko.
117. Ja toinen juttu: nyt tuo typerä kirves pois ukon kädestä, koska työkalut tehdään pian aivan uusiksi, samoin
     tuo käyttöliittymä. Seuraavassa promptauksessa näiden jälkeen tuleekin uusi inventaario ja healthbarit.
118. No joo, ensiksi katsopa tuota, että jos ukko katsoo johonkin suuntaan mutta lyöt johonkin toiseen suuntaan,
     ukko vain teleporttaa siihen suuntaan. Sen pitäisi olla siisti niin, että se oikeasti kääntyy lyömään.
     Kun olet toteuttanut sen, sitten GUI, ja kysele minulta, millaisia tehdään. Sanon jo nyt, että hotbarin ja
     health barien pitää olla autenttisia pixelart- tai lowpoly-juttuja, mutta kuitenkin sopivasti
     yksityiskohtaisia ja hienoja.
119. Vastaukset GUI-kysymyksiin: palkit tyyliin A (puukehys ja nestetäyttö), mutta vähemmän viikinkimäisiksi ja
     enemmän muinaissuomalaisiksi. Hotbar yksinkertainen, ettei se vie näkyvyyttä: läpikuultava ja ohut puu- tai
     naruviimeistely reunoissa, alas keskelle. Mittareiksi pelkät elinvoima ja kestävyys (ruoka ym. myöhemmin).
     Ensimmäisen version jälkeen: suunta on oikea ja näyttää siistiltä, mutta pikselitaide on liian
     matalaresoluutioista. Kaivataan Valheim-tyyppistä "realistista" pikselitaidetta, laadukkaampaa ja silmiä
     hivelevämpää. Uusi inventaario tulee seuraavaksi.
120. Elinvoima- ja kestävyyspalkki ovat siistejä ja saavat jäädä tuollaisiksi, mutta niiden pitäisi olla
     samankokoiset ja vielä hieman laadukkaammat. Hotbariin vähemmän yksityiskohtia, koska pelkään, etteivät
     työkalut ja esineet muuten erotu kunnolla. Onko siinä liikaa "kaaosta"?
121. Okei, ehkä palkeissa voisi silti olla vähän enemmän pikseleitä sittenkin.
122. Pitäisikö palkkeja hieman pienentää? Sitten tehdään myös inventaario, joka aukeaa Tabista. Vähän
     Minecraftin tyyliin: kun sen avaa, vasemmalla on reppu ja oikealla pieni valmistusvalikko. Se ei korvaa
     työpöytää, vaan inventaariossa voi valmistaa vain yksinkertaisimpia esineitä, esimerkiksi kivikirveen,
     nuijan, puunuolia ja vasaran. Esineitä lisätään myöhemmin lisää. Nyt suunnitellaan vain inventaario eli
     reppu, ja kysele taas minulta.
123. Vastaukset: palkit noin 20 % pienemmiksi. Reppu 4×8 ruutua, hotbar alarivinä. Valmistus reseptilistana.
     Ulkoasu tuohta ja nahkaa. Siirtely on molempien yhdistelmä: kun esinettä napsauttaa ja sitten toista
     ruutua, sen voi siirtää ja paikat vaihtuvat, ja kun hiiren vasenta pitää pohjassa, esineitä voi raahata
     Minecraftin tyyliin. Shift+klikkaus on pikasiirto. Kun esineen ottaa tai pudottaa ruutuun, siinä on
     mukava pieni ja pehmeä ponnahdusanimaatio, ja esine välkkyy hennosti, kun se on valittuna tai sitä
     viedään, jotta pelaaja näkee sen olevan valittuna. Valmistetut esineet ovat toistaiseksi vain esineitä.
     Raaka-aineina vain nykyiset puu ja kivi. Peli jatkuu inventaarion ollessa auki, ja ukko pysähtyy.
124. Minusta inventaario on liian pieni näytön kokoon nähden, ja siinä voisi olla enemmän asiaa. Samaan
     ikkunaan voisi ylös tulevaisuutta ajatellen laittaa taitosivun, josta näkee pelihahmon taitojen tason, ja
     vaikka löydetyt materiaalit ja avatut reseptit. Ulkoasun suunta on aika hyvä, mutta siinä on vielä
     AI slop -henkeä, josta huomaa, että se on tehty tekoälyllä nopeasti. Vastaukset kysymyksiin: hahmo +
     reppu + valmistus (noin 85 % ruudun korkeudesta, välilehdet ylhäällä), välilehdet Taidot, Löydöt sekä
     Seidat ja siunaukset, Taidot toistaiseksi pelkkä sivupohja, tyyli hillitty ja käsityömäinen.
125. Pelaajahahmoa voi pyöritellä hiirellä, jotta näkee varustetut haarniskat yms. Lisäksi hauskoja
     idle-animaatioita: kun pelaajalle ei tee mitään, se tuijottelee, liikuttelee silmiä ja vienosti päätä,
     ja välillä kummastuneena vähän tiirailee ympärilleen ja rapsuttaa vaikka kättään.
126. Onko käyttöliittymä nyt taas liian pikselitaidetta? Tulee vähän liikaa Minecraft-fiilis. Fonttikin
     saisi olla kunnon fontti eikä Minecraftin pikselikirjaimia. Menussa oli ihan hyvä fontti.
127. Armorijuttu on nyt jotenkin liikaa Minecraft-kopio, eikä nahka + puu oikein säväytä. Joku pelkkä
     tummahtava puu voisi olla. Tuo ei jotenkin sovi muinaissuomalaiseen Kalevala-tyyliin.
128. Inventaarion pitää olla samalla tavalla vähän pikselitaidemainen kuin elinvoimapalkit, ja nyt ilme
     on ihan kauhean mobiilipelimäinen. Referensseinä Gladiatorin ja Valheimin inventaariot, kielteisenä
     esimerkkinä mobiilipeli, sekä Gallen-Kallelan Kullervo, Ekmanin Väinämöinen, kalevalakoru
     (tursaansydän), Ukonvasara ja kalliomaalaukset. Valinnat: Gladiator-tyyli (koko ruutu, ei
     ikkunakehystä, välilehdet tekstirivinä pronssiviivalla, hahmo vapaana keskellä, valmistus
     vasemmalla, reppu oikealla, pikavalikko alhaalla) ja tumma + pronssi (lähes musta savuinen pohja,
     ohut pronssireuna, pienet korumaiset pronssikulmat). Fontit pysyvät oikeina fontteina.
129. Hahmon ympärillä voisi kyllä olla joku pieni kehys.
130. Palkit ja inventaarion käyttöliittymä ovat nyt aika hyvät, mutta vielä hieman liian simppelit, kun
     on pelkkää savulasia. Niihin vielä ihan pikkuisen kalevalaista pikselitaidetta, ei liikaa ettei mene
     pilalle, vaan hyvän maun rajoissa. Lisäksi nurkan ruksi, josta poistutaan, on mahdottoman pieni.
131. Elinvoima- ja kestävyyspalkki tuntuvat vieläkin turhan suurilta, eikä niiden ihme hehkumisefekti
     miellytä. Palkin takana oleva pieni teksti pois, sinne tulee myöhemmin efektejä tms. Inventaario on
     savulasina ja pienellä pikselitaiteella ihan mukava, mutta kaipaa vähän enemmän tekstuuria, jotta
     tulisi kotoisa olo. Kun inventaario tai tulevaisuudessa mikä tahansa käyttöliittymä (arkku,
     työpöytä yms.) on auki, taustan äänet sumenevat vähän. Esineitä raahatessa välkkymis- ja
     pomppuefekti on turhan erottuva ja räikeä: niiden pitää olla aika pieniä, juuri sen verran, että
     ymmärtää liikuttavansa esinettä.
132. Kun repussa viedään hiiri asioiden päälle ja painetaan asioita, samat äänet kuin menussa.
133. (Ääni liitteenä.) Kun inventaario avautuu, kuuluu äänen ensimmäinen, hiljaisempi rapina, ja kun se
     suljetaan, jälkimmäinen, kovempi vetoketjuääni. Ei liian kovalle.
134. Miksei elinvoiman määrä yhtäkkiä enää lue palkissa? Tekstillä tarkoitin niitä ilmoituksia, jotka
     tulivat palkkien taakse.
135. Ohjeet tehdään uusiksi: alhaalta pois kaikki, missä lukee yhdellä kertaa koko pelin kontrollit.
     Sen sijaan oikeassa alanurkassa lukee pienellä vain tarpeelliset ja tilanteen mukaan, esim. "Lyö
     (hiiren vasen), hiivi (Ctrl/C)". Näppäin korostetaan tummalla laatikolla, jotta sen näkee heti
     eikä tarvitse miettiä.
136. Tiedotteita ei tarvita.
137. Mitä ovat maailmassa leijailevat valkoiset hiukkaset? Ne pois. Ainoa paikka, jossa niitä saa olla, on
     aarnimetsä ja suo, mutta sielläkin hillitysti. Lisäksi valikon klikkaus- ja hover-ääniä saa vähän
     hiljentää valikossa ja inventaariossa, koska ne hyökkäävät päälle.
138. Lakan malli ja tekstuuri kaipaavat päivitystä; tällä hetkellä kasvin varsikin on oranssi.
     Muurahaiskeot ovat liian isoja, ja niiden mallin voisi tehdä Blenderissä hienommaksi, samoin
     tekstuurit. Mättäät spawnaavat usein rinteeseen ja näyttävät erikoisilta. Ukolle sekä inventaarion
     3D-malliin että peliin toinen idle-animaatio: naputtaa jalkaa, kädet puuskassa ja pälyilee taivaalle,
     ikään kuin tympääntymisen merkiksi.
139. Maasta löytyy satunnaisesti poimittavia risuja ja oksia, ja osa pienemmistä kivenmurikoista (esim.
     rantakivikossa) on myös poimittavia. Pikkukiviä on satunnaisesti metsässäkin ja kaikkialla
     maailmassa. Niitä poimimalla pääsee alkuun: kun pelaaja syntyy, risuista ja kivistä saa tehtyä
     ensimmäisen kirveen ja vasaran.
140. (Video liitteenä.) Alkuvideo tulee aina ensimmäisen kerran, kun ladataan itsensä maailmaan. Sitä
     nopeutetaan vähän, se on turhan hidas. Sen voi ohittaa hiiren vasemmalla tai Escillä. Lopussa on
     pehmeä häivytys, ja hetki pimeyttä ennen kuin pelaaja herää.
141. (Kuva liitteenä.) Kuva on latausnäyttö, joka tulee alkutekstien jälkeen uutta maailmaa luodessa;
     vanhaan maailmaan mentäessä tulee vain se. Ylhäällä on Saraja-pelin logo, nurkassa pyörii
     latausikoni ja alhaalla keskellä on latausnäytön vinkkejä.
142. Saraja-logo saa olla latauskuvassa paljon suurempi, nyt se on pieni kuin kärpäsen paska. Risusta saa
     muuten vain puuta; erillistä risu-esinettä ei tarvita.
143. Vähän alemmaksi logoa (latausnäytössä).
144. (Kuva liitteenä.) Latausikoni on aika kauhea. Se voisi olla ennemmin jokin pyörivä symboli, esim. liitetyn
     kuvan kaltainen. Inventaarion sulkemisruksi pelkäksi ruksiksi ilman ihmeen reunoja. Staminapalkin
     peuran tilalle jotain järkevämpää, mikä sopii oikeasti staminaan, esim. salaman tyyppinen. Suuret
     kaislat ovat typeriä, kun ne taipuvat pelaajan alla: niiden ei tarvitse taipua ollenkaan, pelkkä
     heilumisanimaatio riittää, kun niiden läpi kävellään. Koivuista muutama eri variantti, nyt jokainen
     näyttää identtiseltä riippuvalta rauduskoivulta. Tylsyysanimaatio on tosi huono: jalka vain liikkuu,
     vaikka mikään muu ei, kädet puuskassa menevät toistensa läpi ja ukko katsoo niin nopeasti ylös, että
     sitä saa twiikata paremmaksi. Risut voivat olla myös puunvärisiä, osa saa olla kuihtuneita harmaita.
     Kivenlohkareiden tekstuureja voisi vielä parannella, ne ovat jotenkin niin omituisia. Joissakin
     puissa voi satunnaisesti olla rungossa lähellä juurta vihreää sammalta, ei kaikissa.
145. Katajapensaasta ei pääse kävelemään läpi, korjaa se.
146. Jalan naputus tylsyysanimaatiossa on edelleen liian agressiivinen: liikkeen saa olla pieni, eikä jalanpään tarvitse nousta niin korkealle.
147. Uusi biomi koivulehto: pieni, järvien lähellä; ohutta ja nuorta koivua, siellä täällä vanhoja; paljon valoa maahan, joten
     vaikeakulkuinen, maa saniaisia ja putkia (villivadelma); rannassa pajupuskia ja tervaleppää; päivällä kirkas, värikäs ja lämmin
     seesteinen vihreä kesätunnelma.
148. Koivulehdon metsikön pitäisi olla tiheämpää (vertailukuvat: ohuita koivuja tiheässä).
149. Pelaaja ui aivan liian nopeasti, ja uinti-animaatio on karmea ja liian nopea.
150. Uinti on nyt aivan liian hidas, ja koko kroolausanimaatio on luonnoton ja erikoinen: kädet taipuvat miten sattuu.
151. Vesi väreilee edelleen niin, etteivät aallot jotenkin pelaa. Latausnäytön pyörivästä ristineliöstä pikselitaidetta,
     jotta se sopii tyyliin. Uinti ei edelleenkään näytä oikealta rintauinnilta: katso netistä, miten rintauinti toimii, ja tee
     siitä oikean näköinen. Kun pelaaja hyppää nopeasti veteen järven reunalta, hahmo ei saa alkaa uida samalla sekunnilla,
     vaan sen pitää jäädä pikkuisen tuokion veteen pudottuaan ja vasta sitten alkaa uida.
152. Peuralle animaatiopaketti ja malli (Sketchfab-peura): sille pitää tehdä sarvet, ja kuten ihmisellekin, mallia pitää
     "huonontaa" low poly -muotoon ja tehdä sille hyvä pikselitaide.
153. Hirvi (low poly -hirvi): tätäkin mallia pitää vähän tahallaan huonontaa ja tehdä pikselitaide, lisäksi ottaa pois
     ne ihan erikoiset vihaiset silmät.
154. Kasvit jäävät koko ajan heilumaan, kun pelaaja on niiden päällä. Rintauinti ei edelleenkään ole oikeanlainen: hahmo
     ikään kuin liukuu eteenpäin. Aallot väreilevät edelleen, aaltofysiikassa täytyy olla jokin perustavanlaatuinen ongelma.
     Isojen vadelma- ja pajupuskien ei tarvitse taittua eikä heilua, kun niiden läpi tallotaan. Puiden vihreä sammal on
     huonolaatuista, eikä sitä tarvita noin paljon: vain satunnaisesti puun juurelle ryppäinä. Latausnäytön neliösymboli on
     vieläkin liian tarkkaa pikselitaidetta. Kun pelaaja kuolee tai hukkuu, elinvoiman luku ei saa valua silmissä alas, vaan
     esimerkiksi hukkuessa ja vihollisten lyödessä lähtee aina tietty määrä kerralla, esim. 5 pistettä. Hirvien
     kävelyanimaatio on huono ja liian nopea; hirvi on suuri ja massiivinen, sen poisjuoksu on raskasta jolkotusta ja jalat
     nousevat korkealle. Hirvet ovat liian pieniä. Peuratkin ovat turhan vikkeliä; peurat juoksevat ja välillä loikkivat pois,
     ja säikähtäessään ne nostavat ensin pään pystyyn ja jähmettyvät hetkeksi.
155. Esineiden valmistus kestää hetken, pari sekuntia, ettei niitä voi spämmiä valtavia määriä.
156. Koivulehtoja on maailmassa liian vähän ja ne ovat liian pieniä. Saniaisia ja horsmia ei ole tarpeeksi, vadelmat eivät
     erotu pensaasta tarpeeksi eikä niitä ole tarpeeksi.
157. Tervaleppä kaipaa paremmat tekstuurit. Jos peurassa tuli mukana syömisanimaatio, hyödynnä sitä: ne syövät usein maata,
     puskia tai puunjuuria.
158. Tuulessa pensaille käy niin, että oksat jäävät pystyyn mutta lehdet taipuvat, ei hyvä.
159. Kun esineitä vetää repussa, pientä välkettä ja ponnahdusta ei oikeastaan näe; efektit saavat olla voimakkaammat.
160. Miksei ukko enää rapsuta kättä? Jostain syystä tulee vain se tylsistynyt animaatio; kumpaakin tarvitaan.
161. Jänis (Sketchfab Rabbit Rigged, juoksuanimaatio valmiina) esim. lehtobiomiin: mallin huononnus ja pikselitaide.
162. Kun koitit korjata aaltoja, nyt aaltoja ei ole enää ollenkaan. Vadelmia on vähän överisti: saa olla vähemmän, ja tee niistä enemmän vadelman näköisiä, ettei ole vain punaisia pyöreitä palloja.
163. Valmistuspainikkeeseen kaksi ääntä (rasahdus ja sahaus) päällekkäin, mutta jonkin verran hiljemmalle, koska ne tulevat aika lujaa.
164. 1) Uintianimaatio ei edelleenkään ole oikeanlainen: jalat eivät potki, vaan hahmo ottaa ihme harppauksia vedessä.
     2) Kun pelaaja lyö eri suuntaan kuin katsoo, se vain yhtäkkiä katsoo sinne: tarvitaan pehmeä mutta nopea kääntyminen.
     3) Raapimisanimaatio on aivan liian raju: pitää vain pikkuisen sievästi raapia käsivartta.
     4) Kun idle-animaatiosta lähdetään liikkeelle, tarvitaan pieni häivytys (kädet puuskassa -> silmänräpäyksessä sivulla).
     5) Kyykyssä alhaalla oleva polvi vaihtuu satunnaisesti.
     6) Hiippaillessa askeleet saisivat olla vähän hitaampia.
     7) Vedestä tullessa efekti "MÄRKÄ" (efektit ylänurkassa) ja pikselitaiteinen sininen pisarasymboli; kestää esim. 3 min;
        pelaajalle tulee nopeammin kylmä ja olo on epämukavampi, mikä heikentää staminaa aivan vähän.
     8) Märkänä hahmosta valuu vesipisaroita ja se on hieman kiiltävämpi.
     9) Vedestä noustessa märkänä hahmo heilauttaa päätä nopeasti (vedet tukasta) ja pyyhkäisee kasvojaan.
165. Polvelle laskeutuminen satunnaisesti vasemmalle tai oikealle. Märkyysefekti näkyy vasemmassa yläreunassa, vaikka pitäisi olla oikeassa. Uinti on vieläkin ihmeen liukumista eikä aktiivista uimista. Vedestä noustessa pään heilutus on liian nopea. Sen jälkeen: vasaraa pystyy käyttämään ja siitä aukeaa rakennusvalikko, joka on tyylitelty samalla lailla kuin reppu; siellä näkyvät kaikki rakennuspalat.
166. Mieti, mitä pelistä nyt puuttuu: ainakin syömisjärjestelmä, esineet puuttuvat tyystin ja rakentaminen. Syöminen voisi toimia niin, että elinvoimapalkin päällä on 3 tai 4 paikkaa ruoalle, ja niihin saa syödä samaa tai eri ruokaa.
167. Aloita syömisestä ja metsästyksestä; 3 ruokapaikkaa riittää; ruoka syödään joko repusta hiiren oikealla tai pelkästään pikavalikosta valitsemalla. Sen jälkeen M avaa kartan: paperipohja hämärän peitossa, joka avautuu kuljettaessa; zoomaus sisään ja ulos; muutama erilainen ja erivärinen karttamerkki, jotka voi nimetä. Tee kaikki kerralla, testaan huomenna.
168. Ruokaruudut voisivat olla vähän läpinäkyvämpiä ja ympyrän mallisia. Lisäile peliin erilaisia asioita, joita tarvittaisiin.
169. Ukolle pitää tihkua vettä, kun se on märkänä, ja muutenkin parannella märkyysefektiä: on typerää, että se vain kiiltää eikä siinä näy mitään vettä.
170. Uiminen ei ole yhtään oikean näköinen.
171. Ei tuo uiminen ole yhtään oikeanlainen. Poista se kokonaan ja lähde tekemään aivan uutta.
172. Kun pelin käynnistää, ennen valikkoa pitäisi olla latauksen ajan pelkkä musta näyttö, jonka keskellä on suurena Sarajan logo, ja nimen takana pientä pikselitaiteista hehkua ja vienoja kipinöitä. Valikossa joutsensymbolit ja viivat eivät ole pikselimäisiä, vaikka kaikki muu on: korjaa ristiriita.
173. Pelaajan pitää olla märkä jo kahlatessa vedessä, joka on yli vyötärön, ei vain uidessa.
174. Märältä ukolta valuu vettä liian nopeasti alas.
175. Järvi ei aaltoile tuulellakaan; kovalla myräkällä isommissa vesistöissä pitäisi olla pieniä pikselitaiteisia vaahtopäitä. Isot puut taipuvat tuulessa, mutta pienemmät koivut eivät reagoi myrskytuuleen mitenkään.
176. Vedestä noustessa ukko pyyhkii kasvojaan jostain ilmasta eikä läheltäkään kasvoja: käden paikkaa pitää muuttaa.
177. Vuorokausi 20 min (päivä 10 min, yö 10 min), ja ilta ja aamu pehmeiksi: nyt aika vaihtuu karkeasti vaiheittain.
178. Vaahtopäät voisivat olla vähän laadukkaamman näköisiä.
179. Koko peli ja koko selain jäätyy: pelissä on varmaan jokin bugi, joka kuormittaa aivan mahdottomasti. Aja pienet testit.
180. Sen jälkeen tee ukolle kunnon lyönti- ja puolustusliikkeet, jotta päästään kehittämään itse pelattavuutta: ilman työkalua nyrkeillä lyöminen on vähän nyrkkeilytyyppistä, ja puolustuksessa kaveri nostaa kädet kasvojen eteen ja yrittää epätoivoisesti suojautua millä pystyy.
181. Blokatessa kädet jäävät erikoisesti ristiin eteen. Muutenkin blokkausasento on luonnoton, kädet tärisevät koko ajan ja nivelet venyvät mahdottomiin suuntiin.
182. Lyönnin pitää olla nopea liike, eikä se saa lyödä vuorotellen kummallakin kädellä. Isku tulee kerran toisella kädellä, ja on 50/50, kummalla kädellä ukko päättää tirvaista vihollista tai asiaa. Suojaus on muuten oikean näköinen, mutta siitä pitää tehdä jykevämpi ja vähemmän nynnymäinen: pää ei saa olla kenossa eikä ukko saa suojautua taaksepäin, vaan hän tuo kädet vähän eteen suojaksi.
183. Suojatessa kädet tekevät alussa nopeasti jonkin ihmeen räpsyvän liikkeen. Puolustaessa jalkojen pitää olla vähän leveämmällä ja tukevasti, ja hengityksen pitää olla huomattavissa.
184. Lyömisen ja suojaamisen animaatiot ovat aivan liian vikkeliä, ja nyrkkeilyasento on päällä liian pitkään. Sen saa jäädä vain hetkeksi iskun jälkeen ja häivyttyä sitten pois.
185. Kun puolustusasennon laittaa pois, animaatio tökkää vähän johonkin. Lyömisanimaatio ja -liike ovat muuten hyviä, mutta kropan pitäisi joustaa enemmän, jotta näyttää, että ukko oikeasti lyö voimalla.
186. Blokkausanimaatio saa olla hitusen vikkelämpi. Lyödessä polvien jousto näyttää nyt hölmöltä, kun polvi vain vähän heilahtaa: tee ne nyt kunnolla.
187. Kirveelle laadukas mutta low poly 3D-malli ja hieno pikselitaidetekstuuri sekä oikea, raaka heilautusanimaatio. Lisäksi kaikki animaatioyhdistelmät (esimerkiksi hyppy ja lyönti, hyppy ja puolustus) pitää miettiä läpi ja tehdä sulaviksi, etteivät liikkeet mene bugiin tai ole epäloogisia. Tarkennukset: tekstuuri siistimmäksi ja tarkemmaksi; terä ei saa olla mukulakiveä; pelin ensimmäinen kirves ei voi olla noin siisti, vaan sen pitää olla karkea, nopeasti paksummasta risusta ja kivestä kyhätty: kivi lyöty puun väliin ja narua ympäri.
188. Joistakin kaatuneista puunrungoista näkee läpi. Kirvesanimaatio on omituinen ja liian kevyt: kirvestä käytetään kahdella kädellä.
189. Kirveeniskussa kädet ovat aivan erikoisesti taittuneena, ja muutenkin animaatio on aivan liian vikkelä ja terävä.
190. Animaatio on tosi hyvä, mutta (johtunee ukon mallista) olkapää- ja kainaloalue menee aina niin ohueksi, kun käsi kääntyy eteenpäin: se taittuu siitä erikoisesti läpi.
191. Olkapäät menevät edelleen tosi ohuiksi, ja niissä on edelleen kolo. Kirveeniskun liikerata on muuten ok, mutta kädet taipuvat luonnottomiin asentoihin ja ranteet menevät jotenkin kieroon.
192. Alkukantaiselle nuijalle hieno mutta simppeli 3D-malli tyylikkäällä pikselitaiteella. Inventaariossa ja pikavalikossa EI saa olla piirrettyjä pikselikuvia esineistä, vaan renderöinti esineen oikeasta 3D-mallista. Kun hiiri menee esineen päälle, sivussa järkevässä paikassa lukee esineen nimi, lyhyt tieto (esim. kivikirves: "Alkukantainen, mutta ajaa asiansa") ja kaikki speksit: hyökkäysvoima, kestävyys, tehokkuus ja niin edelleen.
193. Eläimet juoksevat pakoon aivan liian lujaa ja suoraa viivaa ja jäävät jumiin esteisiin. Säikkymiseen ei vaikuta mitenkään hiipimisen nopeus tai esteiden takana piilossa oleminen. Koodaa eläimille kunnon käyttäytymismekanismit, jotta ne toimivat luontaisesti: ota aluksi netistä selvää hirven ja peuran käyttäytymisestä.
194. Kartasta tarkempi (pikselinen kyllä, mutta tarkempi) ja koko kartan käyttöliittymä uusiksi tyylikkäämmäksi. Löytämätön alue paperipohjalle, ja tyhjällä pohjalla on hienoja efektejä kuten muinaisissa kartoissa: pikselitaidepiirroksia, esim. merillä tursaita, maalla kuusia ja riimuja. Koristeiden pitää korreloida sen kanssa, mitä siellä oikeasti on, jotta ne antavat pelaajalle vihiä. Lisää karttamerkkejä (esim. kodin symboli, ruksi, erivärisiä palloja), merkin värin voi valita, ja oma nimi säilyy.
195. Kartta voisi olla vielä kaksi kertaa tarkempi. Pergamentin merkinnät eivät saa olla noin pikselitaidetta ja liian selkeitä: symbolien pitää olla hienoja ja teemaan sopivia, ei välttämättä pikselitaidetta. Sama kompassille. Mallina vanha kartta (Carta Marina), jossa on ihmeellisiä hirviöitä ja pieniä merkkejä.
196. Kartta on jäänyt liikaa jumiin 90-luvun pikselitaideteemaan. Kartasta pitää tehdä menun tai repun kaltainen: tosi laadukas ja hieno, mutta maustettu sopivalla määrällä pikselitaidetta. Karttamerkit voisivat olla geneerisiä muinaissuomalaisia tai skandinaavisia riimuja ja symboleita, himmeinä, etteivät ne hypi liikaa silmille. Siellä täällä hieno piirros tursaasta.
197. Pelaajan kuvake kartalla ei saa olla tuollainen pikselikasa: keksi siihen jotain fiksua.
198. Kartta-ikkuna hienomman näköiseksi samaa siistiä tyyliä kuin valikossa ja repussa: pikselitaidetta ja hienoja, tunnelmallisia elementtejä. Lisäksi aina kun M:llä avaa kartan, se aukeaa vanhasta paperirullasta, ja sitten itse sisältö häivytetään kartalle pikaisesti mutta pehmeästi.
199. Kun painaa M, peli menee pauselle: mikä ongelma?
200. Kartasta pois: koko oikeanpuoleinen ikkuna (siinä ei ole mitään hyödyllistä, merkit näkyvät kartalla) ja teksti "Sarajan kartta". Pergamentin piirroksia saa hieman keventää. Kartan sulkemiseen nopea, napakka animaatio (esim. menee alas tai kääritään takaisin), ettei se ole töksähtävä. Pelaajan ikoni hienommaksi: esim. hieman pikselinen pelaajan yläkropan tai pään siluetti, jossa on Google Mapsin tyyliin hehkuva alue siihen suuntaan, johon pelaaja katsoo.
201. Pelaajan ikoni on ruma: tee vain pieni perusosoitin. Kaikki merkinnät ja piirrokset pois pergamentilta. Korjaa kirveellä hakkaamisen animaatio, kun ranteet ja olkapäät venyvät aivan erikoisesti lyödessä. Nyrkkeilyn animaatiota saa hidastaa vähän, se on aavistuksen liian nopea.
202. Miksi kädet menevät heti pään läpi ja taittuvat miten sattuu? Tee nyt kunnon kirveenhakkuuanimaatiot. Ja miksei repussa ja pikavalikossa ole kirveellä ja esineillä ikonina 3D-renderöityä mallia, kun halusin niin? Nehän näyttävät pikselitaiteelta, ei näin.
203. Animaatio on luonnoton, ja kädet taipuvat oudosti sekä lävistävät kehon. Nyt tarkkuutta, oikeasti.
204. Nyt alkaa olla oikein. Ainoa enää, että käsi tai ranne taittuu jotenkin luonnottomasti. Vaihtelun vuoksi kirveellä hakatessa puoli saisi vaihtua satunnaisesti, eli huitaiseeko ukko vasemmalta vai oikealta olalta, ettei se ole niin tympeän näköinen.
205. Vieläkin kädet menevät aivan solmuun lyödessä, miksi?
206. Kirveen huitaisua voisi hieman nopeuttaa. Kirves on nimenomaan puunhakkuutyökalu: se soveltuu taisteluunkin, mutta on hidas. Kaikkiin työkaluihin ja nyrkkiin: kun hiiren vasenta pitää pohjassa, lyöntejä tulee perätysten niin kauan kuin kestävyys riittää (ei kombotusta, vain lyöntiliike perätysten). Joillekin aseille tulee myöhemmin kombotus.
207. Kun hahmo lyö vasemmalta oikealle, käsi vääntyy luonnottomasti aivan mutkalle, vaikka oikeanpuoleisessa iskussa kaikki toimii hyvin. Korjaa se.
208. Sarajan logoteksti PNG-muodossa promoja varten.
209. Latausnäytössä pyörivä ikoni kuvana perusasennossa, ja mikä fontti pelissä on käytössä.
210. Pane muistiin ja Sarajan GitHubiin: leveämpi kuva on Sarajan virallinen banneri, ja neliönmuotoinen on pelin ikoni työpöydälle, kun pelistä joskus tehdään asennettava sovellus.
211. Kirveen käyttö ja nyrkkeily kuluttavat liian vähän kestävyyttä, se riittää lähes ikuisesti. Punnitse, paljonko mikäkin vie: esim. suojaaminen ei vie, ennen kuin joku lyö sinua, nyrkkeily vie jonkin verran ja kirveellä huitominen paljon. Kirveellä lyödessä ja nyrkkeillessä ukko saisi olla vähän "raskaampi": jalat aavistuksen leveämmässä asennossa ja polvet hieman joustossa, etteivät jalat ole aina tikkusuorina. Tarkista myös, että ruokasysteemi toimii niin, että mitä enemmän syö, sitä enemmän kestävyyttä tulee kaiken kaikkiaan.
212. Saako ruokaikonit vähän fiksummin palkkien päälle? Muutenkin ruoka- ja elinvoimasysteemi ei tunnu luontevalta: reworkataan se Valheimin tai Minecraftin tyyliin (tai miten vastaavissa peleissä on toteutettu). Tehdään yhdessä: kysele minulta hyväksyntää ja sitä, miten haluan asiat, mutta saat itsekin ideoida. (Codex tekee samaan aikaan muutoksia repoon, älä säikähdä.)
    - Valinnat: yhdistelmämalli (nälkäpalkki + ruokabonukset), nälkäisenä heikkous (ei kuolemaa), paraneminen kylläisyydestä, nälkäpalkki pikseleinä, tyhjenee noin 20 minuutissa.
    - Elinvoima ilman ruokaa 50, ja palkki on silloin täynnä. Ruoka pidentää palkkia fyysisesti eikä jätä sitä vajaaksi; sama kestävyydelle.
    - Marjat antavat kestävyysbonuksen, paisti elinvoimabonuksen, ja sieni parantaa heti.
    - Kolmas bonus ("nälkä ei tule niin helposti") on paistin ominaisuus: paisti sulaa hitaasti. Märkyys poistuu nuotion valossa (lisätään myöhemmin).
213. On typerää, että palkit ovat nyt eri mittaisia. Uusi nälkäpalkki on ohuempi kuin muut, ja pyöreät ikonit ovat aivan erikokoisia. Ratkaistaan palkkihomma niin, etteivät ne ole eri mittaisia.
    - Valinta: bonusosa palkin sisällä. Palkit ovat aina saman mittaisia, ja ruokabonus näkyy palkin lopussa kultareunaisena osana, jonka alussa on lovi.
214. Laajenna devtoolseja niin, että saan kaikki esineet ja ruoat itselleni yms., niin testaaminen helpottuu.
215. Enintään 3 ruoka-ainetta voi vaikuttaa samaan aikaan. Saman tyypin ruokia (esim. lakka, mustikka ja vadelma) voi syödä, mutta samaa ruokaa vain kerran.
216. Taistelussa, kun elinvoima on vähissä ja tarvitset kestävyyttä, täysi vatsa ei saa estää syömistä. Nälkäpalkki pidetään, mutta syödä voi aina, kun ruokapaikka on vapaana.
217. Tee vasarasta kunnollinen, rakentajaystävällinen rakennustila Valheimin hirsirakennustyylillä ja pelin nykyisellä GUI-tyylillä. Hiiren rulla kiertää palaa, vasen asettaa ja oikea purkaa. Keskity rakennustilan toimivuuteen; älä muuta muuta aihetta, lisää uusia materiaaleja tai tee uusia assetteja.
218. Päivitä README:n pelauslinkki osoittamaan ajantasaiseen Saraja-repon buildiin, ei vanhaan versioon. Jatkossa anna buildin jälkeen toimiva, suoraan testattava pelilinkki.
219. Tee rakennustilasta odotettu kunnollinen overhaul ja keskity rakennuselementtiin. Älä muuta aiheen ulkopuolisia asioita tai tee uusia materiaaleja tai muita uusia pelimateriaaleja. Uudista rakennusvalikon UI pelin nykyiseen tyyliin sopivaksi ja tee rakentamisesta selkeää sekä rakentajaystävällistä. Hiiren rulla kiertää rakennuspalaa, vasen hiiren painike asettaa, oikea hiiren painike avaa rakennusvalikon eikä pura. Purkamiseen tarvitaan muu toimiva komento. Korjaa aiempi tilanne, jossa rullakierto ei toiminut.
220. Rakennuskierto ei edelleenkään toimi rullasta eikä R-kirjaimesta; korjaa se niin, että rulla kiertää varmasti. Lisää näkyvät napsautusasetukset. Rakenna myös oikea rakennustekniikka: tuenta, kantavuus ja kuormitus, niin että esimerkiksi liian korkea seinäpino ei jää seisomaan. Keskity rakennusjärjestelmään.
217. Tee koko rakennus-GUI tosi fiksuksi: rakennusfysiikat ja hienoudet (rullasta kierto, vasemmalla asetus) ja napsautusasetukset. Älä tee vielä uusia paloja, vaan tee rakennusfysiikat ja tuntuma hyviksi ja valmiiksi. Pitäisikö olla Valheimin tyyliin niin, että ilman tukia rakennettu ei kestä? (Codexin edellinen versio ei ollut toimiva.)
218. Rakennus-UI siistimmäksi ja "insinöörimäisemmäksi", koska rakentamiseen halutaan panostaa paljon. Sama henki kuin pelin muissa käyttöliittymissä, mutta enemmän suomalaista kansanuskoa eikä sloppia. Nimet paremmiksi, esim. koko jutun nimeksi "Rakentaminen" eikä "Rakennuspaja".
219. Mittakuvien kohdalle pieni valitsin, jolla saa näkyviin joko mittakuvat tai pyörivän 3D-mallin valitusta rakennuspalasta. Jokaiselle asialle speksit ja kuvaus, esim. perus puupylväs: "puupylväs, joka ajaa asiansa. Turha kuitenkaan odottaa pitkää käyttöikää". Speksit siitä, paljonko pala kantaa painoa (vaikuttaa suoraan siihen, miten erikoisia ja korkeita rakennelmia sillä voi tehdä), sään kesto ja vielä jotain. Tarvittavat materiaalit vihreällä tai punaisella sen mukaan, onko materiaalia tarpeeksi, esim. "puu [52/2]".
    - Myöhemmin (ei vielä): puuosat voi tervata, mikä pidentää niiden elinkaarta.
220. Pohja eri puutyypeille (tekstuurit ja mallit saavat vielä olla yksinkertaisia). Perus- ja eu-kestävät puut ovat "paskapuuta", joka ei kestä kauaa; tervalla kyllästämällä lahoamista voi ehkä vähän estää. Oikein vanhoista petäjistä saa kunnon tukevaa puuta, josta tulevaisuudessa tehdään kunnon hirsiseiniä ja muita rakenteita. Tervaleppä, risut sekä kuusen, koivun ja männyn taimet antavat alkupelin pehmeää ja märkänevää puuta. Selvitä netistä puulajien todellinen kestävyys; entä koivu, eikö sen puu ole aika hyvää?
    - Valinnat: kolme laatua: Puu (perus, lyhyt elinkaari, ei kanna suuria rakennelmia eikä näytä erikoiselta), Ydinpuu (kestävä, kunnon hirsirakenteet) ja Jalopuu (hienoihin työkaluihin, huonekaluihin, koristeellisiin puuosiin ja seiniin). Palat vaativat tietyn puun. Askartelussa mikä puu vain käy. Lahoaminen tehdään myöhemmin tervauksen kanssa.
221. Missä järjestyksessä hommat tehdään? Parempia puutyyppejä ei varmaan saisi olla heti alkupelissä, mutta parempia työkaluja ei vielä ole. Ehdotettu järjestys:
    1. työkalutasot ja puiden lukitus;
    2. rautakausi: suomalmi, hiilimiilu, ahjo, rautakirves ja puukko;
    3. hirsirakentaminen ydinpuusta;
    4. lahoaminen ja tervanpoltto;
    5. tekstuurit ja mallit.
    - "Tee 1 heti."
222. Kelopuilla ei ole omaa puutyyppiä, vaan kelot antavat kaadettaessa ydinpuuta (näin oli jo).
223. Yhdestä puusta pitää saada enemmän materiaalia. Suuresta hongasta ja kuusesta saa paljon puuta, pienistä puista aika vähän, mutta puun hankkiminen ei saa mennä hankalaksi. Esim. isosta männystä 15 puupalaa, tervalepästä 4 tai 5 vaihdellen, kitukasvuisesta suopuusta yksi. Kun kaataa koivun tai männyn, ydin- tai jalopuun lisäksi saa muutaman palan tavallista puuta.
224. Puu ei saa hävitä kahdesta iskusta, vaan jokaiselle puulle järkevä kestävyys. Pienimmät suopuut kaatuvat kivikirveellä parista iskusta, muita saa hakata useaan kertaan. Pelkillä nyrkeillä ei voi hakata puuta, paitsi taimia ja pieniä suopuita: alkupelissä puuta saa ennen kirvestä vain keräämällä risuja ja hakkaamalla taimia nyrkein. Isoja puita voi nyrkittää, mutta vahinko on niin pieni, ettei niitä käytännössä saa kaatumaan.
225. Taimen kestoa ylös, niin että siihenkin menee kivikirveellä 2 iskua. Ideoita, mitä vielä tehtäisiin.
226. Arkulle käyttöliittymä samaan tyyliin kuin muut ikkunat ja fiksu paikkamäärä, jotta siitä on hyötyä.
    - "Ei siihen yhteyteen, vaan oma ikkuna, kun avaa kirstun!"
227. Kirstunäkymässä reppu- ja kirstuikkunat päällekkäin. Talleta kaikki- ja Ota kaikki -nappeja ei tarvita, kun pikasiirto hoituu Shiftillä. Hiiren oikea ottaa automaattisesti puolet, ja Ctrl + hiiren vasen on manuaalinen: saa valita, montako kappaletta ottaa. Ota kaikki -toiminnolle kuitenkin oma pieni nappi jossain nurkassa.
228. Nälkäpalkista luovutaan: "poista vaan nälkäpalkki". Kaikki työkalut tekevät puihin vahinkoa loogisesti eri verran (vasara ja nuija enemmän kuin keihäs tai puunpala), mutta isoihin puihin niin vähän, ettei niitä käytännössä kaada. "Puu ei kyllä toivu."
229. Kivikirveellä kaatui edelleen kaikki koivut ja isotkin männyt ja kuuset. Ideana puutyypeittäin: pienet koivut, tervalepät ja pienet männyt ja kuuset kaatuvat kivikirveellä, eli pienet variantit. Kaikki muut suuremmat kuuset, koivut ja männyt vaativat vähintään kvartsityökalun.
230. Kvartsin pohjatyöt: kuvien kaltaisia kallioita muodostuu metsiin ja vesistöjen läheisyyteen silloin tällöin. Kunnon kalliosolamuodostelma siirtolohkareineen ja sammalineen, pitkin karttaa. Oma biomi vai maastonmuotoihin välillä generoituva "rakennelma"? Vedessä ja maalla ne näyttävät vähän erilaisilta. (Kuvat: graniittiseinämiä, louhikkoa, sammalta, rantakallioita.)
231. Kalliot: "nään oikeestaan jo kuvista testaamattakin että lopputulos ei miellytä mua, katsos kuvat tarkemmin ja tee itsellesi havainnot siitä ja spottaile avainasiat. Voit myös käyttää nettiä apuna tietoon tollasista mestoista. Tosta tarvitaan nyt laadukkaampaa."
    - "Sen ei tarvitse olla aivan pystysuora: kuten kuvista huomaat, ne ovat usein hieman loivempiakin, ja joissain tapauksissa siellä voi kasvaa kivillä jopa kitukasvuista puustoa."
232. "En tahtoisi olla ilkeä, mutta otapa nyt silmä käteen ja katso. Onhan tuo kauhean näköinen, eikä lähelläkään totuutta. Todellisuudessahan se koostuu karheista kallionseinämistä ja siirtolohkareista ja irtokivistä sekä sammalmatosta. Lisäksi nuo tekstuurit ovat aivan kamalat. Tämä vaatii nyt työtä."
233. (Kuvat ylhäältä ja sivulta) "Kato kuinka typerästi tohon generoituu vaan toi läntti, ja tohon haluaisin ehkä vähäsen enemmän pyöreyttä, ettei kaikki niin kantikasta. Ja siinä mielessä ymmärsit väärin, että nyt generoit aina uuden tollasen pikku mäennyppylän VAIN tuota kalliota varten, vaan tarkoitin sitä, että ne jo olemassa olevat tollaset jyrkät reunukset muuttuu tuollasiksi."
234. "Nyt taas noi kivenlohkareet on kaikki samannäköisiä ja -kokoisia. Pyöreitä, kantikkaita, pieniä, suuria..."
235. "Tee niistä nyt vähän vielä realistisempia ja paremmat tekstuurit sekä sammalta, ja välillä muutama kitukasvuinen mänty tai koivu itämään sieltä kalliosta."
    - "Olisiko pieni easter egg -tyyppinen homma, että joskus silloin tällöin jossakin pystysuorahkossa seinämässä voi olla sellaisia haaleasti erottuvia, punamultamaalilla piirrettyjä kalliomaalauksia, missä on jotain tikku-ukkoja ja erilaisia symboleita ja piirroksia."
236. "Kalliomaalausten löytämisestä (eli tyyliin alle 5 m niiden läheisyydessä oleminen tai niiden katsominen) voisi avata saavutuksen, jonka nimi olisi tyyliin joku 'Muinaismuistoja'. Nojoo, mutta tosiaan teepäs jotenkin fiksusti ja siististi sitten se kvartsi tai ainakin sun näkemys siitä."
    - "Voisiko jokaisessa saavutuksessa olla oma, persoonallinen ikoni? Ettei aina tuo sama joutsen joka ikisessä."
237. "Poista tuo saavutus Tulta ja vettä, ei ole oleellinen. Ja palataan vähäsen eläimiin yleensäkin: haluan niille kaikille (myös hiisi) sellaiset nimipalkit ylhäälle, se tämänhetkinen on liian iso. Pitää olla sellainen sopivan pieni, ja sen alla pikkuinen health bar, joka vain näyttää palkissa, paljonko on elämää jäljellä. Ja se silmäikoni saa säilyä. Lisäksi kun vihollista tai mitä vain mobia lyö, niin siitä tulee sellainen pieni, hento ja hieman läpikuultava luku, joka siis kertoo, paljonko damagea iskullasi teit. Se feidaa pois sillä tavalla, että se vain aivan nopeasti ilmestyy siihen, kun iskee, ja sitten katoaa."
238. "Onko tuo health bar vähän turhan möhkeä vieläkin? Ja toinen on, että ehkä se health- tai nimipalkki triggeröityykin sitten näkyviin vasta, kun sitä otusta päin katsoo."
    - "Ja voisiko se kyltti olla nyt hieman lähempänä sitä olentoa, ettei se ole noin korkealla."
239. "Pitäisikö palata vaikka nyt hetkeksi itemeihin, mitä tähän asti on, ja teet niille kunnon laadukkaat 3D-mallit ja pikselitekstuurit (high resolution)."
    - "Ja sarvikuokka muuttuu sarvihakuksi. Hiottu kirves: sopisiko sille enemmän vaikka vain kvartsikirves tai joku kvartsiittikirves?" (Valittiin Kvartsikirves.)
    - (Kuva tasaisesta kallioseinästä rannalla) "Ei näin." "Ja se seinämä oli vain yhtäkkiä ihan paikkaan sopimattomalla paikalla."
240. "Ei, en pidä noista tekstuureista. Nyt ne näyttävät halvalta mobiilipeliltä, joka yrittää näyttää realistiselta 3D-mallilta. Tehdään ne vaikka yksi kerrallaan ja niiden tyylit. Kivikirves on done."
    - Kvartsikirves: "Se ei ole mikään hieno työkalu vielä, mutta kivikirveeseen verrattuna se voisi olla vähän 'jalompi'. Ei millään narulla sidottu, vaan kivi voisi olla ammattimaisesti kiilattuna puuvarteen, joka ei ole aivan noin kiero ja jota on jo vähän kuorittu."
241. Sarvihakku: "Voisiko se sarvi olla oikeastikin vähän sarven näköinen, ettei se olisi vain pelkkä siistiksi hiottu terä, vaan siinä on vaikka yksi haara, josta lähtee toinen sarvi."
    - "Ja se ei ole mikään kovin hienostunut työkalu. Puuvarsi täynnä oksankohtia, ja pikkuisen vaikka tuohta."
    - "Eikö se sarvi voisi olla valkoinen? Tuo sarvi ei ole minun mielestäni yhtään hienon näköinen tai edes äkkiseltään tunnistettavissa sarveksi. Ja laita vähän jotakin tuohta roikkumaan vaikka siitä puuvarresta."
242. Sarvihakku: "No eikun, ei tuohta laiteta sittenkään roikkumaan, vaan sellaista harmaata naavaa vaikka vähän. Ja muutenkin nyt tuossa sarvessa on liikaa piikkejä. Yksi piikki riittää, ja se saa olla lyhyempi."
243. (Kolme kuvaa oikeista hirvieläinten sarvista) "Katsos kun ei tuo sinun omasi vieläkään näytä niin kuin ollenkaan sarvelta, ei se ole pelkkä valkoinen banaani."
244. Sarvi omana mallinaan: "No jos lähestytään sitä kautta, että teet ensin sarven 3D-mallin pelkästään. Ei mitään muuta. Mallailet pelkän sarven."
    - "Sen väri voisi olla valkoisempi, ja tarkastelepas minun kuviani vielä tarkemmin, tuo on vähän vielä sinnepäin."
    - "Okei, no kelpuutetaan. Nyt pohdit, miten tuon saisi kiinni tuohon sarvihakun varteen fiksusti. Se on niin kuin sahattu muka jostakin kohtaa poikki."
245. (Kuva sarvihakusta, jossa sarven runko on vaakasuorassa varren läpi, ruusuke takana ja haara ylös) "Ei, ei tuolla tavalla. Katsopas nyt vaikka, miten Valheimissa se on toteutettu."
246. "Tee tuosta piikistä vielä vähän luontevampi, ettei se vain törrötä niin, vaan lähtee pehmeästi siitä haarautumaan kuten joku puun oksa. Ja tee siihen haaraan vaikka pikkuisen vihreää sammalta."
247. "Kelpuutan [sarvihakun]. Sitten se pelkkä sarvi -itemin malli. Vaikka se aiempi, minkä väsäilit, mutta paranna sitä."
248. "Okei, sitten puutyypit. Ensinnäkin niissä pitää olla aina vain yksi puunpala siinä kuvassa. Siinä paskapuussa voisi minun mielestäni olla se puun kuva semmoinen vähän keloutuneen näköinen ja vähän halkeileva puunpala, ydinpuussa olisi sellainen kunnon tukeva hirrenpätkä, jalopuussa taas voisi olla sellainen hienostunut halko."
    - "Huonossa puussa voisi olla vaikka sellaiset oksan paikat vähän koholla."
    - "Ja ydinpuunkin nimen voisi koko pelissä muuttaa vaikka hirsipuuksi tms."
249. "Okei, tuo käy. Sitten pari juttua, jotka ovat ahdistaneet minua jo pitkään: en tykkää päävalikossa siitä tekstistä 'Muinaisten jumalten saari', ota se pois kokonaan. Sitten valmistusvalikossa aina se ylin asia, jonka voi valmistaa, menee vielä osittain sen otsikon päälle. Oikeaan yläkulmaan haluan pyöreän minikartan joillakin pienillä kehyksillä. Sitten sen ympärille tulevat pyöreinä (kuten ruoka) mahdolliset efektit (esim. märkyys). Sitä tosin en sitten tiedä, kuinka sinne saadaan mahtumaan efektien nimet, mutta no."
    - "Vielä vain menee tuon ikonin päälle tuo kirveen valmistus."
    - (Kuva, johon on piirretty kaari minikartan vasemmalle ulkokehälle ja aloituskohta) "Voisiko se olla niin, että ne efektit menevät tuohon niin kuin ulkokehälle, ja suunnilleen jostakin tuosta kohdalta lähtisivät sitten nuo efektit kasautumaan vuorotellen eri puolille?"
    - "Ja jotkut kehykset tuolle kartalle ja efekteille, kuten ruokapalkissa on."
250. "Ei nuo ikonit ole edes kehysten keskellä, ja nuo ikonit ovat vähän oudosti tuossa kehällä. Mitähän ne saisi paremmiksi?"
251. "En tykkää, että ne ovat noin kiinni tuossa minikartassa, ja kasvata ihan vähän niiden väliä. Ja voisiko tuossa pikkukartan kehyksissä olla pikkuisen jotakin koristeellisuutta?"
    - "Okei, ja kun efekti lähtee pois 10 sekunnin päästä, niin se alkaa vähäsen vilkkua."
252. "Etsipä netistä erilaisia Kalevala- ja muinaisuskon symboleja, joita tai jonka voisi laittaa vaikka minimalistisesti kehysten yläpuolelle."
    - "Ja hannunvaakunaa on jo paljon käytetty, niin olisiko joku muu?"
    - "Vaikka se hevonen siihen päälle. Katso myös kartassa samalla tuo, että se piirtää koko minimapin alueen löydetyksi, ettei ole noita harmaita reunoja, missä on tuntematonta. Vaan se löytää koko tuon minimapin alueen aina."
253. "Eikö tuo hevonen ole rehellisesti aika ruma?"
    - "Hmm, tässähän käytetään myös fiktiota, joten ajattelisin, olisiko joku maailmaa symboloiva merkki siihen päälle? Minun tietojeni mukaan mitään virallista maailmaa tarkoittavaa merkkiä ei ole muinaissuomalaisilta ainakaan löydetty, mutta siihen voisi kehitellä jonkinlaisen oman."
    - "Tee se halkaistu muna ja naula, se kuulostaa sopivalta idealta."
254. (Kuva, jossa maailmanmerkin ja kehyksen välinen kulma on ympyröity) "Tuossa nurkassa voisi olla vielä joku pieni muinaissuomalainen symboli (jokin muu kuin jo niin paljon käytetty hannunristi). Etsipä joku muu fiksu ja karttaan sopiva kandidaatti."
    - "Tee kuunsirppi vasemmalle ja Otava oikealle."
    - "Ei, nuo ovat rumia. Ajattelin, että ne olisivat aivan tuossa pääsymbolin vierellä kiinni, tosi pienet sellaiset pelkät kultaiset ikonit."
    - "Ja Otava voisi olla pelkkä Pohjantähti, että se mahtuu. Eli vähän niin kuin Gemini-tekoälyn logo, sellainen tähti."
    - "Ei, nuohan ovat ihan huonolaatuisia. Ne eivät ole edes ihan sen vieressä, ja nuo pixel artit ovat aivan surkeita."
    - "Kuu jotenkin hieman turhan iso. Sen jälkeen ok."
255. "Okei, seuraavaksi tehdään nuija. 3D-malli ja tekstuurit. Se on nyt jo suhteellisen hyvä, mutta tehdään se nyt vielä teemaan sopivaksi."
    - "Ei tuollainen. Sen kuuluu olla vähän niin kuin pesäpallomaila, jonka päähän on sidottu sellaisia piikkioksia."
    - "Tai ehkä se olisikin vain pesäpallomaila, jossa ei olisikaan noita piikkioksia. Tee siitä aivan pikkuisen kiero ja pari oksankohtaa tuohonkin. Ja pois tuo koivun tuohi tuosta, laita siihen ennemmin jotakin muuta kuin sitä."
    - "Ok." (hyväksytty)
256. "Okei, sitten marjat. Niiden pitää olla oikeasti marjan näköisiä."
    - "Ei lehtiä, pelkät marjat! Mustikka ok, vadelma ja lakka ok."
257. "Eikö, eivät nuo vadelma ja lakka näytä yhtään oikeilta, katsopa nyt netistä. Ja samalla kun teet ne, niin korjaa sellainen pieni ärsyttävä juttu, että kun inventaariossa ottaa jonkin esineen, niin se välke on aivan liian silmille hyppivä. Sellainen pieni välke, jatkuva fade out, fade in."
    - "Ei vieläkään hyvät. Ei vadelmasta näe tuolla tavalla tuonne sisälle, ja muutenkin ei niin hyvä. Ja lakkojakin pitää olla esinekuvassa muutama, ja niissä on minusta joskus se kanta."
    - "Ok, julkaise."
258. "Okei, seuraavaksi tehdään keihäs."
    - "Ok, sitten seuraavaksi työn alle jotkut uudet esineet." (keihäs hyväksytty)
    - "Ymmärsit vähän väärin, tai sitten minä sanoin väärin. No, anyways, meinasin niin kuin, että uudet uudistettavat esineet työn alle."
    - (Valinta: vasara)
259. "Ok, se on hyvä. Sitten seuraavaksi jousipyssy? Tee siitä vähän sellainen alkeellinen, risusta väkerretty."
    - "Ok, tee puunuolikin samalla. Se on simppeli, vain käytännössä oksa, jossa on hieman teroitettu pää."
    - "Saisiko siihen sellaisen ihme pyrstön perään, tai tiedätkö, millainen niihin yleensä tehdään?"
    - "Ok, julkaise, ja sitten seuraavaksi soihtu."
260. "Ei, tuo soihtu on aivan ruma. En minä halua mitään tuollaista koivun tuohta siihen. Ja muutenkin, nyt kun päästiin tähän soihtujuttuun, niin tee minulle tähän peliin soihtuun ja nuotioon ja kaikkiin liekkeihin sellainen tosi realistinen liekki, joka heiluu tuulen mukana, mutta säilytä kuitenkin esimerkiksi kipinöissä ja savussa pikseliteema."
    - "Ja ei aina kahvan kohdalle tuota kuorittua puuta, jokainen esine vähän uniikiksi!"
    - "Tuo soihdun yläpää on aivan ruma. Tee nyt, hyvä mies, jossain Blenderissä tuosta laadukas. Ja ukkohan ei soihtua noin pitele, vaan sitä pidetään sillä tavalla korkealla pystyssä, että se todella valaisee."
    - "Ja liekkikin kaipaa parannusta. Haluan oikein kunnon fysiikkamoottorin noille lieskoille, oikein hyvän ja äkkinäisiin liikkeisiin (hyppiminen, juoksu, tuuli ym.) reagoivan. Ja veteen mentäessä liekki sammuu, ja nuotiosta täytyy ottaa uusi tuli."
    - "Nuo tulen kipinät ovat liian suuria partikkeleita, ja niitä tulee liikaa."
    - "Onko tuo ruoho yöllä ehkä hieman vihreää? Vaikka liikakaan pimeys ei toki ole hyväksi, niin siellä on aika valoisaa yöaikaankin."
    - "Julkaise vain."
261. "Ja sitten teet sellaisen seuraavaksi, että tuo yötaivas sellaiseksi kunnon pimeäksi, silloin tällöin sään mukaan pilviseksi, Linnunrata näkyviin, silloin tällöin siistit ja henkeäsalpaavat revontulet (ei aina, satunnainen tapahtuma), ja joskus, kun katsoo taivaalle, niin voi nähdä pienen tähdenlennon."
    - "Nuo näyttävät nyt jo tosi hienoilta. Tee nuo ensin, ja sitten muista, että sekoittele siihenkin vienosti sitä sellaista pikselitaidemeininkiä, että sieltä voi erotella pikseleitä."
    - "Tuo Linnunrata ei näytä hyvältä, kun se on vain usvaa. Jotenkin pitäisi ratkaista se, että se olisi valtava määrä tähtiä (ilman että koko peli lagaa viidensadan miljoonan pikselin takia)."
    - "Siellä Linnunradassa saa kuitenkin olla pientä usvaa seassa, niin kuin siellä oikeastikin vähän on. Ja revontulissa älä tee niin pikselimäistä, kun se menee pilalle. Tämä on kuitenkin realismin ja pikselitaiteen fuusio. Mieluiten niin, että se on samaan aikaan tosi realistinen, mutta vähän pikseleitä siellä täällä."
    - "Sen jälkeen julkaiset vain."
262. "Tähdet välkkyvät liikaa. Osa saa välkkyä, mutta suurin osa ei."
    - "Hmm, tuo yötaivas on hieno, mutta uskaltaisin väittää, että se on liian räikeä."
    - "Kehittäjätyökaluihin päälle ja pois kytkettävät revontulet ja viholliset pois."
    - "Ja haluan sellaisen, että kameran maksimikulma ei rajoitu noin matalalle, vaan pelaaja pystyy katsomaan ja ihailemaan tähtitaivasta suoraan ylhäältä päin. Se kamera vain niin, että se seuraa maanpintaa, ettei se mene siitä läpi."
    - "Julkaise, niin testailen."
263. "Bugikorjauksia: 1. En pidä siitä, miten lagisesti tähdet liikkuvat. 2. DOF on kiva, ja tykkään, että tähdet ovat sumeita, mutta kun katsoo suoraan ylös, taivas pitäisi nähdä tarkasti ja selvästi. 3. Tähtiä välkkyy edelleen aivan liikaa, ja se näyttää joltain jouluvaloilta. Tähdet voivat olla jopa aika himmeitä, ja niistä vielä harvempi välkkyy, ja välkekin on tosi pientä, kuten oikeasti. 4. Kuu ei saa olla vain valkoinen pallo, vaan sen pitää näyttää oikealta, ja siihen saa laittaa omaa tulkintaa Kalevalan kuutulkinnoista (kultainen tai hopeinen, kumottava kiekko, kehrääjäneito rukin ääressä, tervaaja Rahko tai kaskenpolttaja). 5. Jos revontulet ovat taivaalla, Linnunrataa voisi himmentää paljonkin, etteivät ne kilpaile keskenään. 6. Mobien nimeä ja health baria voisi HIEMAN suurentaa. 7. Kartan tarkkuus saisi olla edelleen tarkempi. 8. Damage indicator on niin himmeä ja pieni, ettei lukuja erota."
    - "Lisäys: hahmolla tulee inventaariossa idle-animaatio turhan nopeasti."
    - "Tulen lieska bugaa: se ei välillä näy, tai lepattaa aivan sairaan hulluja nopeuksia."
    - "Ja savupartikkelit ovat edelleen liian suuria ja epärealistisia. Saisi olla oikein kunnon savufysiikka, itse asiassa tarkemmin mietittynä."
    - "Ja huomaa samalla, miten soihdun pitelyasennossa käsi on ranteesta aivan mutkalla ja ottaa kiinni väärältä puolelta."
    - "Käden asento on vieläkin todella hämmentävä. Fiksaa se ja julkaise."
264. "Tähdenlentojen häntä on aivan liian paksu, ja niitä pitää tulla harvoin."
    - "Ja ota vain kokonaan pois noista revontulista se pikselöinti. Se pilaa vain ilmeen, kun se näyttää sieltä tosi huonoresoluutioiselta. Sitten myös kuun mallia vähän tarkemmaksi, ei niin pikseli, ja siinä on tosi terävät reunat, pientä sumennusta. Ja kuun vaiheet, ne kiertävät randomilla."
    - "Tuo kuu on ruma, kun siinä on tuo kuvio. Ehkä tee siitä vain normaali kuu."
    - "No niin, sitten esineille vain uusia malleja ja tekstuureja."
265. "Olisiko raaka liha ja paisti nyt vuorossa?"
    - "Minun mielestäni paisti ei tarvitsisi tuota keppiä."
    - "Olisiko nahka ja luu?"
    - "Sitten loput vaikka kerralla."
    - "Esimerkiksi pihka on pelkkää keltaista mönjää."
    - "Kvartsi saisi olla vain sellainen yksi sirpale, ja tuohi ei tuollainen rulla, vaan sellainen tuohikappale vain."
    - "Ja vesiastia ei ole esine erikseen, se on vain tuohiastian yksi muoto! Siihen saa myöhemmin eri asioita täytettyä."
    - "Saisiko pihkasta nyt vähän paremman?"
    - "Okei, voit julkaista."
266. "Ajattelin, että olisiko mahdollista, että toteuttaisit taivaalle (päivällä ja yöllä) sellaisen valtavan, henkeäsalpaavan maailmannavan, joka ei tietysti olisi mikään pelissä saavutettava asia vaan pelkkä näky. Muinaissuomalaisethan uskoivat sen kannattelevan maailmaa, ja minusta olisi siistiä, että se olisi aina taivaalla. Taivaankantta tuki keskeltä Pohjantähteen tukeutuva maailmanpylväs. Pohjantähteä kutsuttiin myös Pohjannaulaksi: ilmeisesti ajateltiin, että Pohjantähti oli kuin naula, joka liitti taivaankannen maailmanpylvääseen. Maailmanpylväs seisoi maassa äärimmäisessä pohjoisessa, ja sen kerrottiin juurtuneen (ehkäpä naiselliseksi koettuun) maaperään eli maaemoon. Ja ajattelin, että saisiko tästä samantyyppisen kuin Valheimissa tuo Yggdrasil, koska minusta se on niin siisti siinä taivaalla." (liitteenä kaaviokuvia ja Valheimin kuvakaappauksia)
    - "EI! Älä lähesty sitä noin, stuntti seis! Ei se saa olla suoraan tuon Yggdrasilin kopio, eikä siinä ole puun oksia tai lehtiä! Sinun pitää itse nyt miettiä, millainen se voisi olla, kun kukaan ei ole vielä koskaan tehnyt mitään illustraatiota siitä."
    - "Testataan 1 ainakin alkuun, kuulostaa hienolta. Pistä parastasi, minulla on fiilis, että tästä voi tulla sanalla sanoen upea. Tee siitä oikeasti sitten hieno, ja minä tarkoitan sitä. Henkeäsalpaava." (valittiin vaihtoehto 1, taottu pylväs, Ilmarisen työ)
    - "Ei hyvänen aika, sinä olet vähän jäljessä. Annoin toiselle mallille saman tehtävän kuin sinulle, ja katso, mitä se teki." (liitteenä kuvat: valopylväs, ristisäteinen tähti latvassa, turkoosi-violetti pyörre, leijuvat kivet)
    - "Minä olen vähän shokissa."
    - "Ja älä tee samaa mokaa kuin se toinen: se on hieno, mutta katso, ettei se ole yöllä liian kirkas, sillä sen saa helposti överiksi. Itsehän tahdoin henkeäsalpaavaa, ja sitä sinunkin omasi on, mutta katso vain, ettei se loista aivan liian kirkkaana."
    - "Voisiko tuon mallin ehkä tehdä vähän hienommaksi, kun osittain onkin niin 'sileän' näköinen tuo naula? Ja voisivatko nuo kivet kiertää tuota naulaa aika lähellä, koska kun ne ovat vähän kaukana, ne vievät mielestäni liikaa tilaa taivaasta? Niitä voisi ylipäätään olla ehkä hieman vähemmän."
    - "Julkaise ensin minulle testattavaksi, sen jälkeen lisää vähän sellaisia pienempiä kivenmurikoita tuonne kiertämään."
267. "Joo, on hyvä. Palataan kuitenkin sitten eläimiin, ensiksi hirvi: sen reitinhaku on jo ihan ok, mutta se liikkuu vielä todella 'robottimaisesti', ja sen liikkumisanimaatiot ovat todella tasapaksut, ja sen juoksu/hölköttely ei ole yhtään oikean näköistä. Nyt taas oikeasti katsot sen kuntoon, netissäkin varmaan näkyy jotain esimerkkiä."
    - "Koita tehdä hirvellekin kaikkia animaatioita, ettei se ole staattinen, esimerkiksi sellaisia, että se syö puiden oksia tai maasta jotakin, ja tee niin, että se katsoo välillä eri suuntaan yms. tällaisia kaikkia, että se elukan käyttäytyminen olisi aitoa."
    - "Joo, teepäs sama peuralle, että saadaan sillekin kunnon elämää. Ainoa, mitä vain mietin, on, riittääkö tuo tämänhetkinen juoksu, vai pitääkö noille elukoille tehdä joku, että kun niitä lyödään taikka ammutaan tai ylipäätään vahingoittaa, niin ne jotenkin säikähtäisivät ja paniikissa lähtisivät juoksentelemaan poispäin."
268. "Tämä menee jo asian edelle, ja ota tämä asiaksesi heti, kun olet nuo eläinjutut tehnyt. Nyt nimittäin, kun on uusi malli, haluaisin testata sen verran sinun kykyjäsi, kun tuon UI:n (kartta, invi, rakennusmenu) kanssa on ollut pikkuisen ongelmaa: se näytti minun mielestäni edelleen liikaa AI slopilta. Osaisitkohan nyt hioa sitä sellaiseksi oikeasti kunnon pelin tyyliseksi ja paremmaksi?"
    - "Kyllä sinä joudut nyt yrittämään kovemmin, tuo UI näyttää edelleen halvalta AI-tauhkalta. Lyödään malliin enemmän tehoa, ja nyt oikeasti panostat."
    - "Joku tuossa näyttää halvalta."
    - "Ei! Et muistanut nyt yhtä kriteeriä: ei mitään hyperrealistisuutta, vaan pikselitaidetta. Toki nuo sinun uudet voidaan sitten pelissä vain muuttaa hieman pikseliteemaisiksi, joten sillä lailla hätää ei ole."
    - **Sääntö:** käyttöliittymä on pikselitaidetta, ei hyperrealismia. Mallinnettu kuva kelpaa vain pohjaksi, joka muunnetaan pikselitaiteeksi rajatulla paletilla.
    - "Pystytkö pitämään sen siten, että laita nyt tuo uusi UI, mutta kun en ole varma siitä, niin sillä lailla, että se vanha on vielä jemmassa, että senkin saa takaisin myöhemmin, jos haluaa. Ja sitten saa julkistaa."
269. "Se soihtu, kun on kädessä, niin se soihtukäsi ei juostessa tai hyppiessäkään liiku ollenkaan. Korjaa se. Sitten pitäisi alkaa tekemään noille aseille ja työkaluille otteita ja iskuanimaatioita. Tee nyt alkuun vaikka tuolle nuijalle vain sopiva pitely."
270. "Kiinnittäisin huomioni siihen, että tällä hetkellä nuija EI itse asiassa nojaa tuohon olalle, ja se näyttääkin sen vuoksi typerältä." (Kosketus pitää mitata ihon pinnasta, ei arvioida kuvasta.)
271. "Nyt kun uudestaan tarkastelen tuota UI:ta, se on kyllä aika laadukas. Mutta osa noista jutuista on minusta aivan liian laadukkaan näköisiä: joitakin elementtejä menussa saisi tehdä vähän enemmän pikselityylisiksi, tai niitä oikein hyviä 3D-malleja heikentää low poly -tyyliin. Mutta ei toki liikaa: sellainen tasapaino realismin ja mukavan pikselitaiteen välillä."
    - "Tykkäsin siitä vähän vaaleammasta paperipohjasta, mikä noissa piirustuksissa ennen oli. Ja suurimpana: tykkään siitä, että tuossa valikossa rakennuspalat näkyvät 3D-malleina, mutta toisaalta se voi olla jotenkin yliampuva, niin haluaisin tehdä siten, että jossakin rakennuspalojen yläpuolella nurkassa olisi joku pieni toggle, että 3D-näkymä päälle/pois."
    - "Nyt vasta ymmärsin sen, miksi kaikki näyttää halvalta: sehän on toki nuo kaikki ihmeen kehykset ja kultaiset yksityiskohdat. Tee tuosta UI:sta sillä lailla 'karsittu', ettei noita kultaisia kehyksiä ja roikkuvia juttuja ole joka puolella. Satunnaisesti toki jossakin voi olla vaikka hannunvaakunoita tai jotakin pientä koristusta, mutta nyt paljon simppelimmäksi."
    - "Ja tuon fontin ei tarvitse olla pikseliä, vaan voi olla ihan se sama kuin menussa!"
    - "Ei, älä sitä elinvoimaa ja niitä palkkeja muuta!" Ja heti perään: "Tai itse asiassa jatka vain, kun tajusin, että se muuttuu vain inventoryssa."
    - **Sääntö:** käyttöliittymä on yksinkertainen: tasainen tumma pinta, paljon tyhjää ja yksi korostusväri. Ei kehyksiä, kultaa eikä riippuvia koristeita. Pieni hannunvaakuna silloin tällöin riittää. Fontti on sama kuin päävalikossa. Pelinäkymän elinvoima- ja kestävyyspalkkeja ei muuteta.
272. "Se sinun aiempi karttatyylisi oli hyvä, vai onko se vieläkin? Se, minkä teit, kun käskin sinun tehdä uuden ja high quality UI:n. Siinä kartassa oli hyvin tarkkuutta, ja siinä näkyi niitä puita ym. piirrettyinä." (Kartta pidetään 0.93.0:n tyylisenä: tarkka ja yksityiskohtainen. Karsinta koskee muita valikoita.)
273. "Joo, julkaise vaan. Sen jälkeen voisi alkaa tekemään vielä vasaralle animaatioita, tosin se nyt varmaan on vain sellainen heilautus, kun pelaaja päättää rakentaa jonkun asian."
274. "Joo, julkaise, ja lisää sama isku purkamiseenkin."
275. "Tein Claudella tällaisen. Se on Hiisi, 3D-malli ja animaatiot. Se on tarkoituksella pelottava, koska myöhemmin minulla olisi ideana tehdä niin, että tuo aarnimetsä ei todellakaan ole mikään rauhallinen alkubiomi." (Malli: `assets/models/hiisi_kauhu.glb`.)
276. "Voit tehdä pikkumuokkauksia, jos haluat, että sopii peliin." (Hiiden malli vaihdetaan peliin ja sovitetaan.)
277. "Ehkä se voisi olla vähän lyhyempi." (Hiisi.)
278. "Joo, julkaise, ja tee sitten se aarnimetsän vaaniminen."
279. "Ja hiidelläkin voisi olla jotakin elämää, että esimerkiksi kun se tulee valoon ja alkaa 'palamaan', niin se panikoisi ja juoksisi äkkiä takaisin aarnimetsän pimeyteen."
    - "Tuo on vähän hölmöä, että tuo Hiisi vain juoksee pelaajan perässä äärettömyyksiin. Sillä voisi olla vähän jotakin 'taktiikoita' tai jotenkin vaihtelevia liikkeitä / jahtauksia."
280. "Siinä on Näkki veden rannoille. Ei vielä lisätä, ota nyt alustavasti jemmaan."
281. "Pitäisikö taivaalle tehdä silloin tällöin lentäviä lintuja, harvemmin lintuaura? Voisin tehdä Claudella lintu-3D-mallin, joka lähtisi välillä puiden oksilta tai maasta lentelemään, ja se olisi oikeasti tapettavissa."
    - "Tee ne taivaan linnut. Ääniä ei edes tarvitse, kun lopuksi tulee kunnon äänet peliin."
282. ”Julkaise siihen peliin VAIN toi uintianimaatio. Elä vaa muuta mitää muuta koska claude kans työstää tonne ettei mitään hajoaa.”
    - Pelauslinkki v0.97.1 osoittaa versioon 492c0e2, jossa on v0.97.0 ja rintauintianimaatio. Kehityshaaran lintutyö 8e12f06 säilyy erikseen.
283. "Siinä harakkalintu. Samalle mallille voit varmaan antaa eri tekstuureja ja vähän twiikata sen kokoa ja mallia, että saat eri lintulajeja. Tehdään niin, että se lähtee aina pakoon, jos pelaaja tulee yhtään lähelle. Käytännössä ainoa tapa saada se hengiltä on ampua jousipyssyllä tai keihästää."
284. "Ja lintujen nimet ei tarvitse olla erikseen, esimerkiksi harakka. Kaikki niistä on vain nimellä lintu ja pudottaa höyheniä ja ehkä jotakin pientä lihaa."
    - "Julkaise." (v0.98.0)
285. "Hiiden kävely on aivan liian vikkelää, ja olisi mun mielestä hyvä, jos ne jossakin vaiheessa luovuttaisivat pelaajan seuraamisen, jos pelaaja pääsee tarpeeksi kauas niistä."
286. "Maahismobi. Tämä tulisi perusmäntymetsään ja aarnimetsään. Käytä kaikkia animaatioita, paitsi varastamista, kun ei ole varastettavaa. Tai itse asiassa: jos pelaaja pudottaa sen lähellä jonkun esineen, niin se kävisi nappaamassa sen mahdollisesti. Se on mättäänä, kunnes pelaaja on lähettyvillä, ja se astuu esiin. Maahinen on jekuttelija ja ärsyttäjä, ei varsinaisesti vihollinen. Kyllä se pientä vahinkoa tekee, kun viskoo käpyjä ja kepillänsä lyö silloin tällöin, mutta ei pahoja. Ideana on enemmänkin säikytellä ja tehdä ärsyttäviä jekkuja kuin vahingoittaa."
    - "Julkaise testattavaksi. Mutta Q-näppäimestä pudottaa, ja myöskin Minecraft-tyyliin, kun heittää inventorystä ulos (kuten teitkin). Pitäisikö maahisen kokoa skaalata ehkä kuitenkin hitusen suuremmaksi?" (v0.99.0)
287. "Maahisia spawnaa varmaan aika vähän, kun en löytänyt yhtäkään. Lisäksi hiisi vieläkin kävelee liian vikkelästi ja oudosti, ja sen kädet heiluvat tosi oudosti sivuille."
    - "Joo julkaise." (v0.99.1)
288. "Muistanko väärin vai oliko meillä jänismalli? Mikäli oli, niin pitäisikö niitä lisäillä niityille ja lehtoihin sekä satunnaisesti mäntymetsikköön (EI aarnimetsiin)?"
289. "Mää muuten tein jo Louhellekin mallin ja animaatiot. Joskus tulevaisuudessa, kun muut on valmiina, niin kartan ylhäälle tulee meren taakse Pohjola, täysluminen maaginen paikka. Siellä piilee pelin viimeinen boss Louhi." (ei tehdä vielä)
    - (louhi_kokko.glb) "Louhi jo valmiiksi pelin filuihin, vaikkei vielä tarvitakaan pitkiin aikoihin."
    - "Joo julkaise 0.99.2, ja mietin vain, että voisiko tuon ratkaista siten, että jäniksiä vain vähän suurentaisi." (suurennettiin, ruohon painuminen jäi lisäksi)
290. "Pitäisikö tehdä niin, että lihojakin olisi eri tyyppejä, eli esim. peurasta ja hirvestä saatava kunnon liha ja esim. jäniksestä ja linnusta saatavaa 'höttölihaa', joka ei ole niin hyvää ruokaa. Keksi itse paremmat nimet ja speksit niille."
    - "Hiukopala ei ole musta hyvä nimi, sen pitäisi olla enemmänkin joku -liha." (kokeiltu nimi Hentoliha: "Ei")
    - "Onko sille oikeasti virallista nimeä, tuolle lihatyypille? Vai olisiko tuo pelkkä LIHA ja tuo isompi liha RIISTAA?" (nimet: Liha / Paistettu liha ja Riistaliha / Riistapaisti)
291. "Fiksaas nopeasti nuijan animaatiot, koska se pitää vähän turhan ylhäältä sitä nuijaa, ja se animaatio, kun juostessa ottaa pois olalta, on jotenkin bugissa, kun se menee tosi nopeasti ja jotenkin pätkii. Seuraaviin haasteisiin sen jälkeen, maailman generointia uusiksi. Selitän sitten myöhemmin." (maailman generointi odottaa selitystä)
292. (kaksi luonnosta, `docs/luonnokset/`) "Pelimaailman eli Sarajan rakenne on tällainen, että ympärillä on avaruutta, ja maailma on litteä ympyrä siellä leijailemassa. Alhaalla se normi pelimaailma, ja ylhäällä on valtameri tursaineen, jonka yläpuolella on Pohjola. Siitä ei tarvitse vielä sun välittää. Biomeiden pitää generoitua loogisessa järjestyksessä: ei voi aarnimetsän keskellä olla randomisti lehtoa tai niittyä, vaan lehto ja niitty kulkevat käsi kädessä. Suot ja havumetsät kulkevat käsi kädessä. Vesistöt käy mihin vaan. Lehdot tykkää olla vesistöjen rannalla, niin tykkää usein suotkin. Biomien kokoja voi hieman pienentää. Alussa pelaaja syntyy aina niitylle, ja nollapisteen kohdalla on niittyä sen verran, että on pikkuinen safe zone."
293. "En tykkää noista tuntureista eikä niitä oikein tarvi, kun ei Suomessa tollasia ole paljonkaan. Ennemmin parempi olisi vaan sellainen pieni vaara / vähän koholla oleva alue, joka olisi vaikka aika kallioista ja siellä kasvaisi mäntyä, ja se pitäisi sisällään just noissa jyrkissä reunoissa vaan noita kallion seinämiä ja louhikkoja." (uusissa maailmoissa tunturin tilalla on vaara)
294. "Taas mennään kovasti asioiden edelle, kun ottaa huomioon että moni pelin perusasiakin on aivan kesken, mutta pitäisikö tehdä semmoinen tohon kalliobiomille, että jos on yhtään tollasta kallionseinämää, niin voisi joskus olla biomilla yks tai pari sellasta dungeonia, että sinne lähtisi kiemurtelemaan sinne kallion sisään semmoinen oikein alas, pimeä ja kostea tunnelisto, jonka layout generoituisi randomilla ja voisi olla pieni tai suuri variantti. Lisätään mobit ja aarteet myöhemmin, saadaan vaan kuntoon perusgeneraatio. Semmoinen pelottava luoladungeon." ("ja toi kun on valmis niin julkaise")
295. (Kuvakaappaus järvestä) "Onks toi järven vesi vähän ruman näköisesti toteutettu, saisko siitä nyt parempaa?"
296. (Kuvakaappaus kaatumisesta: "Cannot read properties of null (reading 'x')") "Vaarabiomilla kävi näin, ja olit oikeassa, nyt maahisia on liikaa. Palauta niiden spawnausarvot normaaliin. Ja olisko niin, että päivällä maahiset olis aika rareja, että yöllä ne syntyisi?"
297. "Ja vielä yksi huomio, että onko mustavalkoisuusefekti öisin vähän liian voimakas?"
298. "Ja voiko vielä esim. juoksu- ja hyppyanimaatioita hieman tviikata? Ne on tosi hyvin jo perusluonteeltaan ja näin, mutta pientä hiomista: tehdä animaatioista smoothimpia ja eläväisempiä, tämmöisiä pieniä asioita."
299. (Susi.zip) "Siinä on susi kuule metsiin (näitä eksyy öisin silloin tällöin niityillekin)."
300. "Tehään nyt niin, että se (susi) ei alustavasti droppaa mitään, vaan on vaan pelotteena / yöajan haasteena ja kiusana pelaajalle."
301. "Ja ne on usein 2-4 laumoissa, joskus ulvovat (täysikuun aikaan enemmän)."
302. "Korjaus, että ne (sudet) kyllä tulee aloitusniityllekin, että sentään jotakin haastetta. Ne vaan ei tee niin mahdottomasti damagea noi sudet, et ei oo mitään silleen pahoja vihuja. Julkaise sitten vaan."
303. "Nuijan lyömisanimaatiota voisi tehdä vähän nopeammaksi. Se on kyllä hyvä ja siinä toimii kohtalaisen hyvin toi kirveestä kopioitu huitomistyyli, mutta se sais olla vähän nopeampi, että se toimii combatissa oikeasti mukavasti. Sitten toinen asia on se, että jokaisella itemillä pitää olla oma blokkaus- ja lyömisanimaatio, mikä on vähän kova työ mutta pakko tehdä. Lähetään nyt siitä samasta nuijasta: se pitää kaksin käsin sitä silleen poikittain siinä edessä ja pyrkii blokkaamaan sillä."
304. "Eikös toi pidä tota vasaraa ehkä hieman liian ylhäältä kiinni, ja se vasaralla lyömisanimaatio on kyllä liian nopea, kun sitä hädin tuskin huomaa."
305. "Ja ootko varma, ettei susien askeleet ole inasen liian vikkelät?"
306. "Ja yksi juttu vielä, että kun pelaajalla on työkalu kädessä, niin ei voi tulla idle-animaatiota, koska muutenhan se menee se työkalu kehosta läpi, eli se voi tulla vain tyhjin käsin (a.k.a. silloin kun ei ole työkalua)."
307. (virhekuva: drawImage, canvas width or height of 0) "Kävi kun koitin syödä, jokin yhteys vai randomilla?"
308. "Vielä muutama bugfixi & optimointi: kalliokivissä on collisionit aika perseellään, joistain kivistä pääsee läpi, ja joissain on liian suuret hitboxit. Sitten niistä kasvaa läpi puita usein. Sitten toi peli jälleen kerran lagii aika paljon, niin ajakko pienet testit ja katsot mikä tota hidastaa ja sen jälkeen optimoit."
309. "Okei, seuraavaksi: olisko semmonen soihdulle, että kun sillä lyö mobia niin se mobi syttyy tuleen ja menee paniikkiin, ja sitten mitä tulee itse soihtuun, niin oma lyömisanimaatio ja blokkaus. Blokkaus ei voi olla sellanen mikä on naamaa lähellä, ettei hairase tukkaan ne liekit, mutta joku sellanen että se vähän koittais lyödä sitä soihtua siihen eteen esteeksi. Mitä tulee lyöntiin, niin vähän sellanen huitominen / paukuttaminen sillä soihdulla vaan sitä vihua, kun kerran eihän soihtu mikään ase ole, niin se ukko vaan koittas paukuttaa parhaansa mukaan mobeja sillä kun lyö."
310. "Tee nuotioon että välillä lentää pieniä kekäleitä, ja liekkiä realistisemmaksi, toi ei vakuuta."
311. "Kun mää katon tuota lyömisanimaatiota, ni huomaan et se käsi vääntyy jällee suht luonnottomasti."
312. "Joo julkaise vaan, ja sitten seuraava etappi voisi olla, että miten hahmo blokkaa kirves kädessä?" (0.101.1 julkaistu)
313. "Paikallaan ku kombottaa tolla torchilla, ni se animaatio sillee välissä tökkii, ja ku se puolustautuu ni tykkään kyl et se vähän liikkuu se soihtu, mut toi on ärsyttävä ku se jotenki tökkii sitä."
314. "Okei, olisiko jopa uus itemi, eli kivestä tehtävä metsästyspuukko, jolla vaan pystyy (ainaki nyt alkuun) nylkeä elukoita? Eli pelin alussa pitää elää marjoilla ennen ku saa sen kivipuukon, ja toki se toimii aseenakin ja nopeena sellasena, mut pääfunktio on eläinten nylkeminen. Itse asiassa nylkemiseenkin tarvittais kunnon animaatio."
315. "Btw nuijalla lyönti nyt jo hieman turhan nopea, hidasta aivan pikkuisen."
316. "Näyttäs vähä gifin perusteella että jänistä nyljettäessä käsi menis toisen läpi, fiksaa pikasesti."
317. "Julkase" (0.101.2 julkaistu)
318. "No kyl sää voisit tehä nyt kokonaan uuden vaikka iskun tolle nuijalle, ku toi kirveen isku mikä otettiin ni ei oikein pelaa noilla nopeuksilla..."
319. "Jäniksen hypyt ja liikkeet on aivan liian nopeita."
320. "Miksei devtooleista saa spawnattuu jänistä?"
321. "Soihdun kuvake hotbarissa on jostain syystä tosi pieni yhtäkkii."
322. "Voisko hiiden liikkeitä saaha vielä pikkasen 'raskaammiksi', ku neki on tosi vikkeliä jotenkin?"
323. "Ku oot tehny muutokset ni julkaise. Seuraava asia tiedossa jo: tohon peliin pitää tehä oikeesti fiksu combat system jossa on järkeä, esim combottamisen määrää sais vähä nerffata, koska tossa pystyy combottaa aivan liian paljon putkeen. Kysele vähä multa sitte mielipiteitä ja anna ehotuksia." (0.101.3 julkaistu)
324. "Musta kombottamisen pitäs syödä paljon staminaa, ja tos on ideaa et ku lyö huti ni kombo menee pilalle, jolloin on lyhyt hetki milloin pelaaja vähä 'horjahtaa' tms ja ei voi heti lyödä."
325. "Joo on järkeä mitä sanot noissa asioissa, kaikki on hyviä. Eli hiisille enemmän hp:ta (melkein kaikilla mobeilla sitä vois vähäsen nostaa, se on aika matala) ja sitten parry-mekanismi ja näin."
326. "No tarviiko mobien horjua iskuista ollenkaan, eikös se parry-blokkaus riittäis?"
327. "Joo julkaise. Ja uusi asia: olis kyllä paljon tehtävää, mutta havaitsetko tästä pelistä tähän asti jotain puutteita tai typeriä epäloogisuuksia, tai sitten jotain mikä vaatisi parantelua ja huomioita?" (0.101.4 julkaistu)
328. "Tää oli hieman turha kysymys, koska lähes kaikki noista on vielä kesken: tällä hetkellä on tehty ehkä alle 10 % siitä, mitä haluan 1.0:aan. No. 1 on bugi, sen voisit korjata, muut ratkeaa myöhemmin. Tosin kohta 4 ja 5 voisi kaivata huomiota jo nyt." (hiidet seinien läpi; keihäs; sade ja nuotio)
329. "Aseissa ja työkaluissa vältän Minecraft-tyyliä, että joka materiaalitasolla on samat hakut, miekat ja kirveet. Pyrin siihen, että niitä on pelin eri vaiheissa paljon erilaisia ja eri käyttötarkoituksiin. Projektivaiheessa ne voi silti sijoitella tiereille: puu ja kivi tier 1, kvartsi tier 2 ja niin edelleen."
330. "Joo julkaise, ja uusia esineitä tarvittaisiin vielä tier 1:een. Olisko vaikka puukilpi, kivinen lapio, kivikuokka ja puinen miekka. Lapio ja kuokka eivät vielä tee mitään, niille lyödään myöhemmin funktiot. Tee noille kaikille hyvät mallit, esineet ja speksit." (0.101.5 julkaistu)
331. "Pitäisikö sun tehdä kaikille uusille aseille ja työkaluille lyömis- ja puolustusanimaatiot, EI TARVI LAPIOLLE JA KUOKALLE, ja kilven saa vasempaan käteen painamalla F tai inventoryssä hiiren oikeasta equipattua. Myös soihdun saa vasempaan käteen."
332. "Mitkä työkaluista jäi uupumaan oma blokkaus tai lyönti, vasaraa ei lasketa?" (keihäs, sarvihakku ja jousi kokonaan, kirveet osittain) "Tee kaikki noi, ja hakku tarvii sen kiven louhinta-animaationkin, eli sen hitaan olan takaa louhimisen."
333. "Lisää ominaisuuksia: haluaisin, että kaikilla aseilla olisi 3 tai 4 kpl jotain universaalia benchmarkkia, esimerkkinä vaikka vahinko, nopeus tms., ja sitten olisi yksi sellainen jokaisen aseen oma bonus tai valttikortti, esim. taaksepäinisku +7."
334. "Sarvihakulla louhiminen ja jousella ampumine ni kädet iha bugissa."
335. "Ja sun pitää ymmärtää toi, että vain aseilla on noi valtit ja ominaisuudet, työkaluilla ei. Niillä on taas sitten eri; speksit voisi olla vaikka tehokkuus, kestävyys, ja valtit voisi olla vaikka tyyliin 'puree halkopuuhun'."
336. "Olisiko vielä tier 1:een toinen kilpi, sellainen tornin mallinen, vähän koristeellisempi ihan vaan huumorilla. Se olisi vaikka koristeltu hirvensarvin ja siihen tarvitsisi niitä. Hirvensarvikilpi olisi sellainen hyvä alkupelin kilpi, minkä voi aika heti tehdä."
337. "Mun mielestä pois tuo hirven piirretty läsi, ja siihen tilalle sillee, että se olisi aika tuffin näköinen: ne sarvet olisi jotenkin vaikka ristissä siinä kilven edessä ottamassa iskun vastaan."
338. "Ehkä noita sarvia voisi muokata vähän epäsymmetrisiksi, ettei kumpikin ole vain toistensa peilikuva."
339. "Tehdään pikku twiikki: pudottaako hirvi tai kauris joka kerta sarvensa? Mikäli pudottaa, niin sen pitää tehdä sitä aika epätavallisesti, että niissä luutyökaluissa olisi oikeasti jotakin hankalaa."
340. "Olisko vaikka 38 % todennäköisyys, että putoaa sarvet (ihan hatusta vedetty)."
341. "Kaikki tekstit (pelissä, itemien kuvaukset, rakennusvalikko, achievementit, mutta ei mitään menua): korjaa ne vähemmän AI-maisiksi, suht arkimaisiksi ja lyhyiksi ja ytimekkäiksi. Ne ovat tällä hetkellä jotenkin niin AI-tyypillisiä."
342. (Edelliset tekstit olivat liian töksähteleviä.) "Ei tommosia tekstejä. Tyyli muutamalla esimerkillä: sarvet: 'Hirven lujat ja komeat sarvet. Voidaan veistää työkaluiksi.' Puu: 'Puuta rakentamiseen ja työkaluihin.' Lakka: 'Suon kultaa.' Mustikat: 'Maukkaita metsämarjoja, jotka tahraavat tehokkaasti vaatteet.' Nuija: 'Alkeellinen mutta ajaton ase.' Kivikirves: 'Ei mikään laadukkain työkalu, mutta ajaa asiansa.' Sarvihakku: 'Hirven komeat sarvet kepin päässä. Tämä hakku halkaisee kovemmatkin kivet.' Suuntaa antavia, voi muokkailla." Ja: "Variaatiota teksteihin!"
343. "Voisiko saavutukset olla sellaisia totisempia, että ne eivät ole niin hauskoja vaan aika totisia. Sitten julkaisu." (0.101.6 julkaistu)
344. "Edistyneet reseptit craftataan vasta työpöydällä. Käsin inventoryssä voidaan tehdä vain simppeleitä asioita, näistä esimerkkeinä nuija, vasara, kivikirves, puumiekka, jousipyssy, nuolet ja tuohiastia. Muut tehdään työpöydällä."
345. "Puukko ja soihtu pitää kyetä tekemään käsin. Sitten parit äänet: lyöntiääniä, jotka kuuluvat aina, kun osuu johonkin nyrkein. Toisessa on vielä yli 20 sekuntia erilaisia variantteja, ja voit itsekin muokkailla ääniä, niin saadaan vielä enemmän variantteja tarpeen vaatiessa." (Tiedostot tulivat seuraavassa viestissä.)
346. "Tässä äänet": Dragon Studio, Simple Whoosh (382724) ja storegraphic, Punch Sound (310523).
347. "Hyvän kuuloinen. Laita sitä viuhahdusta hieman hiljaisemmalle ja julkaise." (0.101.7 julkaistu)
348. "Nuijalla ja soihdulla tms. työkaluilla lyönti on turhankin hidasta, combat on suorastaan vaikeaa. Pelaaja ärsyttävästi astuu silloin eteenpäin; se voi laittaa toisen jalan eteen tueksi, mutta ei astua eteenpäin. Viuhahdus on vieläkin liian kovalla, se saa olla aika pieni. Ylipäätään iskun äänet vähän pienemmälle, ne vievät aivan liikaa huomiota. Jänikset menevät vieläkin aivan liian vikkelästi, ja juoksu ja hyppy ovat ihan typerän näköisiä. Puukilvess…" (viesti katkesi, kilvestä kysytty)
349. (Kuva puukilven takapuolelta.) "Puukilvessä levossa käsi menee sen läpi. Toisekseen, mitä järkeä on painaa F:ää tai laittaa se toiseen käteen, kun se on jo valmiiksi vasemmassa? Se on oikeassa niin kauan, kunnes toisin päätetään. Kädet ovat kilvessä oudosti, ja alhaalla olevan käden sormet ovat solmussa. Vasaralla lyömisen animaatio saisi olla nopeampi, mutta ei kauhean nopea. Puukon kanssa sama: ukko astelee ärsyttävästi eteenpäin ja sormet ovat solmussa. Käy läpi kaikkien esineiden pitoasennot ja tarkista, ettei hahmo kävele itsestään eteenpäin ja etteivät sormet ole solmussa."
350. "Keihäsanimaatiossa käsi taipuu oudosti. Sama jousipyssyssä, ja lisäksi käsi menee ukon pään läpi. Hakun animaatio on ihan bugissa."
351. "Kun hakkaa puuta kirveellä, on typerää, että ukko aina animaatioiden välissä pysähtyy tumput suoriksi ja sitten taas jatkaa."
352. "Mustavalkoisuus on yöllä edelleen liian rajua."
353. "En ole oikein tyytyväinen aseiden ja työkalujen animaatioihin, niin käy ne kaikki läpi, korjaa tarvittaessa ja tee niistä havainnot. Animaatiot ovat liian hitaita ja kömpelöitä, mutta ne eivät saa olla sellaisia typeriä, liian nopeita. Monessa sormet ja kädet menevät asioista läpi, korjaa ne."
354. "Julkaise. En jaksa nyt testata, mutta tee huvikseen sen jälkeen laadukas 3D-malli työpöydälle." (0.101.8 julkaistu)
355. "Tee uusi malli myös arkulle."
356. (Kirstun ensimmäisestä mallista.) "Onko tuo vähän ruma, voisiko olla laadukkaampi?"
357. "Voisitko tehdä nuotionkin paremmaksi, ja niin että kun lihan laittaa paistumaan, nuotion vierestä maasta tulee pieni tökätty keppi tai
     tikku, jonka päässä liha sitten roikkuu."
358. "Joo julkaise vaan. Seuraavaksi otat asiaksesi kunnollisen asetusmenun peliin. Sellainen oikeasti hyödyllinen: grafiikkapresetit,
     kontrollien muuttaminen, äänisettingsit yms. Oikeasti hyvä, ettei ole aivan köppänen." (0.101.9 julkaistu.)
359. "Korvaa 'huippu'-asetus nimellä 'ultra'." (grafiikan ylin taso)
360. "Mobiilia ei tarvitse enää ottaa huomioon, ei jaksa sitä." Uudet asiat tehdään ja testataan vain tietokoneelle.
361. "Julkaise joo." (asetusvalikko, 0.102.0)
362. "Voisitko ottaa pelin sisältä uudet menukuvat, ettei tarvitse käyttää tuota AI-sloppia? Jotain tuollaisia cinemaattisia, ja rakenna vaikka
     sellaisia 3D-scenejä, että ne ovat näyttäviä. Valikko on vasemmalla puolella, eli kaikki "actioni" kannattaa painottaa oikealle."
363. "Tuo menukuva tosin on hyvä, ehkei sitä kannata (vielä) korvata." = latausruudun suokuva,
     joka jää. Kaikki viisi päävalikon kuvaa korvataan.
364. "Pystyykö studiossa manipuloimaan peliä niin, että piirtoetäisyys olisi kauemmaksi, ettei horisontti tökkää? Ei kai se haittaa,
     vaikka peli hidastuisi, kun se on vain studio?" = noin 900 m, vain studiossa.
365. "Voisiko päävalikon käyttöliittymääkin modernisoida? Pidän kyllä tuosta fontista, ja hennon pixel art -viehätyksen tulee säilyä, mutta muuten
     voisiko tehdä hienommaksi? Tällä hetkellä se on aika tyhjä, eivätkä kultaiset koristeet nyt oikein sovi. Pistä taas parastasi." Mukana tarkka ohje:
     React ja Tailwind CSS; muinaissuomalainen ja Valheim-henkinen tunnelma, mutta moderni ja ilmava; ei pyöristettyjä kortteja, kiiltäviä nappeja,
     liukuvärejä, neonia, kivitauluja, geneerisiä fontteja eikä emojeja; värit #0D110E, #141A16, #E6E1D6, #7D857C, #D94E28 ja #5E8C8A; Cinzel ja
     JetBrains Mono; 16 x 16 tai 24 x 24 pikselin yksiväriset SVG-ikonit; 1 px hiusviivat ja salmiakki; muutama leijuva hiillospikseli; kohdat Jatka
     matkaa, Uusi tarina, Loitsut ja taidot, Asetukset ja Poistu; valittuna luunvalkoinen teksti, punamultainen nuoli ja 1 px viiva ilman
     häivytyksiä; nuolinäppäimet, W/S, Enter ja Esc, jotka merkitään alareunaan.
366. "Älä piittaa noista mun pitkistä tekoälyprompteista, vaan tee miten teet, kunhan säilytät vähän sitä pixel artia ja fontit. Haluaisin, että
     valikossa näkisi läpi koko ajan. Että teet oikeasti nyt laadukkaan, AAA-studiomaisen valikon: laadukas, moderni mutta kuitenkin kotoisa.
     Täydellinen modernin funktionalismin ja pikselisen kotoisuuden fuusio. Tuo tämänhetkinen on liian sekava." = ohjeen 365 pitkä määrittely
     (React, värit, fontit, viivat, savu, sivun Loitsut ja taidot) ei enää päde. Fontit ovat Cinzel ja EB Garamond, ja logo jää.
367. "Vielä vähän sekava tuo menu, huomaan että kaikki tekstit ei ole linjassa ja jotkut jutut on vielä sekavaa. Parantele" = jokainen näkymä
     alkaa samalta vasemmalta linjalta, sarakkeet ovat samoissa kohdissa ja alarivi on aina samalla korkeudella.
368. "Ja muutenkin nyt on sellainen ongelma, että pelin sisäiset UI:t ei taida olla oikein linjassa tuon menun ulkoasun kanssa" = reppu, kirstu,
     taidot, löydöt, seidat, rakennusvalikko, kartta, vihjeet, riimu, saavutus, kuolema ja voitto samoilla linjoilla, fonteilla ja väreillä kuin
     päävalikko. Elinvoima- ja kestävyyspalkit sekä kartan piirros pysyvät ennallaan (aiemmat ohjeet).
369. "Eläs tee läpinäkyvää tohon peliin, tykkään että tumma pohja. Voisko se tumma pohja tosin olla hieman läpikuultava, ja jotakin pieniä himmeitä
     kuvioita / taidetta siinä pohjassa? (Korkearesoluutioisenpuoleista pixel taidetta toki)" = koskee repun kaltaisia pelin näkymiä. Päävalikko
     pysyy läpinäkyvänä (ohje 366).
370. "Keskellä missä pelaaja on ni pitää olla läpinäkyvää ja katso, toi on ehkä hieman liian läpikuultava vielä" = hahmon kohdalla näkyy
     pelimaailma, ja tumma pohja on lähes peittävä.
371. "Ja ei ehkä noita kuvia tonne taustalle, vaan jotakin kuvioita tai symboleja tms" = ei maisemakuvaa pohjaan.
372. "Ei, tuo on ruma. Pitää kehitellä jotaki muuta. Koitas ideoida" = koko ruudun pohja symbolikuviolla hylättiin.
373. "Palataan siihen alkuperäseen inventoryyn mikä oli ennen näitä läpinäkyvyyksiä, se oli hyvä se tumma pohja. Aletaan sitä jalostamaan" =
     lähtökohta on version 0.102.0 reppu: tummat paneelit reunoilla ja hahmo keskellä pelimaailmassa.
374. "Mut voisko esim justiin noihin punaisiin valmista ja rakenna yms nappeihin tehä nuo napit vähäsen pikselimäisiksi" = napit ovat
     pikselipiirrettyjä puulautoja.
375. "otetaan tervattu lauta" = paneelien pinta on tervattua lautaa kaikissa pelin näkymissä.
376. "joo julkaise, ja korjaa sitten ne seitakivien riimut ja tekijöihin tulee vain kspktechgames ja tee niin että achievementit on pimennossa ja
     sellainen pixelart lukkoikoni päällä ennen kuin ne avaa ja unlockaa" = 0.103.0 julkaistaan. Sen jälkeen seitojen riimut näkyviin, Tekijät-
     sivulle pelin tekijäksi vain KSPKtechGames, ja avaamattomat saavutukset pimeinä lukon takana.
377. "joo julkaise 0.103.1 ja päivitä samalla githack linkki. Mutta samaan updateen vielä poista tuo liekki noista menun napeista. En tykkää
     siitä" = valikoissa ei ole liekkiä valitun kohdan vieressä. 0.103.1 julkaistaan.
378. "Laittoiko claude sinne github repoon sen sen tekemän alkuanimaation … voitko korvata ton alun saraja-näytön sillä että se alkuanimaatio
     joka kerta olis siinä alussa ja saa skipattuu sitten vaikka hiirellä" = 3D-intro (1 min 18 s) käynnistysruudun tilalle joka käynnistyksellä.
     Käyttäjä lähetti videon itse (`assets/video/alkuanimaatio.mp4`).
379. "joo julkaise 0.104.0" = alkuanimaatio julkaistaan.
380. "Teeppäs rakennelmille kunnon malleja, ensiksi sellane perus puupylväs/parru, joka voisi näyttää vaan lähinnä hieman kierolta ja puukolla
     kuoritulta maahan tökätyltä tukipylväältä. Ei sellane mikää heavy duty todellakaan, mut ei ny mikään risukaan. Sellane perus vähä
     heikohkokuntoinen ohuemmanpuoleisen puun runko" = rakennuspalat saavat uudet mallit yksi kerrallaan, tukipylväs ensin.
    - "Nyt on jo liian kiero..." = taipuma vain aavistus.
    - "Ja ei mitää multakekoa maahan, pelkkä rakennuspylväs et niitä voi kasata päällrtyztenkin halutessaa" = ei multaa eikä kiviä tyvelle, ja
      pylväät sopivat päällekkäin.
381. "Ja rakennusvalikkoo ei tommosta huonoa pixelartia vaan oikea kuva siitä!" = rakennusvalikon kuvat tulevat suoraan malleista.
    - "Eikä tarvi olla tollane 3d välttis että voi olla vaan edestäpäinkin vaa kuvattu" = palat kuvataan suoraan edestä.
    - "Ja muista että näkymää voi togglettaa 3d/2d! Ja sitten vaiha kirstun nimeksi arkku" = kytkin jää: 2D on kuva edestä ja 3D vinosti.
382. "tee sitten se orsi ja tee vaikka portaat kans."
    - "Älä tee noista portaista noin saman näkösiä ku ne jot3nki näyttää noilta parruilta liikaa eikä erotu. Vähä persoonallinen vaikka
      materiaali dama" = jokaisella rakennuspalalla on oma muotonsa ja ilmeensä, vaikka materiaali on sama.
383. "Ei saa olla nuita "telineitä", koska mites ku tehää vaiikka yläkertaan rappuset ja noita pinotaa ylöspäi ni sehä ei toimi yhtää. ja tee sitten
     se lankkulattia myös." = rakennuspalat pitää voida pinota ja jatkaa: ei jalkoja, jotka estävät sen.
384. "Ja parruista ja osista pitää kans tehä lyhyempi versio, eli jos nyt oli kai 2m ni myös 1m versio pitää löytyy"
385. "Ja pitäskö seuraavaksi mennä taas hieman asioiden edelle ja tehä ne puiden mädäntymiset. Eli keksit jonkun hyvän keston mite kauan ne kestää
     ennenku alkavat lahoamaan. Eli ne kuluu aika hitaasti sisällä / suojassa, mutta taivasalla ne kuluu nopeemmin. Olisko erilaisia märäntymis
     stageja vaikkapa 3 tai 4. Ne menee vaikka ruskeammiksi kokoajan ja rakenne alkaa vääntyä kieroon ja halkeila tai en tiiä keksi ite"
386. "Ja justii vaikka kova sadehan kiihdyttää lahoamista"
387. "Katso kuitenki ettei lahoo liian nopeasti koska ota huomioon että alkupelissä ei vielä tule sit sitä tervausmahdollisuutta, niin ettei
     kumminkaan ole sellasta että se alkupelin talo lahoaa käsiin 2 päivässä"
388. "Ei ihan noin mutkalle ku toi on jo epärealistinen ja toisekseen ton lattian pitäs aina oletuksena mennä/snäpätä siten tohon
     parrurakenteesee, että se ei niinku ole siinä "päällä" vaan se lattiapala uppoaa siihen kehikkoon jos ymmärrät mitä meinaa"
389. "Okei ehkä vois mädäntyä kyl hieman nopeampaa tahtia. Tee kivilattialle ja puuseinällekin omat mallit nyt."
390. "Ei, tuo on nyt hirsiseinä, eikä perus puuseinä. Säästä toi hirrelle" = hirsimalli kuuluu Honkahirsiseinälle, perusseinä on lautaa.
391. Kolme ääntä: "yksi vasarointi (leikkaat ja nopeutat tarvittaessa niin et kuuluu aiva pari paukutusta ku rakentaa jotaki) ja sitten kaksi
     vähä eri varianttia puun hajoamisesta mitkä siis kuuluu silloin kun purkaa rakennuksen"
392. "Olisiko hirsiseiniin vähä twiikkejä että voisko hirret olla hieman tukevampia ja jotenki oikee enemmä sellasta järeän sydänpuun näköistö"
393. "Ei tehä mitää hirsijuttuja vielä mutta voit tehä vaikka kaiken muun" (hirsiseinästä: "aikas ruma vielä mutta ei välitetä siitä")
394. "Voiko sängyssä edes olla hieman eri väriä ku tuo on nii typerää että jokainen palanen näyttää aivan täysin samakta"
395. "Ikkunassa ei saa olla lasia kun sitä ei vielä tossa vaiheessa peliä ole, joten ehkä olisi parasta ja loogisinta että tota ristiäkään ei olis akkunassa"
396. "Ja riukuaidassa vähä liikaa seipäitä, olisko 3 tai 4 viistossa per tommonen väli" = neljä vinoa riukua väliä kohti
397. "Haluan että toi ovi on niinku vaan pelkästään ovi joka on koko yhden seinäpalan kokoinen"
398. "Mite toi ovi ratkastas nyt ku se on nyt taas liian isokokone" = metrin levyinen ovi
399. "Mut entä sitten kun on vaikka hirsiseinä ja sit laittaa oven ja siinä onki normipuu seinää?" = ovessa ei ole seinää mukana, viereen tulee talon omaa seinää
400. "joo tee ovi noin ja korjaa samalla akkuna" = akkuna tehdään viereisen seinän aineesta
401. "joo julkaise 0.105.0 ja sitte mitäs tehtäisiin sen jälkee"
402. "Tommonen haamu joka tulee kun ei ole nukkunut 3 yöhön. Menee puunlatvustoja ja välillä maata pitkin. Ton voisi jo laittaa peliin, mut suunnitelma olis myöhemmin että se tulisi peliin vasta kun pelaaja on tappanut ekan bossin tai tietyn tuntimäärän peliä. Mutta se pitää kehitellä myöhemmi" (valvottaja.glb)
403. "julkaise" = versio 0.106.0 (valvottaja ja nukkuminen)
404. (kuva päävalikosta merkintöineen) "kuva kertoo kaiken, liian tyhjä ja aivan liian orpo ja ilmava tuo menu" = logo ja valikon rivit suuremmaksi, kuvan teksti kunnolla oikeaan ylänurkkaan, versio alemmas nurkkaan
405. "en halua, että tossa lukee "lisää työpöydällä". en myöskään halua että itemeitten alla lukee mitä niistä saa tehtyä, ei spoilata"
406. (kaksi paperiääntä) "harmi kun nuo on nii pitkii ja äänekkäitä, mut saisitko mitenkää parsittua noita niin et kuuluis sellane mukava paperin avaus ääni kun avaa kartan? nistä voisi olla muutama eri variantti ettei joka kerta olis sama"
407. (ovenääni) "oven avaus & sulku. Jos pystyt ni tästäkin voi tehdä muutaman eri variantin"
408. "mun mielestä craftaamisen äänet ei oikeen kuulu" = valmistuksen äänet kovemmalle
409. "julkase, ja sen jälkee katsot saisitko menun ja UI klikkausääniksi jotaki muokkausta tosta hover- äänestä, koska täl hetkel ei ole mukavaa se että klikkaaminen ja hoveraaminen pitää aivan erilaista ääntä"
410. "ei musta pitäs olla vaa siitä hover äänestä esim matalampi versio, yksi ääni vaan"
411. "ok julkaise ja samalla tee muutos että arkussa ei ole enää yhtä suurta nappulaa että ota kaikki vaan jossaki nurkassa on että ota kaikki pienempi nappula"
412. "Oven pitää avautua kumpaankin suuntaan riippuen siitä mistä suunnasta se avataan ulkoa vai sisältä ja de tarvii collisionit"
413. "seinät ei snäppää parrujen välitilaan kuten lattia, sitten julkaise"
414. "hirsiseinää ei tarvi mutta kiviseinä olis kiva jos parrut peittäs sen" = kiviseinä parrujen välissä ohuemmaksi
415. (kuva päävalikosta leveällä näytöllä) "sillä voi toki olla aikas suuri vaikutus, kun mul on aika leveä näyttö mutta voisiko logo ja tekstit olla ihan vähä enemmä keskellä? ja mulla ainakin tos tyhjää tilaa vähä liikaaki, en tiiä 1080p perus näytöstä, mut voisko siihen saaha jonku ikkunan missä vaihtelis vaikka päivityslogit ja jotkut "blogikirjoitukset" / ilmotukset"
416. (kolme syömisääntä) "lyhennä noita ääniä vähä ku moni on liika piktiä. voi syödä kun on hotbarista valittuna ruoka ja painaa f, tai sitte inventoryssä hoveraamalla ruoan päälle ja F. tässä sellainen epätavallisuus, että joka tyyppisellä ruoalla eri mässytysääni" = marjoille eating berries, lihalle eating meat, sipsiäänestä vain ensimmäinen puraisu talteen
417. "kirveellä puunhakkausanimaatiota (ja pvp animaatiota) sais kyl vähä taas hidastaa"
418. (kuva puumiekan torjunnasta) "edelleen esim miekassa sormet aikas hämärästi"
419. "Julkaise vaan mutta tuo uutisikkuna ei kyl voi olla tossa, katso vielä löydätkö sille fiksuu paikkaa vai joutuuko se kätkeä menuihin"
420. (kuva päävalikosta 1080p-näytöllä) "nyt perus 1080p näytöllä tekstit onki jo melkee liian suuria, kuinkas ratkaisis"
421. (kuva kilvestä oikeassa kädessä) "ukon käsi pitelee kilpee suht erikoisesti"
422. "Mää haluaisin että sää nyt oikee kertoisit ja tekisit suunnitelman tollasesta suuresta pvp päivityksestä ja miten noi taistelumrkaniikat toimii, animaatiot on sillee suht ok mutta taisteleminen on tällä hetkellä pelissä tosi kankeaa eikä mitenkää helpooo tai mukavaa. Mikähän mättää, laiskat animaatiot ja usein tosi vikkelät mobit?"
423. "joo sopii, aloita ohjauksesta ja kestävyydestä"
424. (kolme murinaääntä) "hiidelle vähäse rauhallisia idle ääniä voit itsekin tehä lisää variantteja. noh sivuraiteille lähti tämäki mut siis julkase ja laita vaik nää äänet ja jatka vaiheeseen 2 seruaavaks"
425. "joo julkaise 0.109.0 ja jatka osuman tuntuun"
426. "se on edellee nii typerää että nytkin pystyn oikeestaan kombottamaa hiiden ja suden hengiltä vaan pitämällä hiiren vasenta pohjassa... pelaanks mä varmasti oikeaa versiota koska nyt tuntuu siltä että ei combatis ole MITÄÄ haastetta..."
427. "no tuota pitöskö tehä viimeinen vaihekin tuosta combat updatesta ja sitte vaa niinku julkasu ja mää testin"
428. "ja btw tossa kartan alla vois lukee vaan biomi ja päivä ei tota aikaa. Ja laita ne sillai siististi"
429. "mut miks nyt jotenki tulee taas jopa sellainen fiilis että stamina riittää niin vähän että heti kuolee, pelin pvp siis menossa jo oikeeseen suuntaa mut joku kaipaa buffin vielä. Kilpi? ainaki se on hämärä ku siitä ei saa minkäänlaista feedbackia että se tärähtäisi ja että vihu lentäis vaikka pikkase taaksepäin siitä tai horjahtais parrysta."
430. "toine minkä huomaan ni kun kilven laittaa eteenpäi ja aattelee astua kauemmaksi ni ukko kääntyy!! todella ärsyttvä! eli tuo pitää jotenki muuttaa et se kävelysuunta sillee seuraa kameraakin eikä vaa näppäimiä"
431. (ovinauhoite) "chest avaus ja sulku äänet tähä väliin"
432. (kaksi risuääntä) "siinä on äänet kun ottaa risun maasta"
433. (kaksi kiviääntä) "siinä maasta kivenmurikan noukkimisäänet"
434. (kaksi ulvontaa) "susien ulvontaa"
435. (kaksi haukuntaa) "suden haukkuminen, joskus voi olla muuten vaa mut usein ku havaitsee pelaajan tai pelkää"
436. (kaksi murinakoostetta) "siino sitte pitkät compilationit susien tollasta murinaa ja tuotaha se pitää agressiivisena"
437. "en tykkää miten ku asioilla kombottaa ni sitte ne animaatiot ei sillee looppaa kunnolla ni ne jalat hytkyy sillai rumasti kun se animaatio alkaa aina alusta saakka"
438. (kaksi ruohikkoaskelta) "siinä on äänet ruohikolla kävelyyn"
439. (kolme rapinaa) "ja siinä kun kävelee vaikka puskan tai kaislikon, oksien yms läpi ni tollasta rapinaa"
440. (syvän veden askeleet) "siinä on ku kahlataa vedessä"
441. (matalan veden askeleet) "siinä matalassa vedessä "roiskuvat" askeleet ne blendaa smoothisti ku menee syvemmälle!!"
442. (muta ja suo) "siinä suobiomin kävelyääniä"
443. "Julkase" (0.111.0)
444. "Nurtsilla kävelyn äänissä joku kuuluu kahteen kertaan ja suolla kuuluu joku ihmeen napsahdus. Ja jalan äänet muutenki liian kovalla nyt nuo häiritsee nu ne huutaa ku syötävä"
445. (kolme loiskahdusta) "Siinä on pari ääniefektiä kun hyppää veteen tai vedessä. Toi ensimmäinen on vähä voimakkaampi että ku oikee kunnolla vauhdilla hyppää veteen ni toi kuuluu"
446. "Päivitäs vaa, ja palataan combatin hiomiseen myöhemmin. Nyt en voi nimittäin sitä (taaskaan) kokeilla, ja aattelin että voisit laittaa ainakin sen rakentamisen kuntoon. Ne asiat ei snäppää ollenkaa oikeen, et esim lattioita ei saa mitenkää oikeaan samaan tasoon, ne ei käänny sillee oikee, ja rakennus ui eis aa pitää sisällään niitä snapping asetuksia vaan ne pitää olla pikanäppäimillä rakennettaessa tai avautuu omassa ikkunassansa. Ota selvää nyt ja suunnittele miten me overhaulattais tuokin toi rakennusmekaniikka pelaajaystävälliseksi ja niin että pelaajat voisi engineerata kunnolla. Ja yllätäs minut sillee, että olisko joku suht hauska ja hullu ominaisuus mikä voitas tehä tohon, vähä sillee tyylillä vedetään pidempi korsi verrattuna muihin täntyylisiin peleihin"
447. "Hmm tuo kieltämättä kuulostaa hyvältä tuo kävelevä talo, mut mä oon enemmänkin tällee vähä insinöörisieluna nii täpinöissäni kaikista noista vehkeistä mitkä mahdollistaisi tollasia minecragt redstone tyylisiä juttuja."
448. "joo sopii, aloita rakentamisen korjaamisesta ja jatka siitä koneisiin. Koneille oma kategoria,  itseasiassa ne vois järjestellä siellä rakennusvalikossa nyt sillai että rakennuspalat tsi mitkä lie, sitte olis kaikki tollaset niinku arkut, sängyt, nuotio, työstöpisteet, ja sit olis mekaniikka"
449. "Voitko parannella noita mekaniikkaosien malleja vähä. Mää nyt haluaisin että vaikka esim tuo puumateriaalin ulkonäkö ja väri voisi vähä vaihdella ku kaikki nuo näyttää nyt keskenään aivan samalta. Ylipäätään parantele vähän malleja"
450. "julakise"
451. "No tuo eicoo kiva et tuo runko tuossa systeemissä on koivua. No anyways tee mallit sitten kans hirsiparruille ja orsille"
452. "Voisko honkapylväät ja nuo osat olla oikeasti pyöreitä ja suhteellisen suoria ja toi hirsiseinäkin olla niinku oikee pyöreistä hirsistä pinotti"
453. "Okei mutta huomaan että ei toimi toi rakentaminen siinä mielessä vielä ollenkaan, että joskus seiniä laittaessa tulee collisionit vastaa että ei tarvis kyllä niitä olla sillee ollenkaa kuhan edessä ei ole itse pelaaja tai jokin muu mobi tai vaikka kivi tai puu mut sillee et käytännössä noita palikoita voi laittaa siten et niitä menee toistesa sisälle vähä"
454. "joo julkaise 0.112.1"
455. (neljä mp3-tiedostoa) "siinä on yksi uimisääni ja liuta erilaisia puulattialla kävely äänii"
456. "julkaise'" (0.112.2)
457. "määs koitan eka huvikseen pelata peliä rehellsiesti läpi niin pitkölle kuin voi ja arvioin tota"
458. "okei no eipä oikeen pääse alkuu ku jossei noita jotai havumetsiä lasketa ni puunrisujen löytäminen on aivan mahdotonmta"
459. "joo julkase mut kato että niitä risuja & kivenmorkuloita respawnaa sinne maastoon (mikäli ne ei ole pelaajan rakentaman alueen sisällä) etei ne lopu kesken"
460. "voisko hiisien tekemää damagea ihan hieman vähentää, ja niiden kantama on aika pitkä? suht haastava väistellä iskuja, ainadkin alkuopelissä?"
461. "ja kuivuminenhan  toki kiihtyy huomattavasti mitä likempänä olet nuorion tulta!"
462. "eiks jalopuun valmistus ole kyllä aika överi kallista ku miettii"
463. (kolme mp3-nauhaa) "sateen ääniä, voivat vaikka vähän muuttua sateen voimakkuuden mukaan."
464. "voisko niinku noi biomit hieman pehmeämmin blendata ja kartan alla ku näkkyy tuo että biomin nimi vaihtuu ni joku kiva pikkune fade siihe"
465. "onko peuroja koivulehdossa tai silloin tällöin niityillä? ei näy. ja toine ni hirviä vois olla koivulehdoissakin mutta vaa vähä harvemmin. ei tulis liian kovaa vaivaa tosta sarvien etsimisestyäö"
466. "onha hirven sarvien todnäk pudotusmäärä varmasti oikee? oon tappanut 2 ja kummaltakin sain sarvet. Ja lisäksi, voisiko ne hirvet sillee tehä joskus vähä typeriä mokia tai hidastua, ku toi hirvien peräs juokseminen staminan kanssa on tällä hetkellä semmone aika ikuinen ajojahti"
467. "ja improivaa vähä marjapuskia, etenki mustikat on aika rumia ja vadelmapuskat. Lisäksi ei se vadelma tai mustikka tai lakkapuska mihinkää häviä vaik ne marjat poimitaa, se jää vaan se puska marjoitta ennenku ne respawnaa siihen ne marjat tietyn ajan päästä!"
468. "lumpeenlehtiä voisi ihan pikkusen kans parannella et niissäkin olisi sitä pientä pixelartia vaikk tän hetkiset on jo aika sopivat henkeen"
469. "ja toi on hieman epäsiisti että ku on kivi tai risu maassa ni ei oo siinä ruohoa ollenkaa, voisiko se risun ja kiven malli olla ehkäpä hieman suurempi ja jos se leijuis sillee vähäse ettei sitä leijailua yläältä katottuna huomaa mut sen sitte spottaisi sen asian paremmin. ja voisi se ruoho vähäse lyhkäsempi olla mutta ei liikaa"
470. "tossa on nyt hankaluuksia jos on esimerkiksi työpöytä, ovi ja nuotio vieretysten että nuotioon ei saa oikee lisää puuta. Pitäskö olla nii et aina ku kahtoo jotaki käytettävää asiaa päin tai on tosi lähellä sitä ni vasta tulis se että käytä painamalla e"
471. (viisi mp3:ta) siinä vois olla lintujen "taustaääni" nuo kaksi ekaa ja sit nuo viimeiset lyhyemmät niitä itse lintumobien ääniä (nekin kuuluu kyl satunnaisesti tuolla tautalla) esim tuo crow tms ja tuo minuutin ääni on itse asiassa kuukkeli
472. (kaksi mp3:ta) siinä on kaksi harakkaa mut toisessa melkoisesti taustamelua joten pitänee vaimentaa
473. "ja esim tuo on tosi tyhmä että ku tuohiastia ei edes ole valittuna ni kokoaja vedessä huutaa että täytä tuohiastai vaikka olis vaa inventoryssäkin"
474. "4 tuohta + 2 puuta = 2 jalopuuta. niitä tehää tollee 2 erissä. ja voisko tehdä niin, että reseptit & rakennuspalikat avautuu sit' myöten kun materiaalit löytyy? muuten jotenki lukittuna rakennusmenustaki kaikki ja mysteerinä ennenkun löytyy, ja craftausmenuhan on tyhjä siihen asti kunnes poimii ekan kiven tai risun. Vois vaikka tulla jokin ilmoitus, että uusia reseptejä löydetty... sitte craftausmenussa ja rakennusmenussa niissä vois olla joku vihree täppä, huutomerkki tms niin kauan että niitä on kerran paineltu / "tarkasteltu""
475. "(kuva virheestä: Cannot read properties of undefined, toLowerCase) näin tuli ku otti vasaran yhesssä vaihessa"
476. "julkaise" (0.113.0)
477. "ehkä pidetään se hirven jaksaminen entisellää, pikku twiikki voisi vaan olla että mitä pitempään sitä ajaa takaa ni se alkaa sitte pikkuhiljaa vähä väsymään että pikkasen hidastuu meno sillä"
478. "sais kyl kuulua niitä harakan ja variksenki ääniä satunnaisesti taustalla"
479. "soihdun ku ottaa kätee ni peli kyllä tahtoo jäätyä, ja vielö sellane nopee kyssäri että ajaako toi väkipyörä sellaisen "kannattimen" asiaa? koska eiks se vaan käännä sitä narua ni ajattelin et jos vaikka haluaa vetää hieman pidemmän narulinjan ja tahtoo sitte vaikka parrun siihe väliin joka pitelee narua siinä ni pitäskö väkipyörä saada jotenkin sivuasentoonkin vai pitäskö olla jokin kannatinkoukku pikku kannakepyörällä? ja btw noiden mekansimien 2d kuvat on useassa silti se 3d kuva..."
480. "tuota nii taas sinä mielessä asioiden edelle että mitäs jotaki suht hauskasti övereitä tai insinöörimäisiä omianisuuksia pelii voisi tehö"
481. "olisko sellane ominaisuus että puun ku kaataa ni se oikeasti kaatuu ja siinä on fysiikat, sitte maahan ku se on kaatunu ni sitä vielä hakataan muutamaan kertaan että saa oikeesti ne puut. Se puu voi kaatua mihin tahansa, siino fysiikat, ja ku sitä ouuta hakkaa ni tulee oiekasti hakkaamisjälet"
482. "Korjaa vähäsen rakentamista pelissä ku huomaan nyt sen että ensinnäkin ei tarvitse olla valittuna vasarasta mitään rakennuspalaa että saa purettu, toisekseen miten toi ratkaistaisiin että pitäskö esim kameran olla rakennettaessa vähä pelaajan sivulla koska nyt ei nää rakennuspaloja mitä laittaa suoraan eteen ja se on mahdotonta se rakentaminen siihe"
483. "Voisko jäniksen silmiä vähä parantaa ku se on nii omituinen ku muute iha ok modelli mut silmät vaa mustat neliöt"
484. "Mitäs muuta peliin... olisko niin että jos olis cragtausmenussq, inventoryssä, arkussa... iha misdä vaan ikkunassa jokin löydetty esine ni ku painais jotakin näppäintä tai näppäinyhdistelmää (mikä se olis?) Ni pääsisi valikkoon missä olisi kaikkia toimintoja kuten vaikka joku inspectaamis toiminto. Että avautuisi oma ikkuna mistä voisi oikeen pyöritellä ja tarkastella niinku jossaki ammuskelupelissä nii asetta ja olis oikee sillee tuffisti joku sellane että näkyisi kaikki speksit ja bonukset siinä"
485. "Öö tuota niinnii nuo speksit on musta ehkä hieman hölmöt koska ne antaa ns. Liikaa tietoa ku kaikki nuo torjunta-ajat, otteet ja muut. Katsopas netistä mallia, miten yleensä peleissä nämä ratkaistaan, että mikä olisi hyvä määrä noita ti3toja ettei aivan kaikkea. Että mitä siinä annettaidi"
486. "okei julkaise ni testailen" (0.114.0)
487. "puille hieman enemmän kestävyyttä, esim kvartsikirveel menee kanto yhdellä klikillä paskaksi ni liian noea"
488. "ja paljonko kvartsia esiintyy tällä hetkellä, ettei se ole liian rarea? ja kvartsin ulkonäkö voisi olla parempi"
489. "Itemeiden nimet menee (ainakin mun leveällä näytöllä) pelatessa hotebarin sisälle osittain. Sitte en tykkää tosta että lattia tekee automaattisesti tollasia tukipilareita, se vaan tunnistaa kantavuuden jos se ottaa jostakin siihe maahan. Ja sitte ideoita,mitä kehittelisi noille seitakiville? Haluaisin pitää ne pelissä, ja ajattelisin että olis kiva et ne tulis bosseilta nuo voimat, mut sit taas ei haluaisi tehä sitä siksi että se olis jo liikaa valheimin kopiointia ku tämä on muutenki nii saman tyylinen. Ni haluaisin et ne olisi jotenki erillinen juttu, mut kuitenkin ehkä kytköksissä poroihin?"
490. "Vai esim joku rare dungeon mistä saisi voimia?"
491. "Tehää toi pia fiksaa vaa nukkuminen että ukko oikeesti pistää maata ja sit feidaa ja silmät aukee"
492. "Voisko kestää vaikka se itse nukkuminen vaikka 7sel ja olis se latausruudun pyörivä hannunvaakuna lataamassa siellä nurkassa, myöhemmin siihen voisi implementata jotaki unia"
493. "Keskellä voi vaikka lukea jotaki että "nukutaan yön yli..." ja vois olla useampia variantteja et mitä voi lukia"
494. "joo julkaise 0.114.1" = versio 0.114.1
495. "Olisko sitkuule vaa semmonen homma, että tuota niinni hahmon kustomointi. Miten se sit on, et onko se kustomoitavissa valikosta vaikka koko ajan. Eli eri tukat, parrat, ihonväriä tms (jotka toki on luonnollisesti suomessa vaan vaalean eri sävyjä koska emme ole woke) mutta tosiaan joo täähän on siinä mielessä vähä kovempi savotta et sun pitää tehä tukka -ja parta mallit erikseen ja ottaa tolta nykyiseltä hahmolta se pois ja tehä sille sellane kalju naama jossa vaan siiliksi leikattu tukka"
496. "Toi pää on suht ruma ni pystytkö antaa mulle sen alkuperäse characterin mallin ni aloitan kokonaan uudes chätis sen muokkaamisen"
497. "julkaise niin testailen" = versio 0.115.0
498. "Voisiko ku puuta kaadetaan ni ku näkyy sinne puun sisälle ni se vois olla kyl vähäse laadukkaamman näköistä"
499. "uusi pelaajamalli, kato vaan et animaatiot ei mene pilalle" (liitteenä `pelaaja_rp.glb`, tehty toisessa chätissä haarassa `claude/gifted-archimedes-73i0tf`)
500. "ja tee niin et ku ukkoa sitten kustomoi ni sillä silmät räpsyy ja vähä liikkuu, ja joskus saattaa vähä nenällä nopeesti niiskuttaa"
501. "ja sitte joskus ku sen ympärillä liikuttelee kursoria, ni se saattaa vähäsen seurata tai ihmetellä sitö"
502. "okei julkista ni testailen miten moni asia tälläkertaa on hajonnut :D"
503. (kuva boksereista) "miksi jalat menee tuolta jotenki yhteen ja housujen sisällä on läpinäkyvää"
504. "ja toi niiskuttaminen on tommone kauheen nopee, eihä siinä pitäs tapahtuu muuta ku vähäse nenää niiskuttaa ja toisekseen nii simmone hommeliini että ku se seuraa hiirtä ni sehä tekee sitä het jonku sekunni verra ja sit heti sen jälkee taas jäpittää"
505. "ku tuo ukko juoksee ni sen koko kroppa menee kyl liikaa mutkalle"
506. (kuva kilvestä, josta näkyy vain reuna) "ei onneks kauheesti bugeja nyt löydy, hyvää työtä oot tehny. Kilpi tosin nyt ei asetu oikeen seilkää"
507. "nyt kustomointi; värejä on ensinn'kin liikaa, mietis nyt. ei punapäitä ole suomessa. Sitte teet nii et ne parrat j aeri tukkatyylit, pääasiassa pitkiä tai jos lyhyempiä ni huonosti puukolla trimmattujahan ne ovat tuohon aikoihin olleet"
508. "ja btw näkeeks mun vanhat silmäni oikeen että se pelaaja ei enää putsaa kädelläsä sitä naamaa vedestä kun tulee sieltä uimasta"
509. "noitten pienien puuntaimien ei tarvi edes kaatua hakatessa, ne voi vaan kadota"
510. "btw nuo pitkät tukat ja parrathan tarvihtoo fysikkat!"
511. "päivitä ja sitten voimme mietiskellä seitakivia"
512. "kuulostaa hyvältä sillee, annas vielä kuitenkin muutama erilainen vaihtoehto"
513. "ehkä se valkoinen poro olisi hyvä, ja jotakin "ilmestyksiä" että vois joskus tietyssä vaiheessa peliä (kun on ekaa kertaa spotannut valkoisen poron?) ni näkyä niiden seitojen näkyjä et esim aamu-usvassa merellä voi näyttäytyä ahti kaukaisuudessa, ukonilmalla ukko voi lentää taivaalla yms. miltä kuulsotais"
514. "joo, toteuta toi. toi on tosi hyvä ku se tekee pelaajalle sellasen et se vihjaa sille että jotakin erikoista on tossa systeemissä. Vielä viimeinen kysymysmerkki, et miten sitte noi seidat tehään siten että sit niitä kaikkia ei saa heti pelin alussa? et olisko vaikka niin, ett joillekin seidoille on jotakin kriteerejä et ne voi ilmestyä, esimerkiksi että joku bossi päihitetty tai jokin toiminto tehty?"
515. "vois se jotenki olla m,ystinen et vaikka hohtaa hieman tms"
516. "1. vähintään 8 yötä selvitty, nähty poro 2. joo 3. juu (tähän voisi tulla joku bossi) 4. (Tähän voisi myöhemmin tulla kans joku bossi) 5. kyllä" = seitojen ehdot: Tapio, Mielikki, Ahti, Ukko, Väinämöinen
517. "nuo ahti ja ukko ei ole sellaisia kuin haluan mutta nyt loppuu tokenit, huomenna jalostamme ne kuntoon" = Ahdin ja Ukon ulkoasu EI hyväksytty; kysy ensin, millaisia niiden pitäisi olla. Ei julkaisua ennen sitä.
518. "Päivitä github githack linkki" = julkaistu versiona 0.117.0 pelauslinkkiin, artefaktia ei pyydetty. Ahdin ja Ukon ulkoasu jalostetaan silti (517).
519. (kuva vasemmasta nyrkistä) "miks ukon toinen käsi on jatkuvasti nyrkissä, ja viimeksi ku ukko juoksi etukyyryssä liikaa ni nyt taas juoksee aivan liian suorana, semmone aiva hento, pieni etukyyry niinku ihmisellä on ku se sprinttaa lujaa" ja "ja kun ukko pyyhkäsee vedestä tullessaa naamaa ni se käsi on aikas bugissa"
520. (kuva maapuusta) "kelorungon päästä näkyy edellee läpi"
521. "btw torjumisen pitäs kuluttaa staminaa mutta parryssa voisi olla vaikka sellane buffi et jos se onnsituu ni ei kulu staminaa"
522. "ja mikäli kestävyys loppu ni kyl se ukko jaksaa jotenki löysästi sillä kilvellä torjuu mutta se päästää läpi damagea aika paljo"
523. "ja pitäs olla kans nii et esim pelkillä työkaluilla tai aseilla tai nyrkeillä blokkaaminen ei kauheesti helpota, kyl ne vähä vähentää damagea mut eivät missää tapauksessa korvaa kilpeä"
524. "ok jalostetaan ahti ja ukko vähän myöhemmin, sellane juttu että pitäskö sun nopeesti värkätä peliin ekat armorit jotka olis vaikka nahkaa tai jotaki riepua? tehtäis nahasta ja mahdollisesti vaikka tuohesta?"
525. "ja jokane kappale on erikseen, esim hattu (ei nyt voi nahasssa puhua vielä "kypärästä"), housut, paita, ja saappaat"
526. "Ei tuollasta hihatonta vaa saa olla kyllä kunno nahkatakki"
527. "Ei en oo tyytyväinen armoreihin, Katos vaikka netistä mallia miltä eri peleissä nahkaiset armorit näyttää"
528. "Tuo tän hetkinen asustus on hieno myöhempään peliin, lyö jemmaan. Tee noista alkupelin nahkavarustuksista vähä huonompia ku ne on kumminkin ekat"
529. "jotenki tuossa on vielä jotakin omituista... jos voisi kuvailla ni näyttää vähä joltakin toppavarustukselta, voisko ehkä hieman keventää?"
530. "mut kaipaaks toi jotaki nappia, vyötä yms koska jotenki tuo on liian orpon näköne"
531. "se on aika silone, voisko siinä olla vähäse nyt edes tekstuuria pixeleinö"
532. "ok julkase ja laita tästälähtien aina rutiiniksi että kans päivität sen githubin pelauslinkin"
533. "ota suobiomilta pois tuo horisotnin aaltoefekti & pelaajan hiuksien fysiikat on nyt liian liquid"
534. "rakentamisessa joku bugi, tossa muka ei riitä kantavuus vaikka selvästi kyl aika kantava rakenne?"
    - "myöskään tohon ei anna laittaa seinää??" (kuvissa orsikehikko suolla)
535. "sade tulee sisället taloon & voisko tehhä sellasen soihdun minkä laittaa maahan seisomaan? Se palaa ikusiesti koska jos siihen pitäs lisätä pihkaa ni se olisi vähä liikaa taas valheimin matkimista, ellei sitä sit tehä niin että pitää nuotiosta aina tuoda käsisoihdulla lieska niihin?"
536. "eihä parryttamine ole vähän turhan helppoaa?"
    - "mutta niinku et ne on tosi helppo saaha kohallee", "ne parryt"
537. "Julkase" = julkaistaan 0.119.0 (sade, maasoihtu, torjunta, pylväät, tukka ja suo)
538. "Haluaisin myös sellasen tyylikkää seinäsoihdun ja kattokruunun mutta ne voisi lisätä siten että niitä ei viel pelissä ole mahdollista saada kun ei oo niin pitkälle päästy materiaaleissa mut sitä varten voisit implementatakin devtoolseihin sellaisen että avaa kaikki reseptit ja sellasen että ei tarvi olla materiaaleja rakentaakseen"
539. "ja nyt uudistuksia: ensinnäkin, asetuksissa on pohjalla osia kehittäjätyökalut, josta ne saa toglattua päälle/pois. Tässä syynä se, ettei pelaajalla vahingossakaan mene rehellisessä savessa yhtäkkii vaan devtoolit päälle mikä olis kurjaa. Sitten, nappula devtooleille pysyy samana, mutta toi on tosi sekava nyt. Se vaatii oikeasti kunnon UIn sille, missä on niinku asetuksissa ni het kategorioiden perusteella kaikki nuo jutut, ja niissä on joissakin mukana ikoneita että helpompi spotata. Ja esim esineissä on lista & hakukenttä mistä hakea nimellä niitä, ja se esineiden visuaalinen kuva näkyy siinä. Tee ne super hyväks ne devtoolit ja mieti ne niin et niitä on oikeesti mukava käyttää ja et ne on helpot käytettävät etenki nyt kun testejä pitää olla."
540. "uusi menumusiikki" (liitteenä Soolettava_Huru.mp3)
541. "julksita" = julkaistaan 0.120.0 (seinäsoihtu, kattokruunu, kehittäjätyökalut ja valikkomusiikki)
542. "nuotiota ei enää rakenneta B:stä, vaan pelkästään vasaralla. Hahmon kustomointia uusiksi; ihonvärit ovat aivan liian tummia tai valkosia. Viikset ehkä näyttää hieman omituisilta?"
543. "ainakaa leveällä näytöllä toi teksti ei edelleenkää ole nurkassa" (kuvassa päävalikon "Maailmanpylväs"-teksti kaukana nurkasta)
544. "ku menee pelissä menuun ja skrollaa ni menu ei skrollaannu vaan pelaaja zoomaa"
545. "BUGI: ku rakentaa esim vaikka suolle pylväidenkin nokkaan talon ja koittaa laittaa kivilattialle nuotion, ni huutaa että "ei veteen""
546. "ja voisko tehä nii että ku lattian laittaa nurmikolle ni se automaattisesti ottaisi pois ne heinät mitkä kasvaa sen lattian läpi?"
547. "voisko ukon pää nyt olla ihan PIKKIRIKKISEN etukenossa ku juoksee, ku tällä hetkellä se kyl kahtoo jotenki ihan luonnottoman suoraan ylöspäi vaikka sprinttaa ku miuli"
548. "kivilattialla / kiviosilla kävely" (liitteenä oxidvideos-footsteps-on-hard-floor-356919.mp3)
549. "ja portaissa käveleminen on todella hölmön näköistä, kun toi ukko tärisee tollee ylösäin. Voisko noita portaita jotenki hidastaa, tai edes tehä niin et se vaikka harppoo sillee et astuu vaa joka toiselle rapulle?"
550. "arkusta kyllä pitää päästä kans pois painamalla E (musita kans päivittää sit ylänurkkaan että sulje tab / E"
551. "arkun äänet on muutenki aivan huonot ja bugissa, taisin antaa sillo aiemminkin tämän äänen juuri sulle mut käytä niitä sellaisina kuin ne on, olit muokannut ne jotenkin aivan pilale" (liitteenä main-door-opening-closing-38280_1.mp3)
552. "lisää ongelmia. kivilattiat näyttää alapuolelta tältä, ja asioita (esim marjapuskat, arkku, työpoöytä) voi käyttää miltä korkeudelta vain, kunhan olet samalla kohdalla. ja btw haluan rakennusvalikkoon niille rakennettaville esineille sen 3d moden oletukseksi ( ei se mittakuvaikkuna vaan ne siellä katalogissa=" (kuvassa kivilattian alapinta venyneenä kuviona)
553. "voisko tää soida taustalla aarnimetsässä, ei todellakaan aina mutta joskus aina randomisti. Ainakin sellainen triggeri täytyy olla että ekan kerran ku pelaaja astuu aarnimetsään (pitää viipyä siellä minimissään 7sek ennenku alkaa soimaan) ni tää soi sillon niin kauan ku se on siellä. Muutenki vois olla sellane että ainaku pelaaja astuu uudelle biomille niin näytölle tulisi sellainen hieno merkki että uusi biomi löydetty ja sit sen biomin nimi. Ei toki ensimmäisessä biomissa eli niityssä koska sehän on nyt löydettynä koko ajan mutta muissa siis. Ja ranta ei ole biomi enää, se on vaa osa sitä viereistä bimia!" (liitteenä Watchful_Old_Growth.mp3)
554. "hienostuneempi tosta biomimerkistä, ei tarvisi olla muuta kuin vaan sellane justii pikkuinen musta, hieman läpikuultava tausta, ja jokaisella biomilla sillee gta6 alueiden tyyliin sellane omanlainen kirjoitusasu ja ehkä pieni pikselitaide. Noi tänhetkiset pixelartit saa heittää romukoppaan." (kuvissa GTA VI:n alueiden nimikylttejä)
555. "tuommonen ääni kuuluis aina ku löytää sen alueen" (liitteenä Ethereal_string_shim_2.mp3)
556. "elä teekkää mustaa taustaa vaan läpinäkyvä vain, ehkä joku pieni hehku / musta sumennus voi olla ympärillä!!"
557. "hmmm periaatteessa tykkään noiden ulkoinäöstä mut ookko samaa mieltä et aika arkipäiväset, eiks tollasessa oikee kunno mystisessä seikkailupelissä noi saisi olla vähän totisempia nuo biomimerkit"
558. "Vai pitäskö kaikissa käyttää sittenkin yhtenäistä fonttia, boi vaan tekstien väri ja pienet tekstuurit muuttua"
559. "B olis mun makuuni" (Spectral SC kaikkiin biomimerkkeihin)
560. "Olisko tekstin takana joku sievä, hehkuva ellipsin muotoinen juttu? Sit julkaiset" (lupa julkaista 0.121.0)
561. "Ok no sitten ni pitäskö tehä vähän enemmän työkaluja ja aseita ja palataan seitakiviin huomenissa koska nyt ei jaksa"
562. "Vai olisko lapiolle sellainen virka, että sillä vois muokata maastoa? Se avaisi vähän samalla tyylillä ku vasara ni sellasen näkymän että vois toglettaa topografiaviivoja, ja sit vaikka kumpi olis parempi toteuttaa, hiiren vasemmasta nostaa maata ja oikeasta laskee vai sellane vasaran tyylinen oma ikkuna josta voi valita toiminnon? Hiiren nappulatkin käytännössä toimis ku nekin riittää. Jos vaikka rullaa painamalla vielä sitten saa tehtyä polkua. Eli polkua ku tekee ni ruoho lähtöö maasta pois siitä kohalta ja se menee mullalle. Sama nostamisessa ja laskemisessa että sehän se maa pitää sillon mennä niinku "paljaaksi""
563. "Olisko tohonki snäpping asetukset? Sitte teet vaa seuraavaksi tulinuolet, niiden vihollisten syttyminen niillä ja nuoleen mukavat & hyvät valaisufysiikat yön pimeydessä"
564. "Joo julkaise 0.122.0 ja vaihda etusivun linkki"
565. "Pitäskö kuokalle tehä jokin funktio, joka olis se että sillä saa käännettyä maan viljamaaksi ja sitte mite se tehää että istutettaisko esim kasveja ja puita kuokalla UI ikkunasta vai otettaisko siemenet erikseen käteen ne itemit ja ne pläntättäisi mihin halutaan"
566. "En tekisi vielä muuta kuin kuokan toiminnot. Viljamaaksi kääntäminen olis yksi, mikä olisi toinen funktio?"
567. "Mutta ei järkeä koska lapiolla tasoittaminen vie jo pois kaiken paitsi puut & pensaat, vai viekö? Niin sen pitäisi musta toimia."
568. "Joo korjaa lapio ja tee kuokalle niin että sillä saa tehtyä viljelymaata ja sillä saa kasvatettua ruohon takaisin esin polulle tai muuten vaan myllätylle alueelle"
569. "en tykkää et se on tuollane neliön malline, muoto voi olla neliömäinen mutta tee edes sellaset epätasaset reunat ja fadet ja tällee et se näyttää vaa siltä et se on siihen kaivettu ettei oo noin kauhee järjestelmällise näköne"
570. "julkaise ja vaihda linkki"
571. "maan märkyys ei saa vaikuttaa viljelyyn, riittää että on edes maata eikä ole vedessä. Lisäksi tuo rappusilla kävely animaatio on ihan bugissa nyt ja erikoinen"
572. "ja ku kontrolleissa lukee että "hiiren rulla" ni tee semmone kuva missä on se hiiren rulla semmone ikoni ni kyllä ne pelaajat tajuaa"
573. "voisko aarnimetsässä kuulua sillee pelottavasti aika usein niitä korppien ja variksien ääniä ja justii näkyä niitä lentelemässä ja elämässä aika usein koska eikös havumetsissä usein ole korrpilintui"
574. "tuo hehku biomitekstien ympärillä on hieman turhan voimakas"
575. "tee kans devtooleihin sellane asetus että nollaa biomi löydöt"
576. "ja järven vois biomina poistaa, se on mun mielestä vaan osa sitä ympärlöivää biomia"
577. "ja paljasta koko kartta asetus devtooleihin!"
578. "Mitäs sitten"
579. "Pistä yks tai pari uutta achievemrnttua vaikka"
580. "julkaise 0.124.0 ja vaihda linkki"
581. "Kunno animaatiot lapiolle ja kuokalle ku ovat aivan erikoisia ja bugista, semmone et se vaa pikaisesti huitasoo niillä, lapiosta vois kyl pitää 2 kädel kii"
582. "julkaise ni testailen"
583. (kuva lapion kantoasennosta edestä, ei tekstiä)
584. "ja toi lapioimis animaatio on nii hidas ni pitäskö tehä niin et vaa se huitasis nopeesti sillä et tota maanmuokkausta voi tehä nopesetiki"
585. "kuokan animaatiot samoin on liian nopeita ja bugissa, se sais nopeesti vaa huitasta"
586. "haluan että ku kahtoo karttaa ja osottimen vie jonku alueen päälle ni nurkas näkyy kans mit' biomia se on"
587. "julkase"
588. "no ei hyväne aika nyt ne kädet tulee lapiolla kaivettaessa het jo selästä läpi"
589. "ja on muute kuokkimisanimaatiokin tosi erikoine"
590. "Joo, ja mitä mieltä olet tuosta asiasta, että spafnaako tuonne niin kuin liian vähän ehkä niin kuin eläimiä tuonne maailmaan, koska se on aika paljon myös tuossa kuusimetsässä, mutta etenkin niityllä ja myös kuusimetsässä ja muissa biomissa, niin on semmoinen vähän niin kuin tunne, että siellä ei ole ehkä niin kuin tarpeeksi paljon niin kuin elämää, niin kuin eläimiä. Semmoinen olo, että siellä on ihan yksi ja sitten justiin vähän niin kuin nuo hirvenkin sarvet, että onko ne sitten tosi ärsyttävä saada, kun niitä on niin harvoin, että pitää lähteä niin kauaksi sinne biomeille, niin mitäs tuo ratkaisisi, että ainakin tietysti eläintä spafnireittejä voisi suurentaa, mutta pitääkö sitten niin kuin vaikka niitylle ja tälleen niin kuin lisätä jotain eri mopeja, vai voisiko sinne tulla sitten noita peuroja spafnata, niin voisiko sitten peuroiltakin saada niitä sarvia, että niin, no en tiedä, se on kyllä ehkä vähän huono, koska sitten se on kiva, että se pakottaa pelaajaa lähtemään mäntymetsään, että ne saa ne sarvet. Mutta niityillä näissä voisi kyllä olla jotakin niin kuin muita elukoita, että se olisi vähän semmoinen niin kuin elävämpi. Ja esimerkiksi lintujakin on tosi vähän."
591. "ja semmone muute et entiiä oonko jopa unhotanut tähän asti tehä, mutta ku pelaaja ottaa damagea ni näytön reunoilla sais ihan pikkuse tulla punasta hehkua että se oikee huomaa että "ahaa, otan damagea" ja sama staminan kanssa et se stamina bar sais jotenki hennosti vaikka välkkyä ja pikkuse hohtaa ku se on tyhjä ettei pelaaja vaan pohi et miksei se pysty juosta"
592. "miks ku laitoin armorit päälle ni peli jääty totaalsiesti"
593. "sori vaa mut toi tuohihattu on aika typerä en halua ehkä sitä ja toi nahkahattukin on aika ruma, voisko olla tällane joku kuitenki vähä tuffimpi" (kuva: tumma nahkakypärä, ristinmuotoinen nenäsuojus paksuin ompelein, otsavanne, harjahihna, poski- ja niskaläpät)
594. "tuosta kans en oikee diggaa ettö devtoolseissa ei tallennu asiat mitä teet"
595. "ja vielä palaaminen tohon tuohihattuun; se on kyllä tarpeellinen ja mukava lisäys, mutta voisiko ehkä näyttää hieman vähemmän urpolta"
596. "shift+q heittää pois kaikki esineet siitä stäkistä"
597. "hakun animaatio on aika hyvä louhiessa, mut voisko sitä twiikata viel nii et se sillee kummiski pikkase kauempaa vielä oikee olan takaa heilauttas sitö"
598. "hakulla ku sivuttain heilauttaa ni kädet vähä vääntyy"
599. "tuo valo on tossa tulinuolen ympärillä vieläläkin jotenki epärealistisen / typerän näköinen kun se on vaa tollane hevkuympyrä"
600. "ja nahkahousut näyttää vähä typeriltä esim ku T inspectaa ni tosi oudot läheltä!! ei hyvälaatunen malliu..."
601. "peliukko ei voi asia kädessään tehä tota naaman pyyhkimistä vedeestä tullessa, vaan sillon ku kädessä on jo jotaki ni se vaa ravistelee päätä"
602. "kai täs pelis on muute 3d äänimoottori että kuuluu stereona oikeesta suunnasta ja vaimenee kauempana"
603. "tuo nahkahattu on jotenki vähä ruhan suuren näköne potta päässä. No anyways nyt teet tähän väliin kans optimoinnin koska havaitsen ettei peli oikeen pyöri aina ja vähä tökkii ni nyt benchamrkkailet ja optimoit systeemit"
604. "onko tässä dynaaminen valaistus"
605. "onko pelissä kunnolliset LOD btw"
606. "btw voiks samalla tehä niin et jotenki renderöintietäisyys olis kauemmaksi ilman et se oikein hidastaisi konetta, olis kiva sillee gta6 tyylii nähä tosi kauaksikin mutta et se ei hidastaisi peliö"
607. "joo no hienoa kaukaisuususvaa voipi tehö"
608. "tota noi olisko pieni grafiikkaupdate; MUISTA! älä hävitä pelin tänhetkistä grafiikkatyyliä, se on tosi hyvä nyt. Mutta voisiko sitä hieman kiilotella ja twiikata, niin et olis ehkä enemmän tunnelmaa, hienommat gragiikat ylipäätään tms? katoppas saatko asialla jotakin et parantelisit graffoja"
609. "tai noh, voi dramaattisempiakin muutoksia toki tehdä, mut ne pitää olla sitten asetuksista vaihtoehtoisia säätöjä."
610. "Maahan, en nyt tiiä, mitä tuumit voisiko toi dramaattinenkin olla käytännössä se "normi". Sillee et noi menis vaa presettien mukaan että ultra tai korkea voisi olla sit tuo"
611. "Taisiis heitä nyt mp onks toi överi vai olisko toi ihan asiallinen koska eikai toi sinänsä hullummalta näytä"
612. "Ja voisko asetuksiin tehä togletettabaksi kans motionblur"
613. "Ja sit ku valmis ni julkaisua vaa"
614. "HMMM en tiiä tietenkää saaks tota selaimessa ilman pelimoottoria yhtään paremmaksi mut huomaan ongelman mikä mua hieman huolestuttaa et vaikkei pelissä ole paljon edes tavaraa ni ultragrafiikoilla ja suurella resoluutiolla mulla pyörittäää hyvälläkin koneella ja rtx 3050 ni aika huonosti, puhutaan 40-50fps ja aarniemtsässä vielä huonommasta. Voiks tota fixata vai onks toi vaan max grafiikoilla nyt noin? ymmärrän toki selaimeen suoraan pelin koodaamisen rajoitteet, en oo iha niin ymmärtämätön vibekoodaaja kuitenkaa, et mietin vaa et tuleeko nyt pikkuhiljaa seinä vastaa"
615. "voisin veikata et puut & säteet?"
616. "Ok no tuota niinnii mitäs sitte, palataanko seitakiviin. Olisko se valkoinen peura sittenkin sellainen,  että se näkyisi vaan yöllä ja se lähtis sit ekalla kerralla vaa pakoo"
617. "joo tee Tapion seita noilla ja julkaise 0.125.1" = julkaisu 0.125.1 (nopeutus ja yöllinen peura) hyväksytty; Tapion seita neljällä ehdotetulla kohdalla: nukkuva kivi, peura johdattaa, herääminen, eläimet säikkyvät vähemmän hiipiessä
618. "Tapio ei saa ola noin selkeä vaa sellane pieni näky kaukana metsässä joka voi saada uuden pelaajan jopa säikähtämään, se on siinä vaan jonku aikaa ja sit se katoaa savuksi ilmaan (katoaa myös heti jos sitä aletaan liikaa lähestymää)"
619. "no julkaise" = Tapion seita julkaistaan versiona 0.126.0 ja etusivun pelauslinkki vaihdetaan
620. (kuva yöstä järven rannalla, RTX 3060, näytönohjain 21 ms, prosessori 24 ms) "miksei yö näytä niin pelottavalta / uhkaavalta ku haluasiin"
621. "nyt on fiilis että pelaaja vois ihan olla ulkona yölläkin"
622. "valkoisen poron katoaminen on vähä lame"
623. "tummaa suvaa yöhö?" (= tummaa usvaa yöhön)
624. (kuva vihreästä läntistä lammen päällä) "mikähä tää on"
625. "katso toi sit ettei mustavalkoefektiä tule liikaa..."
626. "1. Susilla ja hiisillä ainakin hohtaa pimeässä silmät ja luonnon äänet hiljenee yöksi minimiin, vaan tuuli kuuluu ja susien ulvonnat silloin tällöin ja joskus todella harvoin voi yölläkin kuulua pari korpin satunnaista huutoa. Lähetän pian pelottavia rasahduksia taakse"
627. (kolme ääntä: lehtien kahina, kaksi risujen napsahdusta) "pientä lehtien kahinaa, ja toisessa on vähä risujen napsuntaa.. kato ettei noi soi liian lujaa"
628. "tuuli saa kyl olla taustalla vaikka hiisikin on, ja korpit sais kyl esiintyä kerran tai pari yössä ja susien ulvomine ja joskus haukkuminen sais olla kyl yleisempää"
629. "publish" = julkaistaan 0.127.0 (uhkaava yö, silmät, yön äänet, poron katoaminen, lampikorjaus) ja vaihdetaan etusivun pelauslinkki
630. "olisko niin et vaa kilvellä voi parryttaa ja ei millää aseella tai työkalulla koska se on kierää"
631. "pitäskö peliin tehä sellane vai onks jo että vaikka toki vihut ei tykkää valosta ni kuitenki jos sytytät soihdun yhätkkii keskellä yötä palamaa ni ne vihuthan heti näköö sut paljon kauemoaa"
632. "miks en yöllä kuule niitä rapinoita vai tuleeks ne liianki hiljaa & vaikuttakohan ku mulla soi nyt tää aarnimetsän biisi"
633. "pitäs kato olla sellasia pelottavia, yhtäkkisiä rasahuksia ja ääniä että luuloo et joku yllättää"
634. "miks yöllä hiisiä ja vihuja on nii vähä? aarnimetsässäkin yöllä aattelis et olis oikee hankala ni ei oikeestaan mitöö"
635. "Voisko ton pelin sateen ja ukonilman nyt tehä oikeesti hienoksi ja immersiiviseksi, äänet voin laittaa perästä sitte mutta tosiaan ni oikee eri sade-stageja, perus sadesää ei ole kauheen paha mut ukkonen ja rankkasade ni valtavat sade ja oikee sellasta ihmeen vesi höyryä niinku kovalla sateella on ja sitten katsos rajuja salamoita ja ukonilmaa & tuulta. No kyllä sää osaat"
636. "julkase vaan 0.128.0 ja vaiha etusivun linkki"
637. "Mitäs sitte, ainaki animaatioita voisit kattoo. Esim kirveellä hakatessa edelleen toinen käsi muljahtaa erikoisesti"
638. (yölenkiltä, ideointipyyntö) "peliin tulee bosseja, semmosen aika Valheim-tyyliin. En halua sellaista Minecraft-tyylistä yksi ainoa bossi lopettaa pelin [...] En ehkä halua kopioida sitä Valheimista, sitä, että joka biomilla oma bossi [...] monta bossia, sen mä tiedän." Pohjola kartan yläosaan: "lumea ja kylmyyden maailmat, kuolleita henkiä [...] tosi hienot ja upeat lumifysiikat, että kaikki puut on tykkylumessa ja lumimyrskyjä pelaajalta jää niinku lumeen jäljet [...] sinne tulee se louhi." "sinne Aarnimetsä olisi ehkä mukava tehdä joku niinku bossi. En tiedä olisiko se peli ensimmäinen tai toisiksi ensimmäinen. [...] puubossi, että maasta nousi jotain puujuuria, pahoja puujuuria [...] maalle vois tulla joku luolasto-bossi [...] ei tää mikään niinku dokumenttipeli oo [...] Muistetaan käyttää Kalevalaa suomalaista muinaisuuskoa"
639. (yölenkiltä) "mä en halua kopioida sitä Valheimia toiseksi [...] rinnakkaiset maailmat"; "tää on ihan niinku normaali maailmaa, mutta tämä on nyt se maailman niinku aika pohjoinen osa [...] siinä välissä on vaan se meri ja sitten on niinku Pohjola"; "pelaaja on jostakin syystä nyt päätynyt sinne. Hän herää [...] Täällä ei ole kukaan muu ollut aiemmin. Sitä mä en tiedä, mikä se tarina sen taustalla on"; "kun vaikka toiseksi viimeinen bossi on päihitetty, niin [...] semmonen eventti, [...] joku oma vaikka cutscenekin, että se [...] louhi, se piilottaa sen, niin siellä on koko ajan yö. [...] Kaikkia hiisiä tulee paljon enemmän kuin normaalisti. [...] painostaa sitä pelaajaa koko ajan nopeampaa lähteä [...] se vähän niin kuin pakottaa" (tykkäsi auringon ryöstöstä "tosi paljon", "lyöt tuo etenkin ylös")
640. (yölenkiltä) "kyllä mä uskon, että siellä on jotakin ihmisiä ollut. Koska sinne kalliomaalaukset"; peli on "10% varmaan tehtynä"; myöhemmin "vanhoja kivisiä rakennuksen raunioita tai kivijalkoja, jotain temppeleitä [...] varmaan tosi vähän jotakin ihmisiä"; tykkäsi: pelaaja "on lähtenyt ottamaan selvää pohjoiseen, että miksi [...] etelämässä on halla", syy Pohjolan emäntä: "tuo on hyvä. Kirjaa tuo ylös"; tulee laivalla, jonka Iku-Turso upottaa. Kysyi, kerrotaanko tämä alun cutscenessä suoraan vai jätetäänkö "roikkumaan", jolloin pelaaja yhdistää palat itse (laivan palat rannalla, Iku-Turso: "me kohtaamme jälleen"); ajatus: kertoja, lähtö laivalla, musta ruutu, herääminen.
641. "Ok kirjaa ylös, ja etenkin nuo unet pitää olla yhteydessä siihen!! Kirjaa, kirjaa..." (= hallan synty, alun välianimaatio ja vihjeet hyväksytty; unet osaksi tarinaa)
642. "oo rehellinen, mitä mieltä olet että onko tää suora valheimin kopio ? [...] tää on lähinnä mulle itselleni vaa mukava et saan toteuttaa itteeni. Mut tuloo vaa huono omatunto ku tietää et ei mitään originaalia"
643. "tees nyt tiivistettynä vielä juoni tähän asti ni tehää tällane viimene 'kooste' et mitä tähän asti tehty."
644. "btw muuten tossa kirveellä lyönnissä viel toinen käsi hieman oudosti muljahtaa, sitten julkaiset,"
645. (kuva: "Uncaught TypeError: Cannot read properties of null (reading 'isVector3')", taustalla Tauko)
646. "en päässyt edes pelii"
647. (kuva: "Uncaught TypeError: Cannot read properties of undefined (reading 'forEach')") "kul se nyt pyörii mut sanoo noin (ja btw devtoolseista ei saa ukkosta päälle?)"
648. (kuva linnusta koivun yläpuolella) "lintu leijuu koivun pääl"
649. "vois ukksomyrsky yö olla vielä synkempi ja karmivampi"
650. "julkista'" (0.128.2)
651. "en pysty parrytaa?"
652. "ainaki sarvikilpi ni ei parryta"
653. "fixaas pitkäaikainen bugi että toi eka saavutus tulee jo loading screenissä ja toisekseen teeppäs nyt tolle achievements menulle pikku overhauli, se on tosi tympee tälhektel"
654. (liitteenä Soolettava_Huru_1.mp3) "ja menumusiikista tullu "v2" parempi versio ni korvaa se menumusa tällä"
655. "ja mitä tulee tohon saavutusvalikkoon ni sori vaan mut toi lähestymistapa ei toimi" (kalliomaalaus)
656. "semmone homma nyt tosissaan että tuo combatti on musta edelleen liian helppoa, kun pystyn esim hiisiä vaan kombottamaa jatkuvasti kuoliaaks puuaseillakin. Mutta tässä on nyt aikas monta muuttujaa, nii kysytääs näi että mistä sää lähtisit purkamaa tätä hommaa? et mitä fiksattaisi ekana? mobien hp, niiden tuottama damage, staminan määrä kombotuksessa, jotai muuta?"
657. "julkaise" (0.129.0)
658. "ainaki puumiekan ja sarvikilven kans pvp on edelleen liian helppoa mun mielestä?"
659. "Ja olisko parryttamine ihan pikkiriikkisen hankalammaksi? Btw nyt pitää tehä muuten  siihe pelii sellane mobi ku pyöveli, en kyl vielä tiedä mihin tarkoitukseen mutta pittää tehä."
