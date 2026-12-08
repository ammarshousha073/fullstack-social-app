# orbit. — full-stack social app

A complete social network: my own **Node.js + TypeScript API** and my own **React web app**,
talking over REST, GraphQL and WebSockets. Posts, reactions, comments, friends and
real-time direct and group chat, in a light and a dark theme, from phone to desktop.

![orbit, home in dark mode](frontend/docs/screenshots/home-dark.png)

| Real-time group chat | Profile, light theme |
| --- | --- |
| ![Messages](frontend/docs/screenshots/messages.png) | ![Profile](frontend/docs/screenshots/profile.png) |

<p align="center">
  <img src="frontend/docs/screenshots/mobile-home.png" width="250" alt="Mobile home" />
  &nbsp;&nbsp;
  <img src="frontend/docs/screenshots/mobile-chat.png" width="250" alt="Mobile chat" />
</p>

## What's inside

| Folder | What it is | Stack |
| --- | --- | --- |
| [`backend/`](backend) | REST + GraphQL + Socket.IO API | Express 5, TypeScript, MongoDB (Mongoose), Redis, Zod, JWT, GraphQL, Socket.IO, AWS S3, Firebase |
| [`frontend/`](frontend) | The orbit. web app | React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, Socket.IO client |

## Features

- **Auth:** sign up with email OTP, Google sign-in, access and refresh tokens, log out on one device or all of them
- **Posts:** images, audience control (public, friends, only me), editing
- **Reactions:** like, love, haha, sad, angry
- **Comments:** comments with threaded replies
- **Friends:** search, friend requests, suggestions
- **Chat:** direct and group messages in real time. Each user's live sockets are tracked in Redis, so a message reaches every open device
- **Profiles:** avatar and cover images stored on S3
- **Themes:** Paper (light) and Plum (dark), fully responsive

## Architecture

```
React web app  ──  REST · GraphQL · WebSockets  ──>  Express 5 API
                                                     ├── MongoDB   (data)
                                                     ├── Redis     (OTP, sessions, live sockets)
                                                     └── AWS S3    (images)
```

## Run it locally

You need Node.js 20+, MongoDB and Redis running locally.

```bash
git clone https://github.com/ammarshousha073/fullstack-social-app.git
cd fullstack-social-app

# 1. API on http://localhost:3000
cd backend
npm install
cp .env.example .env.development   # fill in your own values
npm run start:dev

# 2. Web app on http://localhost:5173 (in a second terminal)
cd frontend
npm install
cp .env.example .env               # VITE_API_URL=http://localhost:3000
npm run dev
```

Each folder has its own README with the details: [backend](backend/README.md) · [frontend](frontend/README.md).

## Author

**Ammar Shousha** · [GitHub](https://github.com/ammarshousha073)
