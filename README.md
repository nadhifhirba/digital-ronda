# Digital Ronda

A night patrol board for an Indonesian neighbourhood: one torch beam on a dark block plan, times
around the rim, reports filed by the people walking.

![Dasbor Digital Ronda](public/readme/hero.png)

## What it does

- `/` dashboard: who is walking which route, how many posts were checked this hour, the newest
  resident reports, and a panic button that counts down thirty seconds.
- `/patroli` pick a route, name the crew, start the round, close it when they are back at the post.
- `/lapor` file a report: type, description, location, optional photo link, validated before it
  enters the feed.
- `/komunitas` the resident feed, announcements from the post, and the night roster.

The plan on the dashboard is a live control: pick a post from the rail and the beam moves to it.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

Or `npm run build && npm start` for the production build.

## Notes

Data is sample data held in memory in `src/lib/store.ts`; a reload starts over, nothing leaves the
browser and no notification reaches anyone. The emergency button records a line locally and says so.

Built with Next.js 16, React 19, Tailwind 4 and Zustand. Type: Barlow Condensed, Hanken Grotesk,
JetBrains Mono, all through `next/font`.
