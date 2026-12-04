# Paradisz Mozi – böngészős FPS mozi-élmény

Egy játékidejű ~5 perces teszt: jegyvétel → jegyellenőr → helykeresés → film (3 közül) → kvíz.
Minden kódból készül: procedurális textúrák, 2D-ben kirajzolt filmek, szintetizált hang. Nincs egyetlen asset-fájl sem.

## Futtatás
- Csak nyisd meg a `dist/index.html`-t Chrome/Edge/Firefox böngészőben (egyetlen önálló fájl).
- Gyengébb gépen: `dist/index.html?q=low` (nincs MSAA/bloom, 1× pixelarány).

## Fejlesztés
```bash
npm install
npm run build      # -> dist/index.html
```
Forrás: `src/` (`world.js` világ, `films.js` filmek+kvíz, `textures.js`, `audio.js`, `main.js` játékmenet).

## Irányítás (mobil)
Érintőképernyőn automatikusan megjelenik a controller: bal ujj = lebegő joystick, jobb ujj húzása = körbenézés, sárga **E** gomb = interakció (a közeli tárgyra/szereplőre világít), ⚡ futás, 🎟 jegy, 🔊 hang, ⏩ film tekerése (ülve), ⛶ teljes képernyő. Fekvő tájolásban játszható. Tesztelés asztali gépen: `?touch=1`.

## Irányítás (gép)
WASD mozgás · egér nézelődés · Shift futás · E interakció · T jegy · M hang · F (ülve) film tekerése 5×
