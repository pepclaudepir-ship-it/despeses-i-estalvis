# Despeses i estalvis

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
