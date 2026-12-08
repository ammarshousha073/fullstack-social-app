# orbit. — social app (frontend)

A full social network web app built with React and TypeScript, connected to my
[Express + MongoDB backend](https://github.com/ammarshousha073/social-app).
Posts, reactions, comments, friends, and real-time chat (direct and group) over Socket.IO,
with a light ("Paper") and dark ("Plum") theme and a layout that works from phone to desktop.

![Home, dark](docs/screenshots/home-dark.png)

| Light theme | Real-time group chat |
| --- | --- |
| ![Home, light](docs/screenshots/home-light.png) | ![Messages](docs/screenshots/messages.png) |
| **Profile** | **People** |
| ![Profile](docs/screenshots/profile.png) | ![People](docs/screenshots/people.png) |

<p align="center">
  <img src="docs/screenshots/mobile-home.png" width="260" alt="Mobile home" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-chat.png" width="260" alt="Mobile chat" />
</p>

## Features

- **Accounts** — sign up, email OTP confirmation, log in, log out on this device or everywhere, freeze account
- **Feed** — create posts with images and an audience (everyone, friends, only me), edit your posts, copy text
- **Reactions** — like or pick a reaction, with a live summary on each post
- **Comments and replies** — threaded one level deep
- **Friends** — search people, send, confirm or delete friend requests, suggestions in the side rail
- **Profiles** — avatar and cover upload (stored on S3), friends count, the person's posts
- **Messages** — direct and group chats in real time with Socket.IO, inbox with last message
- **Themes** — Paper (light) and Plum (dark), saved per browser
- **Responsive** — sidebar on desktop, icon rail on tablet, bottom navigation on mobile

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · TanStack Query · React Router 7 · Axios · Socket.IO client · lucide icons

## Getting started

You need the [backend](https://github.com/ammarshousha073/social-app) running first (default `http://localhost:3000`).

```bash
git clone https://github.com/ammarshousha073/orbit-web.git
cd orbit-web
npm install
cp .env.example .env      # set VITE_API_URL to your backend URL
npm run dev               # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | start the dev server |
| `npm run build` | type-check and build to `dist/` |
| `npm run preview` | serve the production build |
| `npm run lint` | lint with oxlint |

## Project structure

```
src/
  pages/        Feed, People, Messages, Profile, Settings, Auth (login, signup, confirm)
  components/   Shell (navigation), Composer, PostCard, Comments, RightRail, ui (design system)
  lib/          api client and token refresh, react-query hooks, socket, theme, types
  context/      auth provider
```

## Author

**Ammar Shousha** — [GitHub](https://github.com/ammarshousha073)
