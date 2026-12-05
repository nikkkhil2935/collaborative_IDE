# CollabCode

A collaborative code editor that runs in the browser. Open a room, share the
link, and everyone in it edits the same document at the same time: live
keystrokes, remote cursors, a presence list, and one shared language for
syntax highlighting. There are no accounts and no sign-up, a room is just a
name in the URL.

The document lives in a Yjs CRDT, so edits merge without conflicts, and the
server persists each room with LevelDB so the text survives restarts.

## Features

- Real-time multi-user editing on a Monaco editor
- Remote cursors and selections labelled with each collaborator's name
- Presence list that deduplicates people by display name
- Shared language picker (14 grammars from JavaScript to plain text) synced
  through the Yjs `meta` map, so everyone sees the same highlighting
- Invite link copying, document export with the correct file extension
- Live stats bar (characters, words, lines) and connection status
- Light and dark themes, remembered per browser
- Server-side persistence under `Backend/data` via LevelDB
- Active rooms list from `GET /api/rooms`

## Stack

Frontend

- React 19 with Vite 7
- Monaco Editor via `@monaco-editor/react`, bound to Yjs with `y-monaco`
- `yjs` plus `y-socket.io` for the client side of the sync layer
- Tailwind CSS 4
- lucide-react icons
- Self-hosted Instrument Serif, Instrument Sans and JetBrains Mono
  (`@fontsource` packages), so the app loads no external font requests

Backend

- Node.js with Express 5
- socket.io 4 with the `y-socket.io` server provider
- LevelDB persistence for room documents

## Project layout

```
Backend/            Express server, socket.io, Yjs persistence
  server.js         HTTP + socket server, /health, /api/rooms
  data/             LevelDB store (created at runtime, git-ignored)
  public/           Static build of the frontend, served by Express
Frontend/           React app
  src/app/App.jsx   Join screen, workspace, editor wiring, themes
  src/app/App.css   Design tokens and component styles
  dist/             Vite output (git-ignored)
dockerfile          Two-stage build: frontend bundle into the backend image
aws-setup.pdf       Reference notes
docker.pdf          Reference notes
```

`Backend/public` is generated, not source. The server serves it, and it is in
`.gitignore`, so a fresh clone has to build the frontend before the app will
load.

## Requirements

- Node.js 20.19 or newer (Vite 7 requires it). This machine runs Node 26 and
  npm 11.
- npm
- Docker only if you want to run the container image; it is not needed for
  local development.

## Run locally

The frontend talks to the socket server on the same origin it was served
from, so the working local setup is to let the Express backend serve the
built frontend. There is no Vite proxy configured in this repo.

1. Install dependencies in both halves.

```
cd Frontend && npm install
cd ../Backend && npm install
```

2. Build the frontend and copy the output where the server expects it.

```
cd Frontend
npm run build
cd ..
rm -rf Backend/public
cp -r Frontend/dist Backend/public
```

3. Start the server.

```
cd Backend
node server.js
```

Open http://127.0.0.1:3000 (or whatever port you set, see below).

To work on the frontend in isolation you can run `npm run dev` in
`Frontend`, which serves Vite on port 5173. The UI renders, but the editor
cannot reach the socket server from that origin because no proxy is
configured, so live sync will not work until you build and serve through
Express as above.

## Ports and environment

`Backend/server.js` reads:

| Variable        | Default  | Meaning                                         |
| --------------- | -------- | ----------------------------------------------- |
| `PORT`          | `3000`   | HTTP and socket.io port                         |
| `HOST`          | `0.0.0.0`| Bind address                                    |
| `YJS_DATA_DIR`  | `Backend/data` | LevelDB directory for room documents       |

To keep the server on loopback only:

```
HOST=127.0.0.1 PORT=3001 node server.js
```

On this machine port 3000 is already used by another local project
(`Desktop\FISH`), so the app is normally started on 3001:

```
cd Backend
HOST=127.0.0.1 PORT=3001 node server.js
```

Then open http://127.0.0.1:3001. Because the frontend is served by the same
server, changing `PORT` changes both the app URL and the socket URL at once.

Endpoints:

- `GET /health` returns `{ "message": "ok", "success": true }`
- `GET /api/rooms` lists rooms with their current user counts
- Everything else falls back to the built single-page app

## Docker

The provided `dockerfile` is a two-stage image. The first stage builds the
frontend with Node 20 Alpine, the second installs the backend and copies the
built assets to `/app/public`, then runs `node server.js`.

```
docker build -t collabcode .
docker run --rm -p 3000:3000 collabcode
```

The container does not declare `EXPOSE` and has no port mapping of its own,
so the `-p` flag is what publishes it. To reach it on 3001 on this machine:

```
docker run --rm -p 3001:3000 collabcode
```

Notes for anyone running Docker on Windows:

- Docker Desktop needs the WSL2 backend and a running WSL2 distro. This
  machine has an Ubuntu WSL2 distro installed but stopped, so it must be
  started before Docker will work.
- Installing Docker Desktop and enabling its engine requires administrator
  rights and a machine restart, so it is not something the app setup does for
  you.
- `docker` is currently not installed here at all (`docker: command not
  found`), which is why the project is run natively with Node on this
  machine. The Docker files are kept for deployment and for environments that
  do have an engine.
- The data directory is inside the container and is not a volume. Recreating
  the container discards the persisted rooms unless you bind a host folder,
  for example `-v "$(pwd)/Backend/data:/app/data"`.

## Data and persistence

`Backend/data` is the LevelDB store created on first start. It is ignored by
git. Deleting it resets every room to the starter document in
`Backend/server.js`. Each room is keyed by its slugified name, and the
starter document is inserted only when a room's text is empty.

## Notes

- Rooms are identified by a URL query string: `?room=<name>&username=<name>`.
  Anyone holding the link can edit.
- There is no authentication or permissions model. Do not expose a deployment
  to untrusted users without adding access control.
- The join screen, theme, and room name are stored in `localStorage` under
  `collab:` keys.

## Repository

https://github.com/nikkkhil2935/collaborative_IDE
