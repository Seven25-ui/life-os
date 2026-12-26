# 🧠 Life OS — All-in-One Personal Dashboard

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-green?logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![License](https://img.shields.io/badge/License-MIT-yellow)

> A modern, all-in-one personal productivity dashboard built with Next.js, Supabase, and Tailwind CSS. Manage your notes, tasks, bookmarks, calendar, goals, journal, and habits — all in one place.

## 🚀 Live Demo

👉 **[life-os-dun-omega.vercel.app](https://life-os-dun-omega.vercel.app)**

## ✨ Features

- **🔐 Authentication** — Secure signup/login via Supabase Auth
- **📊 Dashboard** — Overview of stats across all modules + recent activity
- **📝 Notes** — Create, edit, delete, tag, filter by tag, and sort
- **✅ Tasks** — Manage to-dos with priorities, due dates, filters, and edit support
- **🔖 Bookmarks** — Save links with descriptions, tags, filter, and sort
- **📅 Calendar** — View tasks by due date
- **🎯 Goals** — Track long-term goals with progress bars (0–100%)
- **📓 Journal** — Daily entries with mood tracking
- **🔥 Habits** — Track daily habits with streaks
- **🔍 Global Search** — Search notes, tasks, and bookmarks (Ctrl + K)
- **🔔 Toast Notifications** — Feedback for every action
- **📱 Mobile Responsive** — Hamburger sidebar for small screens
- **🌙 Dark Theme** — Premium dark UI with gradient accents

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Backend / DB | Supabase (Postgres + Auth + RLS) |
| Icons | Lucide React |
| Notifications | Sonner |
| Deployment | Vercel |

## ⚙️ Getting Started

### 1. Clone the repo

    git clone https://github.com/Seven25-ui/life-os.git
    cd life-os

### 2. Install dependencies

    npm install

### 3. Setup environment variables

Create a `.env.local` file in the root:

    NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
    NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

### 4. Setup Supabase database

Run the SQL in Supabase → SQL Editor to create tables (notes, tasks, bookmarks, goals, journal, habits) with Row Level Security enabled.

### 5. Run development server

    npm run dev

Open [http://localhost:3000](http://localhost:3000).

## 📁 Project Structure

    life-os/
    ├── app/
    │   ├── (app)/
    │   │   ├── dashboard/
    │   │   ├── notes/
    │   │   ├── tasks/
    │   │   ├── bookmarks/
    │   │   ├── calendar/
    │   │   ├── goals/
    │   │   ├── journal/
    │   │   ├── habits/
    │   │   └── layout.tsx
    │   ├── login/
    │   ├── signup/
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    │   ├── Sidebar.tsx
    │   ├── SearchModal.tsx
    │   └── ThemeToggle.tsx
    ├── lib/
    │   └── supabase.ts
    └── package.json

## 📸 Screenshots

Add screenshots inside a `screenshots/` folder in the repository:

| Dashboard | Notes |
|---|---|
| ![Dashboard](screenshots/dashboard.png) | ![Notes](screenshots/notes.png) |

## 📄 License

MIT © Seven25-ui