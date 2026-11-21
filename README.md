# Day by Day — Habit Tracker

A responsive Next.js habit tracker based on the supplied proposal and mockup. It includes account registration and sign-in, habit CRUD, categories, daily completion logs, a weekly calendar, and progress and history views. MySQL stores users, habits, completion logs, and categories; passwords are hashed and sessions use an HTTP-only cookie.

## Requirements

- Node.js 20.9 or newer
- MySQL 8.0 or newer, running locally or reachable from this machine
- An account allowed to create the `habit_tracker` database and its tables

## Start the app

1. Install packages:

   ```bash
   npm.cmd install
   ```

2. In PowerShell, run the local setup script. It asks for the MySQL password without displaying it, creates `.env.local` with a random session secret, and initializes the database:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup-local.ps1
   ```

   The MySQL account needs permission to create a database and tables. If `.env.local` already exists, preserve its settings instead of overwriting it. Do not share or commit `.env.local`.

3. Start the development server and open [http://localhost:3000](http://localhost:3000):

   ```bash
   npm.cmd run dev
   ```

Choose **Explore without an account** on the landing page to preview every dashboard section with sample data. Preview edits and check-ins are temporary and reset when you refresh. Create an account to save habits in MySQL. Each habit has a name, optional description, frequency, weekly target, and category. Select a date in the week view to review or update that day's completion log.

## Verification

```bash
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

The matching schema and starter category data are also in `database/schema.sql`. The `db:setup` command applies the same schema automatically.
