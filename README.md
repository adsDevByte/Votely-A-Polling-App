# Votely 🗳️

A full-stack real-time poll platform built with the MERN stack + Vite.

## ✨ Features

- **Create Polls** – Multi-question polls with single-option selection
- **Mandatory/Optional Questions** – Mark each question as required or optional
- **Anonymous or Authenticated** – Choose whether respondents must log in
- **Expiry System** – Polls auto-close after the set deadline
- **Unique Share Links** – Every poll gets a short shareable URL
- **Analytics Dashboard** – Live response counts, option breakdowns, timelines
- **Publish Results** – Make final results publicly viewable
- **Real-time Updates** – WebSocket (Socket.io) powered live analytics

## 🛠 Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, Vite, React Router v6     |
| Charts   | Recharts                            |
| Realtime | Socket.io-client                    |
| Backend  | Node.js, Express                    |
| Database | MongoDB, Mongoose                   |
| Auth     | JWT (jsonwebtoken) + bcryptjs       |
| Realtime | Socket.io                           |

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://localhost:27017/pollify`) or a MongoDB Atlas URI

### Installation

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/pollify.git
cd pollify

# Install all dependencies
npm run install:all
```

### Configuration

```bash
# Copy server env file and fill in your values
cp server/.env.example server/.env
```

Edit `server/.env`:
```
PORT=3001
MONGO_URI=mongodb://localhost:27017/pollify
JWT_SECRET=your_secret_key_here
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### Development

```bash
# Run both server and client concurrently
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001/api

### Production Build

```bash
npm run build   # Builds client to client/dist
npm start       # Starts Express server
```

## 📁 Project Structure

```
Votely/
├── server/
│   └── src/
│       ├── models/        # Mongoose models (User, Poll, Response)
│       ├── routes/        # Express routes (auth, polls, responses)
│       ├── middleware/    # JWT auth middleware
│       ├── socket/        # Socket.io event handlers
│       └── index.js       # Server entry point
├── client/
│   └── src/
│       ├── pages/         # React pages
│       ├── components/    # Shared components (Navbar)
│       ├── context/       # AuthContext
│       └── utils/         # API client, Socket utility
├── package.json           # Root scripts with concurrently
└── README.md
```

## 📡 API Endpoints

| Method | Route                        | Auth     | Description              |
|--------|------------------------------|----------|--------------------------|
| POST   | /api/auth/register           | Public   | Register new user        |
| POST   | /api/auth/login              | Public   | Login                    |
| GET    | /api/auth/me                 | Required | Get current user         |
| POST   | /api/polls                   | Required | Create poll              |
| GET    | /api/polls/my                | Required | Get creator's polls      |
| GET    | /api/polls/share/:token      | Optional | Get poll by share token  |
| GET    | /api/polls/:id               | Required | Get poll by ID           |
| PUT    | /api/polls/:id               | Required | Update poll              |
| DELETE | /api/polls/:id               | Required | Delete poll              |
| POST   | /api/polls/:id/publish       | Required | Publish results          |
| GET    | /api/polls/:id/analytics     | Required | Get analytics            |
| POST   | /api/responses/:token        | Optional | Submit response          |

## 🔌 WebSocket Events

| Event           | Direction       | Description                        |
|-----------------|-----------------|------------------------------------|
| join:poll       | Client → Server | Join a poll room for live updates  |
| leave:poll      | Client → Server | Leave a poll room                  |
| response:new    | Server → Client | New response submitted             |
| poll:published  | Server → Client | Poll results published             |

## 📜 License

MIT
