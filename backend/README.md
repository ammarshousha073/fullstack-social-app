# Social App — Backend

A social media REST + GraphQL + realtime API built with **Node.js, Express 5 and TypeScript**.

The web app that uses this API lives in **[orbit-web](https://github.com/ammarshousha073/orbit-web)** (React + TypeScript).

![orbit web app](https://raw.githubusercontent.com/ammarshousha073/orbit-web/main/docs/screenshots/home-dark.png)

## Features

- **Authentication** — signup / login, email confirmation with OTP, Google sign-in, access & refresh tokens, logout from one or all devices
- **Users** — profile, profile & cover images, update profile, freeze / restore / hard delete accounts (role based)
- **Friends** — send, accept and cancel friend requests
- **Posts** — create / update posts with attachments, privacy (public, friends, only me), mentions, reactions (like, love, haha, sad, angry)
- **Comments** — comments and replies on posts
- **Chat** — one-to-one and group chat in realtime with Socket.IO
- **GraphQL** — profile, posts and reactions through `/graphql`
- **Notifications** — push notifications with Firebase Cloud Messaging
- **Storage** — file uploads to AWS S3 with pre-signed URLs

## Tech stack

Express 5 · TypeScript · MongoDB (Mongoose) · Redis · Zod · JWT · Socket.IO · GraphQL · AWS S3 · Firebase Admin · Multer · Nodemailer

## Getting started

```bash
npm install
cp .env.example .env.development   # fill in your values
npm run start:dev
```

Add your Firebase service account file at `src/config/firebase-adminsdk.json`.

## API

The Postman collection is in [`postman/`](postman).

| Module  | Base path               |
|---------|-------------------------|
| Auth    | `/auth`                 |
| User    | `/user`                 |
| Post    | `/post`                 |
| Comment | `/post/:postId/comment` |
| Chat    | `/chat`                 |
| GraphQL | `/graphql`              |

## Author

**Ammar Shousha**
