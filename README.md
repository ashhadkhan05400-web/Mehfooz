# Mehfooz 🩸🚑

**Every minute can save a life.**

Mehfooz is a full-stack emergency response and blood donation web app built for Karachi. It connects people who need urgent blood or ambulance help with nearby donors, verified ambulances, major hospitals, and a medical coordination team—with full **English / Urdu** language support.

**Live Demo:** [mehfooz-theta.vercel.app](https://mehfooz-theta.vercel.app)

---

## Features

- **Emergency Requests** — Request blood (by blood group and hospital) or an ambulance with live status tracking (`new` → `accepted` → `on the way` → `closed`).
- **Urdu Voice Note Support** — Record an Urdu voice note and extract structured request details using the Gemini API.
- **Blood Donor Network** — Register as a donor, browse compatible donors, and offer to donate on active blood requests while keeping phone numbers private.
- **Ambulance Directory** — Submit ambulances for team verification and view quick-dial helplines (Edhi `115`, Chhipa `1020`, Rescue `1122`).
- **Interactive Nearby Map** — View hospitals, verified ambulances, and approximate donor locations around Karachi using Leaflet & OpenStreetMap.
- **Donor Leaderboard & Rewards** — Earn 100 points per confirmed donation and redeem points for rewards.
- **Medical Team Dashboard** — PIN-protected portal to verify ambulances, match donors, contact them via WhatsApp, advance request statuses, and confirm donations.
- **English / Urdu Toggle** — Switch the entire UI between English and Urdu seamlessly.

---

## Tech Stack

- **Frontend:** React, Vite, Leaflet (`OpenStreetMap`), CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas (with automatic local `data.json` fallback when no `MONGODB_URI` is set)
- **AI:** Google Gemini API (`gemini-flash-latest`) for Urdu voice-to-request parsing
- **Deployment:** Vercel (frontend + serverless Express API via `api/index.js`)

---

## Project Structure

```text
Mehfooz/
├── api/
│   └── index.js        # Vercel serverless entry point for Express
├── src/
│   ├── main.jsx        # React application & pages
│   ├── style.css       # App styling
│   └── urdu.js         # Urdu translation helper & DOM walker
├── index.html          # Vite HTML entry
├── server.js           # Express API, MongoDB sync & static serving
├── vercel.json         # Vercel API rewrite rules
├── package.json
└── vite.config.js
