# Tycoons & Thieves

Buy it. Build it. Steal it. A property board game with crime cards for 2 to 6 players: roll, buy land, build, trade, bid, and rob each other with secret cards. Choose the board at New game: the **City board**, with made-up cities, or **Sarawak**, with its landmarks, animals, longboats and longhouses. The rules and prices are the same on both. Computer players fill the empty seats.

Created by ShelGeek. Free to play, no account, no ads, and nothing is sent anywhere: games are saved on the phones that play them.

## Play
Open the page in Chrome on a phone and wait until the title says "Opens without internet". **Install the game** on the title puts it on the home screen.

- **On one phone:** New game, On this phone. Pass the phone around.
- **On several phones:** put them all on the same Wi-Fi, or on one phone's hotspot. It needs no internet. One phone taps New game, On several phones. The others tap Join a game. Each pair of phones scans one code each.
- **On Android 17 or newer** a browser needs the Nearby devices permission to reach other phones. If the phone looks blocked, the game shows an **Allow** button that makes Chrome ask for it. If no question comes up: Settings, Apps, Chrome, Permissions, Nearby devices, Allow. Then close the game fully and open it again.
- **On an iPhone or iPad** use Safari.
- **With the board on a TV:** open this page once in the TV's own browser, with internet, and keep it as a bookmark. It saves itself there. With several phones, the host taps "Show the board on a TV" and scans the code on the TV. The TV then shows the board that the host chose, the dice, the crime scenes, everybody's cash and plays the sound, and each phone shows its own player's money, property, secret cards and buttons. `?tv` after the address makes any browser the board, and `?phone` makes a TV's browser play like a phone. A phone can still open the whole board with "See the flat board".

## How several phones play together
The phones talk to each other directly (WebRTC), with no server. One phone hosts and runs the rules. After every move it sends each phone what that player may see, and a copy of the save. If the host's phone goes away, another one takes over.

Secret cards stay secret: a phone only gets its own player's cards. In the save, the hidden part is split so that one phone alone can't read it, and two together can. With only two phones in the game the second one must be able to go on alone, so there the hidden part is only scrambled. The host's phone always knows everything.

A TV has no seat, no copy of the save and no secret cards, and never hosts. It has no camera, so it shows one code, and the phone answers by "knocking" on the TV over the home network in a pattern that carries its reply (`js/net/knock.js`, `js/net/tvlink.js`). After that it is an ordinary direct link. The phones wait until the TV has shown a move. If the TV goes away, the game goes on. Its screens are in `js/net/tv.js`. The TV measures how fast it can draw and picks its picture: light, lighter, or the flat board.

## How it is made
Plain JavaScript modules and three.js. There is no build step: any web server that serves this folder over https runs the game.

- `js/rules.js`: every rule, no drawing. `js/computer.js`: the computer players. `js/table.js`: replays what happened and asks the players.
- `js/three/`: the 3D board, with the flight over it before a game (`fly.js`). `js/three/sarawak/`: what the Sarawak board has of its own, from its map to its animals. `js/board.js`: a flat board for phones without 3D.
- `js/net/`: linked play. `room.js` is the shared game, `link.js` and `mesh.js` the links, `vault.js` the split saves, `play.js` and `qr.js` the screens and codes, `near.js` the Nearby devices check and question.
- `js/intro/`: the ShelGeek intro when the game opens. It runs by itself over the game while that loads.
- `theme/made-up-cities-40.json`, `theme/sarawak.json`: places, prices, cards and pieces. `js/lang.js`: the words of each board. `theme/made-up-cities.json` is the first board, of 36 spaces, kept so that games begun on it can be finished.
- `sw.js`: keeps the whole game on the phone for playing offline.

## Making a new version
Change the files, run `node tools/release.mjs 1.0.1` with the new version number, and commit. It writes the number on the title and the list of files for offline play, so players get the new version and download only what changed. Without this step, players who have the game keep the old one.

## Credits and licences
See [CREDITS.md](CREDITS.md).
