# Käyttöliittymä versiossa 0.102.0 (karsittu, tummat paneelit)

Tämä ulkoasu (tasaiset tummat paneelit, yhden pikselin reunaviiva, himmeä okra ja hannunvaakuna) jalostettiin nykyiseksi: paneelit jäivät, mutta ne piirtää nyt koodi (`paneeli`, src/uiskin.js). Palautus:

    cp arkisto/ui-102/src/* src/ && cp arkisto/ui-102/assets-ui/* assets/ui/ && cp arkisto/ui-102/tools/ui_draw.py tools/ && npm run build

- `src/` käyttöliittymän koodi sellaisena kuin se oli versiossa 0.102.0, myös vanha päävalikko, asetukset ja tauko. Palautus vie siis myös sen jälkeen näihin tiedostoihin tehdyt muutokset. Versionumero kannattaa korjata tiedostoon `src/index.html`.
- `assets-ui/` paneelien ja koristeiden kuvat, joita peli ei enää käytä. Tuohi, seidat, rakennuspalat ja kartan paperi ovat pelissä yhä samat (`assets/ui`).
- `tools/ui_draw.py` piirtotyökalu, jossa paneelit ovat vielä mukana.
- Vanha päävalikko käytti maalattuja taustakuvia, jotka ovat yhä kansiossa `assets/menu`.
