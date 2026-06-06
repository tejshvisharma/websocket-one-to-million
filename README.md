# From One Socket to Many: Scaling a Chat App with Redis 🚀

<p align="left">
	<img src="https://img.shields.io/badge/Node.js-WebSockets-3C873A?logo=node.js&logoColor=white" alt="Node.js WebSockets badge" />
	<img src="https://img.shields.io/badge/Redis-pub%2Fsub-D82C20?logo=redis&logoColor=white" alt="Redis pub/sub badge" />
	<img src="https://img.shields.io/badge/Docker-Redis-2496ED?logo=docker&logoColor=white" alt="Docker Redis badge" />
</p>

I built a chat app from scratch, hit the single-server wall, and then scaled it horizontally with Redis pub/sub so messages could move cleanly across WebSocket instances.

## Why this mattered

Real-time apps feel simple until you try to keep them alive at scale.

Polling looks easy, but it wastes a lot of bandwidth and server work. The browser keeps asking, “Anything new yet?” even when nothing has changed, so you end up paying for repeated HTTP requests just to simulate real-time updates.

WebSockets fix that by keeping a connection open, but a single server still has limits. Every connection consumes memory, file descriptors, and other OS resources. Once the number of clients climbs, one process starts to sweat, then fail, and eventually crash under load.

I learned that the hard way. The app worked fine when I had a few tabs open, then it got messy fast once I started thinking about real concurrency.

## What I changed

The core idea was to stop treating one server as the center of the universe.

- I ran multiple WebSocket server instances on different ports.
- I used Redis pub/sub to relay messages between those instances.
- When one client sends a message, that server publishes it to Redis.
- Every server subscribed to the same Redis channel receives the message and broadcasts it to its own connected clients.

That turned the app from “one server with a bunch of sockets” into “a small fleet of servers that all stay in sync.”

Here’s the part that finally clicked for me: each server owns its local connections, but Redis makes the message itself portable.

## Architecture

```text
Client A ──▶ WebSocket Server 1 ──▶ Redis pub/sub ──▶ WebSocket Server 2 ──▶ Client B
             ▲                                                  │
             └────────────────── broadcast to local clients ────┘
```

In plain English: a message sent by one client reaches its local server, gets published to Redis, and then gets fanned back out through every other server instance to all connected clients.

## Setup

### 1. Install dependencies

You’ll need Node.js and Docker installed first.

```bash
npm install
```

This project uses:

- `ws` for WebSockets
- `ioredis` for Redis pub/sub

### 2. Start Redis with Docker

The repo includes a small `docker-compose.yaml` for Redis.

```bash
docker compose up -d
```

If your setup still uses the older command, this works too:

```bash
docker-compose up -d
```

### 3. Start a WebSocket server instance

The server reads the `PORT` environment variable. If you don’t set one, it defaults to `9000`.

On Windows `cmd`, open separate terminals and run:

```bash
set PORT=9000 && node src/index.js
```

```bash
set PORT=9001 && node src/index.js
```

You can keep adding ports if you want to simulate more instances.

If you prefer PowerShell, the same idea works with `$env:PORT=9000; node src/index.js`.

### 4. Open the app in the browser

Visit each running server directly:

- `http://localhost:9000`
- `http://localhost:9001`

Open the same page in multiple tabs and send messages from one tab. You should see them show up everywhere, even when the tabs are connected to different server instances.

## Key takeaways

- WebSocket connections are stateful, which makes scaling very different from stateless HTTP requests.
- A single server can hit memory and file descriptor limits faster than you expect.
- Redis pub/sub is a clean way to move messages between servers without tightly coupling them.
- Horizontal scaling is less about one “big” server and more about making several small servers behave like one system.
- I initially thought the tricky part would be Redis, but the real challenge was understanding where the connection state actually lived.

## A small note on the code

The server keeps the Redis subscriber and publisher separate, which made the flow easier for me to reason about while I was learning. The browser connects to whichever instance it landed on, and once Redis gets involved, every instance can stay in the conversation without sharing direct socket state.

## Why this project matters to me

This one made real-time scaling feel concrete instead of theoretical. I didn’t just read about WebSocket limits or Redis pub/sub, I hit the pain points myself and worked through them.

That matters to me because it shows I can take a messy, real-world scalability problem, break it down, and build something that holds up better under pressure. That’s a skill I’m eager to bring to my next role.
