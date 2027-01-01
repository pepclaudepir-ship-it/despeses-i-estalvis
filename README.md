# BANC

App per portar els estalvis i les despeses mes a mes. S'instal·la al mòbil des del navegador i funciona sense connexió.

Les dades es guarden només al dispositiu: en aquest repositori no n'hi ha cap.

## Instal·lar-la

- **iPhone:** obre l'adreça web amb Safari, prem Compartir i «Afegir a la pantalla d'inici».
- **Android:** obre-la amb Chrome, menú ⋮ i «Instal·la l'aplicació».

## Fitxers

- `index.html`: l'app.
- `local.js`: desa les dades al dispositiu i fa les còpies de seguretat.
- `importa.js`: llegeix extractes de Revolut o del banc (CSV i XLSX) dins del telèfon.
- `sw.js`: permet obrir-la sense connexió. Si canvies un fitxer, canvia també el valor de `V` perquè els mòbils rebin la versió nova.

# PIR

A la carpeta `pir/` hi ha una segona app, per estudiar el PIR: simulacres, llibreta d'errors i prelectures. S'instal·la igual, des de l'adreça web acabada en `/pir/`.

Aquí només hi ha el codi: ni les preguntes ni els resultats. El primer cop es carreguen al mòbil amb el fitxer que desa la versió de Claude.

- `index.html`, `app.js`: l'app. Es generen a partir de la versió de Claude.
- `local.js`: desa les dades al dispositiu.
- `copia.js`: passa les dades entre el mòbil i la versió de Claude amb un fitxer.
- `sw.js`: permet obrir-la sense connexió. Si canvies un fitxer, canvia també el valor de `V`.

# Propòsits

A la carpeta `proposits/` hi ha una tercera app: propòsits de l'any, calendari de subscripcions i estadístiques. S'instal·la igual, des de l'adreça web acabada en `/proposits/`.

Les dades es guarden només al dispositiu. Els avisos es fan amb el calendari del mòbil: l'app crea un fitxer `.ics` amb els recordatoris.

- `index.html`, `estil.css`, `app.js`: l'app.
- `sw.js`: permet obrir-la sense connexió. Si canvies un fitxer, canvia també el valor de `V`.
