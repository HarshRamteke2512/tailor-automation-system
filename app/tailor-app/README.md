# Tailor Shop (mobile)

React Native mobile app (Expo) for a tailor-shop workflow. Built with Expo, TypeScript, and expo-router.

## Tech stack
- Expo (React Native)
- TypeScript
- expo-router
- @tanstack/react-query
- react-native-gesture-handler, react-native-safe-area-context
- Expo Google Fonts

## Project structure (important files)
- `app/` — router routes and screens
- `app/_layout.tsx` — app root layout and providers
- `app/(tabs)/` — tabbed layout and screens
- `components/` — UI components and error boundary
- `context/` — React contexts: `AuthContext`, `ApiConfigContext`, `OrderContext`
- `hooks/` — custom hooks like `useColors`
- `constants/colors.ts` — color palette

## Prerequisites
- Node.js (16+)
- npm or yarn
- Expo CLI (`npm i -g expo-cli`) or use `npx expo` commands
- If pushing to GitHub you'll need Git configured and credentials (SSH or HTTPS)

## Setup (local)

1. Install dependencies

```bash
cd tailor-shop-mobile
npm install
```

2. Start the dev server

```bash
npx expo start
```

3. Run typecheck

```bash
npm run typecheck
```

## Common tasks
- Run the app on Android emulator: `npx expo run:android` (or use Expo Go)
- Run the app on web: `npx expo start --web`

## Git / GitHub
This project was pushed to `https://github.com/prajwal-belekar/tailor-app`.

To push changes:

```bash
git add .
git commit -m "your message"
git push
```

## Notes
- Fonts are loaded at app startup (see `app/_layout.tsx`).
- Uses React Query for remote data caching.

If you'd like, I can add a `CONTRIBUTING.md`, GitHub Actions CI workflow, or a more detailed README with screenshots.

