# Ronda

A night patrol board for an Indonesian neighbourhood: one sodium-lamp beam on a dark block plan, times
at every post, reports filed by the people walking.

![Dasbor Digital Ronda](public/readme/hero.png)

## What it does

- `/` dashboard: who is walking which route, how many posts were checked this hour, the newest
  resident reports, and a panic button that counts down thirty seconds.
- `/patroli` pick a route, name the crew, start the round, close it when they are back at the post.
- `/lapor` file a report: type, description, location, optional photo link, validated before it
  enters the feed.
- `/komunitas` the resident feed, announcements from the post, and the night roster.

The plan is a live control: pick a post on the dashboard and the beam moves to it; on `/lapor` the same plan fills the location field.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

Or `npm run build && npm start` for the production build.

## Notes

Data is sample data held in memory in `src/lib/store.ts`; a reload starts over, nothing leaves the
browser and no notification reaches anyone. The emergency button records a line locally and says so.

Built with Next.js 16, React 19, Tailwind 4 and Zustand. Type: Big Shoulders Display (800) for headlines and numbers, Atkinson Hyperlegible Next for text and Atkinson Hyperlegible Mono for times, self-hosted through Fontsource. The map uses Leaflet with CARTO dark tiles over OpenStreetMap data.
