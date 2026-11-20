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

Tap **Continue with UPES** on the login screen. The app opens the real UPES
single‑sign‑on page in an in‑app WebView; you log in there (with reCAPTCHA, same
as the website). Once the portal loads, on‑device JavaScript captures the
`AccessToken`, your student id, and the gateway headers the API requires, hands
them to the app, and you land on your real dashboard. **Nothing is pasted and no
secret is baked into the app** — every credential is read at runtime on your
device (`src/app/webview-login.tsx`).

The data layer (`src/api/`) then calls the live gateway directly:

- Base: `https://myupes-beta.upes.ac.in/apigateway/`
- Headers: `Authorization: Bearer …`, `x-applicationname`, `x-requestfrom`,
  `x-appsecret`, `x-studentUniqueId`, `Accept`
- Verified live endpoints mapped to real response shapes: profile
  (`connect-portal/api/studentloginbasicinfo`), attendance
  (`student-attendance/studentattendancesummary`), fees
  (`financeintegrations/api/getstudentschedulepaywithdueamt`), program progress,
  notifications. Others are live‑first with a demo fallback so the UI always renders.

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
