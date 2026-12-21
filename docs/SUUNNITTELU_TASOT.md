# Materiaalitasot ja eteneminen – suunnittelumuistio

Elävä muistio pelin etenemisen suunnittelusta. Päätökset merkitty **[PÄÄTETTY]**, avoimet **[AUKI]**.

## Perusajatus

Pelaaja ei saa hypätä tasolta toiselle Minecraft-tyyliin ("kivihakku → heti seuraava hakku").
Jokaisen tason pitää **pakottaa** elämään hetki edellisen tason työkaluilla: seuraavan tason
raaka-aineen saaminen vaatii edellisen tason työkaluilla tehtyä työtä, ei pelkkää uutta reseptiä.

## Tasot

| Taso | Työkalut | Kaatuu | Puutyyppi |
|---|---|---|---|
| 0 Nyrkki | – | taimet, suopuut | vähän puuta |
| 1 Lohkottu kivi | nuija, kivikirves, keihäs | vain pienet: nuoret kuuset ja männyt, ohutkoivu, tervaleppä, taimet, suopuut | puu |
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
     - Ideoita jatkoon: maalauksen löytäminen voisi olla saavutus tai antaa tarinan palan (lore), jonkin jumalan siunauksen tai vihjeen kvartsisuonen paikasta.
     - Pelaaja voisi myöhemmin itse maalata punamullalla (rautaokra ja rasva) omia merkkejään kallioon.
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

Näin tason 2 vaatimukset ovat paljon puuta, hirven metsästys, astia, nuotio ja taito, eli kaikki tason 1 työtä.

### Tarinakoukku [AUKI]

- **Ukonvaaja.** Kansanuskossa kivikirveiden uskottiin olevan salaman jättämiä ukonvaajia. Ukkosmyrsky voisi
  harvoin iskeä kallioon ja halkaista kvartsisuonen valmiiksi. Se olisi onnekas ja tarinallinen ensikosketus
  kvartsiin, mutta ei luotettava lähde.
- Seita tai haltija voisi opettaa tulenteon tai iskostamisen (tarinan kautta avautuva tieto).

## Muut avoimet

- **[PÄÄTETTY]** Kaikki työkalut tekevät isoihin puihin pienen, työkalun mukaan vaihtelevan vahingon; käytännössä vain kirves kaataa. Puut eivät toivu iskuista. (v0.79)
- Jousi: varsi katajasta tai ydinpuusta, jänne nahasta, nuolet kvartsikärjillä. [AUKI]
- Jalopuu: veisto höyläpenkillä vaatisi kvartsiveitsen. [AUKI]
- **[PÄÄTETTY]** Nälkäpalkki poistettu; ruoka on palkinto (palkkibonukset), ei pakko. (v0.79)
- Lahoaminen ja tervanpoltto (tason 3 jälkeen). [AUKI]

## Toteutusjärjestys (ehdotus)

1. Pohja: rakentamisen hinnat noin 3x, hirvi pudottaa sarven, uudet esineet (sarvi, kvartsimöhkäle, kvartsi-iskos, kvartsihiekka).
2. Kvartsisuonet kallioihin (kivityökalu kimpoaa), kvartsihiekka kankailta, sarvikuokka ja sarvipainin.
3. Tulenteko: nuotio suonen viereen, kallio kuumenee, tuohiastialla vettä, suoni halkeaa, sarvikuokalla möhkäleitä.
4. Iskostaminen (taito), hiomakivi, hiottu kirves (honka, kelo, ydinpuu), kvartsiveitsi (jalopuun veisto).
5. Myöhemmin: jousi, ukonvaaja, tarina.
