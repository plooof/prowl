# prowl

**Prowl** is an uncompromising, local-first scouting and pit management web application built for the **First Robotics Competition (FRC)**. Designed to operate flawlessly in network-banned, low-connectivity stadium environments, Prowl collects data in the stands and passes it to a lead by QR code, all without requiring an internet connection. The lead's device uploads it to the server once it is back online.

## 🚀 Key Features

*   **Offline app (PWA):** Open it once with a connection and it works without one from then on. It can be added to the home screen on phones, tablets and laptops.
*   **Live match scouting:** One scout follows one robot. Four large buttons, one in each corner, so most taps need no looking down. The screen moves from auto to teleop to notes with the match clock.
*   **QR relay:** Scouts show a code, a lead scans it, and the lead's device uploads when it next has a connection. Scanning or uploading twice is harmless.
*   **Games are data:** Everything that changes each season is in one file. Crescendo (2024) is included for testing.

## 🛠️ Tech Stack

*   **App:** React and TypeScript via [Vite][1], with `vite-plugin-pwa`
*   **Device storage:** [Dexie.js][2] (IndexedDB)
*   **QR codes:** `qrcode.react` to show, `html5-qrcode` to scan
*   **Server:** [Hono][5] on Node, storing to one SQLite file

## 📦 Getting Started

You need [Node.js][3] 22.18 or newer.

```bash
git clone https://github.com/plooof/prowl.git
cd prowl
npm install
```

Run these in two terminals while developing:

```bash
npm run dev:server
npm run dev
```

Check a change with `npm test`, `npm run lint` and `npm run build`.

### Running it for real

```bash
npm run build
npm start
```

This serves the app and its API together on port 8787. Put it behind HTTPS: browsers only allow the camera and offline use on `https://` addresses and `localhost`. Keep the database file (`data/prowl.db`) on storage that survives restarts, and back it up.

On a machine with Docker, `deploy/` runs prowl with free, automatic HTTPS from [Caddy][6]. You need a domain name that points at the machine, with ports 80 and 443 reachable from the internet.

```bash
cd deploy
cp .env.example .env   # then set your domain
docker compose up -d --build
```

If the server already has a web server on those ports, run `docker compose up -d --build prowl` instead and forward your domain to `127.0.0.1:8787`.

### Teams

Any number of teams can share one server. A lead opens Settings and chooses "Set up a new team" to get a team key. Everything a team uploads is only visible with its own key, so share it with other leads and nobody else. Scouts don't need it. The server keeps only a hash, so a key can't be looked up later, but any lead's device can show it.

Set `PROWL_SIGNUP=off` once every team you expect has a key, to stop new teams from joining.

## 🗜️ The Data Workflow

```
Scout's phone                 Lead's phone or laptop            Server
saves every tap   ── QR ──>   saves scanned reports  ── HTTPS ──>  keeps the newest
in IndexedDB                  and waits for a connection          revision of each report
```

A code holds whole reports in a compact binary form, written as Base45. QR codes store those characters far more tightly than Base64. A long list is split over several codes that can be scanned in any order. The format is described in `shared/packet.ts`.

## 🎮 Adding a Game

1. Copy `shared/games/crescendo.ts` and change the phases, buttons, points and quick notes.
   The field map is optional: leave out `map` and every `spot` until someone has drawn it.
2. Add it to the list in `shared/games/index.ts` and make it `currentGame`.
3. Update the devices and the server before the event.

Once a game has been used at an event, don't edit its fields or tags. Add a copy with a higher `revision` instead, because codes store values by position.

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE][4] file for details. Built in accordance with the FIRST Robotics principles of *Gracious Professionalism* and *Coopertition*.

[1]:	https://vite.dev/
[2]:	https://dexie.org/
[3]:	https://nodejs.org/
[4]:	LICENSE
[5]:	https://hono.dev/
[6]:	https://caddyserver.com/
