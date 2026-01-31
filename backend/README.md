# Angular Chat Backend

Express API that accepts messages and broadcasts them via Pusher so the Angular app updates in real time.

## Quick start

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Run the server**
   ```bash
   npm start
   ```
   Server runs at **http://localhost:8000**.

3. **Test**
   - Open the Angular app at http://localhost:4200 and send a message.
   - Without Pusher credentials, the POST will succeed and your message will appear (the frontend shows it when the request fails as a fallback; with the backend running, the request succeeds and the input clears).

## Real-time with Pusher

To have messages appear in real time for all users (and for the sender via Pusher instead of only on POST success), add Pusher credentials:

1. Go to [Pusher Dashboard](https://dashboard.pusher.com) and create an app (or use the one whose key is `25291c0752d6089a660c`).
2. Copy **App ID**, **Key**, **Secret**, and **Cluster** (e.g. `eu`).
3. In the `backend` folder, copy `.env.example` to `.env`:
   ```bash
   copy .env.example .env
   ```
4. Edit `.env` and set:
   - `PUSHER_APP_ID`
   - `PUSHER_KEY` (e.g. `25291c0752d6089a660c`)
   - `PUSHER_SECRET`
   - `PUSHER_CLUSTER` (e.g. `eu`)
5. Restart the backend: `npm start`.

## API

- **POST /api/messages**  
  Body: `{ "username": "string", "message": "string" }`  
  Responds with the created message and triggers a Pusher event on channel `chat` with event `message`.

- **GET /api/health**  
  Returns `{ "ok": true }` to check that the backend is running.
