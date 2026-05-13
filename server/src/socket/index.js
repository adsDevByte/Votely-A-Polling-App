const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Join a poll room for live updates
    socket.on('join:poll', (pollId) => {
      socket.join(pollId);
      console.log(`Socket ${socket.id} joined poll room: ${pollId}`);
    });

    socket.on('leave:poll', (pollId) => {
      socket.leave(pollId);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
};

module.exports = socketHandler;
