import http from 'http';
import { WebSocketServer } from 'ws';
import  path  from 'path';
import fs from 'fs/promises'
import { redisPublisher, redisSubscriber } from './redisConnection.js';
const PORT = process.env.PORT || 9000;

const server = http.createServer(async (req, res) => {
    const file = await fs.readFile(path.resolve('./src/index.html'), 'utf-8');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html');
    res.end(file);
});

const wss = new WebSocketServer({ server });

const REDIS_CHANNEL = 'ws-messages';
redisSubscriber.subscribe(REDIS_CHANNEL);

redisSubscriber.on('message', (channel, message) => {
    console.log('Received message from Redis:', message);
    if(channel !== REDIS_CHANNEL) return;
    wss.clients.forEach((client) => {
        client.send(message);
    });
});
wss.on('connection', (ws) => {
    console.log('Client connected...');

    ws.onopen = () => {
        ws.send('Hello, WebSocket client!');
    };

    ws.on('close', () => {
        console.log('Client disconnected...');
    });

    ws.on('message', async (message) => {
    //    Relay the message to the broker...
    await redisPublisher.publish( REDIS_CHANNEL, message.toString());
    });
})
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});