# Life OS - All-in-One Personal Dashboard

Modern, full-stack personal productivity dashboard built with Next.js 16, Supabase, and Tailwind CSS. Manage notes, tasks, bookmarks, calendar, goals, journal, habits, recipes, expenses, music, gallery, tetris, daily reads, and profile in one place.

## Live Demo

- Production: https://life-os-dun-omega.vercel.app
- Repository: https://github.com/Seven25-ui/life-os

## Screenshots

| Dashboard | Calendar |
|---|---|
| ![Dashboard](screenshots/dashboard.png) | ![Calendar](screenshots/calendar.png) |

| Notes | Tasks |
|---|---|
| ![Notes](screenshots/notes.png) | ![Tasks](screenshots/tasks.png) |

| Profile |
|---|
| ![Profile](screenshots/profile.png) |

## Features

- **Authentication** - Signup, login, logout via Supabase Auth
- **Dashboard** - Stats, recent notes, active tasks, mini calendar, profile header with avatar
- **Notes** - Create, edit, delete, tag, filter, sort
- **Tasks** - Priorities, due dates, filters, complete toggle, edit
- **Bookmarks** - Save links with tags, filter, sort
- **Calendar** - Full month grid, color-coded tasks, selected day details, today highlight
- **Goals** - Progress bars 0-100%
- **Journal** - Daily entries with mood tracking
- **Habits** - Daily streaks
- **Recipes** - Title, ingredients, instructions, tags
- **Expenses** - Amount, category, date, notes, summary stats, spending by category
- **Music Player** - YouTube links and direct MP3 URLs, playlists, shuffle, repeat, favorites, mini floating widget
- **Gallery** - Photo upload with compression, masonry grid, captions, full view modal, drag-drop
- **Tetris** - Classic block stacking with sound effects, extreme background music, particle effects, touch controls, 2D mountain background
- **Daily Reads** - 60 stories across 6 categories with Load More and full modal view
- **Profile** - Display name, bio, avatar upload via Supabase Storage
- **Global Search** - Ctrl + K search across notes, tasks, bookmarks, recipes, expenses, music, gallery
- **Toast Notifications** - Sonner feedback on actions
- **Mobile Responsive** - Hamburger sidebar on small screens
- **Clean Dark Theme** - Gradient accents, blurred glow background
- **PWA** - Installable on mobile devices

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- Supabase (Postgres, Auth, Storage, RLS)
- Lucide React icons
- Sonner toast notifications
- Vercel deployment

## Database Tables

- notes
- tasks
- bookmarks
- goals
- journal
- habits
- recipes
- expenses
- music
- playlists
- gallery
- profiles

All tables use Row Level Security (RLS) with policies restricting access to the authenticated user.

## Storage

- Bucket: `avatars` (public)
- Bucket: `life-os-gallery` (public)
- Policies: public select, authenticated insert/update/delete

## Getting Started

1. Clone repository:

       git clone https://github.com/Seven25-ui/life-os.git
       cd life-os

2. Install dependencies:

       npm install

3. Create `.env.local`:

       NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
       NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

4. Run Supabase SQL migrations to create tables and RLS policies.

5. Start dev server:

       npm run dev

6. Open http://localhost:3000

## Deploy to Vercel

1. Import repository on Vercel.
2. Add environment variables:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
3. Deploy.
4. In Supabase Authentication URL Configuration set:
   - Site URL: https://life-os-dun-omega.vercel.app
   - Redirect URLs: https://life-os-dun-omega.vercel.app/**

## Project Structure

    life-os/
      app/
        (app)/
          dashboard/page.tsx
          notes/page.tsx
          tasks/page.tsx
          bookmarks/page.tsx
          calendar/page.tsx
          goals/page.tsx
          journal/page.tsx
          habits/page.tsx
          recipes/page.tsx
          expenses/page.tsx
          music/page.tsx
          games/page.tsx
          gallery/page.tsx
          profile/page.tsx
          about/page.tsx
          terms/page.tsx
          privacy/page.tsx
          contact/page.tsx
          layout.tsx
        login/page.tsx
        signup/page.tsx
        layout.tsx
        page.tsx
      components/
        Sidebar.tsx
        SearchModal.tsx
        StoriesWidget.tsx
        MiniMusicWidget.tsx
        MusicPlayerProvider.tsx
        Footer.tsx
      lib/
        supabase.ts
        stories.ts

## License

MIT (c) Seven25-ui - Created by Aloy & Se7en Team
