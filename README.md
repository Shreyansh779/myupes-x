# MyUPES‑X ✨

A faster, friendlier, **unofficial student client** for the UPES SLCM / MyUPES
portal (`myupes-beta.upes.ac.in`), rebuilt from scratch in **React Native (Expo)**
with a bold, animated, gen‑Z interface.

> Independent student project. Not affiliated with or endorsed by UPES.
> Talks to the same backend the official app uses; you log in with your own
> UPES credentials. Includes a **demo mode** so you can explore without logging in.

## What's inside

- 🔐 **OAuth2 SSO login** (same token flow as the official app) + demo mode
- 🏠 **Dashboard** — attendance ring, fee dues, quick access, today's classes
- ✅ **Attendance** — overall + per‑course, "how many you can skip / must attend"
- 🗓️ **Timetable** — day‑by‑day schedule
- 💳 **Fees & Payments** — dues, history, receipts (Paytm gateway)
- 📣 **Circulars**, 🔔 **Notifications**, 📅 **Calendar**, 💼 **Placements**,
  🎓 **Program progress**, 🧾 **Service requests**
- 🌗 Automatic light/dark, glassmorphism, spring animations, haptics

## Build the IPA on GitHub (no Mac needed)

This repo ships a GitHub Actions workflow that compiles an **unsigned `.ipa`**
on a macOS runner — no Apple Developer account required.

1. Create a new GitHub repo and push this project to it.
2. Go to the repo's **Actions** tab → **Build unsigned iOS IPA** → **Run workflow**.
   (It also runs automatically when you push a `v*` tag.)
3. When the run finishes (~15 min), open it and download the
   **`MyUPES-X-unsigned-ipa`** artifact. Unzip it to get `MyUPES-X-unsigned.ipa`.

### Install the IPA on your iPhone

The `.ipa` is unsigned, so use any sideloading tool that re‑signs with your Apple ID:

- **AltStore / SideStore** (on‑device, auto‑refresh) — recommended
- **Sideloadly** (Windows/Mac desktop) → plug in iPhone, drag the `.ipa`, sign in
- **ESign / Feather** (on‑device, needs a certificate)

Free Apple IDs re‑sign apps for 7 days (AltStore/SideStore refresh them in the
background). A paid Developer account gives a 1‑year signature.

## Run locally (dev)

```bash
npm install
npx expo start        # press i for iOS simulator (needs a Mac), or scan in Expo Go*
```

\* Expo Go can't load the custom native modules (blur, svg, reanimated 4) fully —
use a dev build or the sideloaded IPA for the real thing.

## Going live (real UPES data)

Just log in — enter your **Student ID + password** on the login screen, exactly
like the official app. **No WebView, no pasted keys, no secrets in the app.** The
flow was reverse‑engineered from the original and verified against the live server:

1. `POST sso/api/account/oauth2/token` with headers `x-applicationname: oneportal`,
   `x-requestfrom: mobile` and body `{UserId, Password, Captcha:"-"}` → access +
   refresh tokens. (No client_id/secret needed — those are web‑only.)
2. `connect-portal/api/studentloginbasicinfo` → your student GUID + numeric UserId.
3. All data calls → `https://myupes-beta.upes.ac.in/apigateway/<path>` with
   `Authorization: Bearer …`, `x-applicationname: connectportal`,
   `x-requestfrom: mobile`, `x-studentUniqueId: <GUID>`.

Verified live endpoints mapped to real response shapes: profile, attendance
(`student-attendance/studentattendancesummary`), fees, program progress,
notifications. The rest are live‑first with a demo fallback so the UI always renders.
Auth + token refresh live in `src/api/client.ts`.

**Demo mode** ("Explore in demo mode") shows sample data with no login — handy for
screenshots or trying the UI.

## Project layout

```
src/
  api/        endpoints, typed client (auth + refresh), services, demo data
  components/ glass cards, gradient buttons, progress ring, skeletons…
  store/      auth context
  theme/      design tokens (UPES pink #C40150 + gradients), light/dark
  app/        expo-router screens
    (tabs)/   Home · Attendance · Timetable · Fees · Profile
    + login, circulars, circular/[id], notifications, calendar,
      placements, progress, service-requests
```

## Tech

Expo SDK 58 · React Native 0.88 (New Architecture) · expo-router · Reanimated 4 ·
expo-linear-gradient · expo-blur · react-native-svg.
