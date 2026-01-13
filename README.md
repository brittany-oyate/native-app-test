# Mobile Recipe Discovery (Expo + React Native + Expo Web)

Mobile-first recipe discovery app that fetches a **random recipe** from **TheMealDB**:
`https://www.themealdb.com/api/json/v1/1/random.php`

## Features

- **Home screen**: shows a random recipe
- **New Random Recipe button**: fetches another recipe
- **Recipe card**:
  - name
  - image
  - category
  - ingredients list
  - instructions
- **Loading state** while fetching
- **Error handling** if the request fails
- **Mobile-first styling** (single-column, touch-friendly, rounded cards)
- **Expo Web ready**: max width 430px and centered on web

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npx expo start
```

## Web export (static)

This project supports static web export (required for Vercel):

```bash
npm run export:web
```

Expo will output the static site to `dist/`.

## Deploy to Vercel

- **Build command**: `npm run export:web`
- **Output directory**: `dist`

These are already configured in `vercel.json`.

## Where the app code lives

- The main app is implemented in `App.tsx` with clear inline comments.

