# Version 0.93.0 käyttöliittymän kuvat (Blenderissä mallinnetut)

Tarkempi ja realistisempi ulkoasu, josta seuraavassa versiossa siirryttiin low poly -pikselityyliin. Asettelu on sama, joten kuvat voi vaihtaa takaisin yhdellä käskyllä:

    cp arkisto/ui-093/assets-ui/* assets/ui/ && npm run build

- `assets-ui/` valmiit kuvat. Uusi piirtotyökalu `tools/ui_draw.py` lukee täältä myös kartan ja tuohen repaleisen reunan muodon, joten kansiota ei saa poistaa.
- `tools/make_ui.py` Blender-mallit (kuului kansioon `tools/blender/`), `tools/ui_pixels.py` muunto pikselitaiteeksi (kuului kansioon `tools/`).
- Kartan kompassin ja pelaajan nuolen vanha sileä piirros on gitissä versiossa 0.93.0 (`src/mapart.js`, `src/map.js`).
- Vielä vanhempi, ennen versiota 0.93.0 käytössä ollut käyttöliittymä on kansiossa `arkisto/ui-vanha`.
