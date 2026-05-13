import { io } from 'socket.io-client';

const socket = io('/', { autoConnect: false, transports: ['websocket'] });

export const joinPoll = (pollId) => {
  if (!socket.connected) socket.connect();
  socket.emit('join:poll', pollId);
};

export const leavePoll = (pollId) => {
  socket.emit('leave:poll', pollId);
};

export default socket;
