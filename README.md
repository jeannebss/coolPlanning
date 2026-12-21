# 🎯 CoolPlanning

An all-in-one personal planning app, built with React + Vite.

---

## ✨ Features

### 🎨 Look
- Four themes: **Bordeaux** (liquid glass, default), **Rosé** (light), **Violet** and **Light**, picked from the round button in the header
- Frosted glass cards with a light sweep on hover, drifting colour blobs, gentle entrance animations
- Seasonal snow in winter (can be turned off), respects *reduce motion*
- Fonts bundled locally (Sora, DM Sans, Fraunces italic): works offline

### 🏠 Home (main page)
Ordered by use: today first, then the small trackers, then the longer view.
- Greeting with your name and a **one-line quick add**: `dentiste mar 16h, 2 verres d'eau, acheter lait et œufs, resto 25 chf` creates an event, logs water, fills the shopping list and the budget in one go (plain local text parsing, FR + EN). A "Noted" card lists what was done, with **Undo**
- **Today**: tasks to tick, "just for me" task pinned on top, **→ tomorrow** button, **gentle day** (only three tasks, the rest moves to tomorrow in one click)
- **Calendar** with today's classes and timed or repeating events (weekly, weekdays, daily), "skip this day"
- **Water** glass that fills with waves and bubbles, **sleep** slider with night bars and a hint, **habits** as pills (your daily habits)
- **The month in stars**: a day lights up once three small things are done (tasks, habits or the water goal), with a small celebration
- **Year → week → today's small step**, which turns into a task (from December on, it is about next year)

### 🗓️ Week (planning)
- Seven columns with events, classes and tasks; click a day to plan it below
- Tasks with categories, priorities and score coefficients
- Configurable daily score system (×1, ×2, ×3)
- Bonus tasks ⭐ (don't count toward the main score)
- Hourly scheduling with timeline view
- Link tasks to projects and courses
- Subtasks, notes and recurring tasks
- Daily journal + mood tracker
- Auto-carry of unfinished tasks to the next day

### 🗓 Habits
- Customisable **daily** and **weekly** habits
- Streaks 🔥 and 12-week heatmap
- Drag & drop to reorder

### 📅 Month
- Up to 3 monthly priorities

### 📌 To-Do (Backlog) & notes
- Notes for loose thoughts (also from quick add: `note : …`)
- Ideas to schedule for later
- Quick scheduling to any day
- Grouped by category, optional due date (sortable) and project link

### 🏷️ Categories
- Task and budget categories are customisable (name, icon, colour, order) from the 🏷️ button

### 📊 History & 📈 Analytics
- Monthly calendar with visual indicators
- Completion charts, 90-day score, habit heatmap
- Streaks, best day of the week, breakdown by category
- Water & sleep over 14 days, mood after short vs good nights

### 🎓 Courses
- Attendance tracking by week and time slot
- Deadlines (exams, assignments, projects, orals) with checklists, editable
- Grades out of 6: final grade, or a **grade breakdown** in % (midterm 30 %, project 20 %, final 50 %…; a part can be graded out of any total, e.g. 45/60, converted to the 1–6 scale) with the current grade and the grade needed on the rest to get a 4, or exam grades with weights
- **End the semester**: archives the courses, deadlines and grades in a history and starts an empty list; a running **degree average** (Bachelor, Master…) is computed over all its semesters, archived grades stay editable. Courses from before this feature go to a hidden "history with no degree"
- Automatic review tasks before an exam (D-7, D-5, D-3, D-1)

### 📁 Projects & 🍽️ Recipes
- Projects with deadlines, task linking and archiving
- Recipe library with servings scaling, "cooked N times" counter and random pick
- Meal planning for lunch/dinner (shown in the timeline)
- Shopping list generated from the planned meals (quantities added up, extra items, copy)

### 🎬 Movies & Series
- Movies and series in separate views: to watch, in progress (series), chronological history by month
- Platform, recommended by, genre, year, seasons watched, rating and written review
- "What to watch tonight?" random pick, filters by platform/text, yearly stats

### 💰 Budget
- One-off and recurring expenses (rent, subscriptions) by category, recurring & fixed contributions
- Monthly spent-vs-budget chart
- Family member contributions, shared-expense reimbursements
- Currency conversion and budget alerts

### ⏱ Pomodoro
- 25/5 min timer with automatic focus time logging

---

## ⌨️ Keyboard shortcuts

| Key | Action |
|-----|--------|
| `/` or `Ctrl+K` | Global search |
| `N` | Quick add |
| `Ctrl+Z` | Undo last deletion |
| `1` – `9`, `0` | Navigate between tabs (`1` = Home, `0` = Budget) |
| `M` | Movies & Series |
| `W` | Week (planning) |
| `Esc` | Close modals |

---

## 🚀 Getting started

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5173` by default.

---

## 📂 Structure

```
coolplanning/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── components/    # One file per view (DayView, BudgetView, MoviesView…) + shared atoms
│   ├── lib/           # i18n, dates, storage, theme, categories, recipe/budget helpers
│   ├── App.css
│   ├── App.jsx        # App state, persistence and layout
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

---

## 💾 Data

- Every change is written to `localStorage` immediately: the local copy is the source of truth and is always the one shown at startup
- In dev, it is also mirrored to `coolplanning-data.json` through `POST /api/save` (atomic write), used as a fallback when the browser has no local data
- A daily copy of the file is kept in `backups/` (last 30 days)
- The header shows what is saved (local only, or local + file)
- Export as **JSON**, **CSV** or **PDF**
- JSON import

---

## 🛠 Stack

- **React 19** + **Vite**
- Vanilla CSS-in-JS (zero UI dependencies), theme colours exposed as CSS variables
- Fonts via `@fontsource-variable` (bundled, no Google Fonts request)
- Web Audio API for sounds
- Native browser notifications