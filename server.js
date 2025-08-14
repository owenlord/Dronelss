const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

// In-memory storage for patches (in production, use a database)
let patches = [];
let currentPatch = {
  id: uuidv4(),
  name: "Initial Ambient Drone",
  parameters: {
    frequency: 220,
    modulation: 0.5,
    reverb: 0.3,
    delay: 0.2,
    filter: 0.7,
    volume: 0.8
  },
  createdAt: new Date(),
  contributors: []
};

patches.push(currentPatch);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Send current patch to new user
  socket.emit('currentPatch', currentPatch);
  
  // Send all patches
  socket.emit('allPatches', patches);
  
  // Handle parameter updates
  socket.on('updateParameters', (newParams) => {
    currentPatch.parameters = { ...currentPatch.parameters, ...newParams };
    currentPatch.contributors.push({
      id: socket.id,
      timestamp: new Date()
    });
    
    // Broadcast to all connected users
    io.emit('patchUpdated', currentPatch);
  });
  
  // Handle saving new patches
  socket.on('savePatch', (patchData) => {
    const newPatch = {
      id: uuidv4(),
      name: patchData.name,
      parameters: patchData.parameters,
      createdAt: new Date(),
      contributors: [{
        id: socket.id,
        timestamp: new Date()
      }]
    };
    
    patches.push(newPatch);
    io.emit('patchSaved', newPatch);
    io.emit('allPatches', patches);
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// API endpoints
app.get('/api/patches', (req, res) => {
  res.json(patches);
});

app.get('/api/current-patch', (req, res) => {
  res.json(currentPatch);
});

app.post('/api/patches', (req, res) => {
  const newPatch = {
    id: uuidv4(),
    name: req.body.name,
    parameters: req.body.parameters,
    createdAt: new Date(),
    contributors: []
  };
  
  patches.push(newPatch);
  io.emit('patchSaved', newPatch);
  res.json(newPatch);
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
