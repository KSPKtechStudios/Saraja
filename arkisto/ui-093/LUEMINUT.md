# Käyttöliittymä versiossa 0.93.0 (Blenderissä mallinnettu, runsas)

Tämä ulkoasu (villavaate, kierretyt pronssitangot, kehykset ja riipukset) korvattiin karsitulla ulkoasulla. Palautus:

    cp arkisto/ui-093/src/* src/ && cp arkisto/ui-093/assets-ui/* assets/ui/ && cp arkisto/ui-093/fonts/* assets/fonts/ && npm run build

- `src/` käyttöliittymän koodi sellaisena kuin se oli versiossa 0.93.0. Palautus vie siis myös sen jälkeen näihin tiedostoihin tehdyt muutokset, esimerkiksi rakennusvalikon 3D-kytkimen. Versionumero kannattaa korjata tiedostoon `src/index.html`.
- `assets-ui/` valmiit kuvat. Uusi piirtotyökalu `tools/ui_draw.py` lukee täältä tuohen repaleisen reunan muodon, joten kansiota ei saa poistaa.
- Kartan paperi ja puukepit (`kartta.webp`, `rulla.webp`) ovat pelissä yhä samat kuin täällä.
- `tools/make_ui.py` Blender-mallit (kuului kansioon `tools/blender/`), `tools/ui_pixels.py` muunto pikselitaiteeksi (kuului kansioon `tools/`).
- Välimuoto, jossa samat koristeet oli piirretty low poly -tyylillä, on gitin muutoksessa `e8845d5`. Sitä ei koskaan julkaistu.
- Vielä vanhempi, ennen versiota 0.93.0 käytössä ollut käyttöliittymä on kansiossa `arkisto/ui-vanha`.
