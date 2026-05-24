server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(path.join(__dirname, 'public')));

let waitingUsers = [];

io.on('connection', (socket) => {
    socket.on('find-match', () => {
        if (socket.currentRoom) {
            socket.to(socket.currentRoom).emit('peer-left');
            socket.leave(socket.currentRoom);
            socket.currentRoom = null;
        }

        if (waitingUsers.length > 0) {
            const peer = waitingUsers.shift();
            const roomName = `room-${socket.id}-${peer.id}`;
            
            socket.join(roomName);
            peer.join(roomName);

            socket.currentRoom = roomName;
            peer.currentRoom = roomName;

            io.to(socket.id).emit('matched', { isInitiator: true });
            io.to(peer.id).emit('matched', { isInitiator: false });
        } else {
            waitingUsers.push(socket);
        }
    });

    socket.on('signal', (data) => {
        if (socket.currentRoom) {
            socket.to(socket.currentRoom).emit('signal', data);
        }
    });

    socket.on('disconnect', () => {
        if (socket.currentRoom) {
            socket.to(socket.currentRoom).emit('peer-left');
        }
        waitingUsers = waitingUsers.filter(user => user.id !== socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
