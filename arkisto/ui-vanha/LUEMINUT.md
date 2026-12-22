# Vanha käyttöliittymä (ennen versiota 0.93.0)

Reppu, kartta ja rakennusvalikko sellaisina kuin ne olivat ennen pikselitaideuudistusta. Peli ei käytä näitä tiedostoja.
Tiedostot ovat commitista `98d89da`, jossa ovat jo hirven ja peuran uudet liikkeet.

**Palautus:** `cp arkisto/ui-vanha/src/* src/ && npm run build`

Kopiointi korvaa samannimiset tiedostot. Jos niitä on muutettu version 0.93.0 jälkeen muista syistä (esimerkiksi uusi esine
tai rakennuspala), katso erot ensin (`git diff --no-index arkisto/ui-vanha/src src`) ja siirrä muutokset käsin.
Uusi käyttöliittymä jää talteen git-historiaan (v0.93.0).
