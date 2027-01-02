# One Night in Cologne: game design

"One Night in Cologne" is a working title. Status: approved by Mats on 2027-01-01.

Lines marked **(my call)** were not discussed. Change any of them.

## Intent

A fun in-joke browser game for a techno friend group in Cologne. Friends open a link on their phone, pick a character and play one night out. It is Mats's first game, so it stays small.

## Goals

- Indie style, seen from above, open to walk around, on a map drawn from real Cologne data.
- One night is one game of about 10 minutes.
- Eight real clubs: Odonien, Fi, Zimmermanns, Red Cat, Schrotty, Bootshaus, Club Ehrenfeld, Ehrenfeld Garagen.
- A simple character creator (see below).
- Dance, meet characters, earn money, manage energy, learn new moves, unlock music.
- New music in the style of late 1990s German techno.
- Easy to share, and safe for everyone.

## Not in version 1

- RPG with saved characters and quests over many nights (a possible future project).
- Shared high score (prepared for, not built).
- Seeing other players, accounts, chat.

## It has failed if

- It is awkward to play on a phone.
- It looks like a navigation app instead of a game.
- The pills could be mistaken for real drugs, or a club appears to sell or give them.

## Constraints

- Phone first: portrait, touch controls, small download. Keyboard also works on a computer. **(my call: portrait and keyboard)**
- Pills are clearly made up. No real substance names, doses or buying information. No club sells or gives them.
- Real club names only. No logos, no photos, no real staff, nothing negative about a real club. Club characters are invented.
- No personal data and no surnames.
- All art and music are made for this game. Nothing is sampled or copied.
- The game shows "© OpenStreetMap contributors".

## Approaches

| | What it is | Trade-off |
|---|---|---|
| **A. Drawn Cologne (chosen)** | Real map data, redrawn in a chunky style with shorter distances, built with the Phaser game engine | Feels like a game and runs well on phones. Not every side street is there |
| B. Real street map | Character on a zoomable online map | Accurate, but looks like a navigation app, needs the map to load and has long distances |
| C. Hand-drawn board | One illustrated picture, no engine | Simplest, but not a real map or open world |

Mats picked A.

## Character creator (added 2027-01-02, asked for by Mats)

- The player types a name, picks one of 10 hairstyles, and picks a colour for skin, hair, shirt, trousers and shoes from a small palette each.
- The name is checked against a word list, because it will appear on a shared high score later. The check runs in the browser, so a shared high score must check names again on its server.
- Everyone starts from one plain character. There are no ready-made presets (Mats, 2027-01-02).
- The start screen has an instructions button: goal, how to play, money, energy, score and the items in the streets.
- The form asks for a nickname, not a full name. It is stored on the phone only.

## How a night works

- The clock runs from 22:00 to 08:00, one game minute per real second. **(my call)**
- The night ends at 08:00 or when energy reaches zero. Then a results screen shows the score.
- Energy runs from 0 to 100 and starts at 100.
- Energy is used by dancing, drinking, walking and taking the tram.
- Energy comes back from made-up pills ("Funkelpillen" **(my call: name)**). Some lie in the streets to collect. A made-up street character away from the clubs sells more. They are drawn as glowing cartoon stars, not as tablets. **(my call)**
- Drinking costs energy and money. Buying a drink is how you get a club character talking, which gives score or a tip. **(my call)**
- Three ways to earn money: collecting deposit bottles (Pfand), carrying a DJ's record case from one club to another, and a short shift at a cloakroom. **(my call)**
- Score comes from dancing well, visiting different clubs and meeting characters. Money left over adds a little. **(my call)**
- Starting numbers for costs, pay and prices are set by the builder, kept in one file and tuned by playing. The aim: a careless player runs out before 05:00, and a good one lasts the night and reaches about five or six clubs.

- Entering a club opens one shared club screen with a dance floor, bar and characters to tap. Colour, music and characters differ per club. Clubs have no walkable interiors.

## Dancing and music

- Dancing is a short tap-to-the-beat game. Better timing gives more score.
- Every club has a dance move teacher who sells new moves for money. Each move has its own price. (Mats, 2027-01-02)
- Harder moves cost more energy per dance and earn more score. (Mats, 2027-01-02)
- Version 1 has four moves, including the free starting one. Dancing also raises dance skill, which adds a small score bonus. **(my call)**
- Music is generated in the browser. Version 1 has three clearly different tracks shared between the eight clubs, one unlocked at the start and two earned. **(my call)**
- Music starts after the first tap, as phones require, and can be muted. The game is playable without sound.
- Unlocked moves and tracks stay on the player's phone for the next night.

## Map and travel

- Built once from OpenStreetMap data: the Rhine, bridges, main streets and the club positions. The game does not load a map service while playing.
- Distances are shortened but the clubs keep their rough positions to each other.
- Walking works everywhere that is a street. Tram stops let you jump across the city for some game time and energy. **(my call: no fare)**

Club addresses from web listings on 2027-01-01. Opening status not checked.

| Club | Address |
|---|---|
| Fi | Widdersdorfer Straße 246 |
| Schrotty | Vogelsanger Straße 406 |
| Zimmermanns | Venloer Straße 39 |
| Club Ehrenfeld (Club Bahnhof Ehrenfeld) | Bartholomäus-Schink-Straße 65/67 |
| Ehrenfeld Garagen | Oskar-Jäger-Straße 179 |
| Red Cat (Red Cat Lounge) | Luxemburger Straße 60 |
| Odonien | Hornstraße 85 |
| Bootshaus | Auenweg 173 |

## Characters

- Nadine: blond, long hair, about 180 cm, athletic.
- Nathalie: blond, short hair, about 175 cm, athletic.
- Ric: Rasta, dreadlocks, about 175 cm, athletic.

All three play the same; they differ in looks. **(my call)** A new character is added by adding one entry and its drawings. Game text is in English with a little German. **(my call)**

## Ready for a high score later

- At the end of a night the game makes one record: nickname, character, score, date and game version.
- One part of the code saves and lists records. In version 1 it keeps them on the phone only. A shared list later replaces that part alone.
- A shared list would need a small online database, and scores sent from a browser can be faked. That is acceptable among friends and gets decided then.

## How it is built and shared

- Phaser with TypeScript, as a static web page with no server. **(my call)**
- Game rules (energy, money, clock, score, unlocks) are kept apart from the drawing so they can be tested automatically.
- The repository is public (Mats, 2027-01-01), so the game is published with GitHub Pages. Anyone who has the link can play.

## Build order

Each step ends with something playable on a phone.

1. Map, character picker, walking, tram, clock and energy.
2. Clubs, dancing, moves, money, pills, characters, results screen.
3. Music and unlocking, then polish.

## Left to the builder

Screen layout, art details, dialogue, exact numbers, code structure.
