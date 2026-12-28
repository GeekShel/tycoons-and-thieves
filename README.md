# Tycoons & Thieves

Buy it. Build it. Steal it. A property board game with crime cards for 2 to 6 players: roll, buy streets in made-up cities, build houses, trade, bid, and rob each other with secret cards. Computer players fill the empty seats.

Created by ShelGeek. Free to play, no account, no ads, and nothing is sent anywhere: games are saved on the phones that play them.

## Play
Open the page in Chrome on a phone and wait until the title says "Opens without internet". **Install the game** on the title puts it on the home screen.

- **On one phone:** New game, On this phone. Pass the phone around.
- **On several phones:** put them all on the same Wi-Fi, or on one phone's hotspot. It needs no internet. One phone taps New game, On several phones. The others tap Join a game. Each pair of phones scans one code each.
- **On Android 17 or newer** a browser needs the Nearby devices permission to reach other phones. If the phone looks blocked, the game shows an **Allow** button that makes Chrome ask for it. If no question comes up: Settings, Apps, Chrome, Permissions, Nearby devices, Allow. Then close the game fully and open it again.
- **On an iPhone or iPad** use Safari.

## How several phones play together
The phones talk to each other directly (WebRTC), with no server. One phone hosts and runs the rules. After every move it sends each phone what that player may see, and a copy of the save. If the host's phone goes away, another one takes over.

Secret cards stay secret: a phone only gets its own player's cards. In the save, the hidden part is split so that one phone alone can't read it, and two together can. With only two phones in the game the second one must be able to go on alone, so there the hidden part is only scrambled. The host's phone always knows everything.

## How it is made
Plain JavaScript modules and three.js. There is no build step: any web server that serves this folder over https runs the game.

- `js/rules.js`: every rule, no drawing. `js/computer.js`: the computer players. `js/table.js`: replays what happened and asks the players.
- `js/three/`: the 3D board. `js/board.js`: a flat board for phones without 3D.
- `js/net/`: linked play. `room.js` is the shared game, `link.js` and `mesh.js` the links, `vault.js` the split saves, `play.js` and `qr.js` the screens and codes, `near.js` the Nearby devices check and question.
- `js/intro/`: the ShelGeek intro when the game opens. It runs by itself over the game while that loads.
- `theme/made-up-cities-40.json`: places, prices, cards and pieces. `theme/made-up-cities.json` is the first board, of 36 spaces, kept so that games begun on it can be finished.
- `sw.js`: keeps the whole game on the phone for playing offline.

## Making a new version
Change the files, run `node tools/release.mjs 1.0.1` with the new version number, and commit. It writes the number on the title and the list of files for offline play, so players get the new version and download only what changed. Without this step, players who have the game keep the old one.

## Credits and licences
See [CREDITS.md](CREDITS.md).
