# Cursor AI Project Plan: Fraction.work Baseball Stats App

Here is the complete plan to build the application. Please follow these phases in order.

---

## Phase 1: Project Setup & Initialization 🚀

First, let's scaffold the Next.js application and install all necessary dependencies.

### Create the Next.js App

```bash
npx create-next-app@latest fraction-baseball-stats --typescript --tailwind --eslint
```

### Install Core Dependencies

Navigate into the new directory and install the libraries for our database, UI components, and AI integration.

```bash
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs @supabase/ssr @vercel/ai zod @tanstack/react-table
```

### Initialize shadcn/ui

This will set up the component library. When prompted, accept the defaults.  
[shadcn/ui Installation Guide](https://ui.shadcn.com/docs/installation/next)

```bash
npx shadcn-ui@latest init
```

### Add shadcn/ui Components

We'll need a table, popover, input, button, and badge.

```bash
npx shadcn-ui@latest add table button input popover badge
```

### Set Up Environment Variables

Create a file named `.env.local` in the root of the project. We will populate this with our Supabase and LLM provider keys.

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
# Or your preferred LLM provider key
```

---

## Phase 2: Backend - Supabase Schema & Server Actions 🏗️

Now, let's define the database structure in Supabase and create the server-side logic to manage data.

### Define the Supabase Table

In the Supabase SQL Editor, create a table named `players`. This table will hold a copy of the baseball data for each user.

**Columns:**

- `id`: uuid (Primary Key, default gen_random_uuid())
- `api_id`: int (The original ID from the API)
- `user_id`: uuid (Foreign Key to auth.users.id)
- `player`: text
- `team`: text
- `position`: text
- `H`: int (Hits)
- `HR`: int (Home Runs)
- `AVG`: float (Batting Average)
- `description`: text (For the LLM-generated content)
- `created_at`: timestamp with time zone (default now())

**Enable Row Level Security (RLS)** on this table. Create policies that allow a user to only SELECT, INSERT, UPDATE, and DELETE their own data (i.e., where `auth.uid() = user_id`).

### Create Server Actions

In the Next.js app, create a file at `app/actions.ts`. These server-side functions will handle all database and API interactions.

#### `getPlayerStats()`

Fetches all player records from the Supabase `players` table that match the currently authenticated user's ID.

#### `updatePlayerStat({ id, updates })`

Accepts a player `id` (the UUID from our database) and an `updates` object (e.g., `{ H: 150 }`). It updates the corresponding row in the `players` table, ensuring the user has permission via RLS.

#### `checkAndSeedDataForUser()`

This is the core logic for a new user.

1. It first checks if the current user has any data in the `players` table.
2. If count is 0, it proceeds to fetch data from the HireFraction API: `https://api.hirefraction.com/api/test/baseball`
3. For each player fetched from the API, it will then generate a description using the Vercel AI SDK. This action will be detailed in the next phase.
4. Finally, it batch-inserts the combined data (API stats + LLM description) into the Supabase `players` table, associating it with the current `user_id`.

---

## Phase 3: LLM Integration for Player Descriptions 🧠

Integrate the Vercel AI SDK into the `checkAndSeedDataForUser` server action to pre-generate player descriptions during the data seeding process.  
[Vercel AI SDK Documentation](https://sdk.vercel.ai/docs)

### Instantiate AI Client

In `app/actions.ts`, import `createOpenAI` (or your provider of choice) and `generateText` from the Vercel AI SDK. Initialize the client with the API key from your environment variables.

### Implement Description Generation

Inside the `checkAndSeedDataForUser` function, after fetching the data from the baseball API, iterate over the list of players.

1. For each player, create a prompt:
   ```
   Generate a short, one-paragraph, engaging description for the baseball player ${player.player} who plays ${player.position} for the ${player.team}. Focus on their key stats like ${player.H} hits and ${player.HR} home runs.
   ```

2. Use `Promise.all` to call the `generateText` function for all players concurrently to speed up the process.

3. Store the generated description on each player object.

### Insert into Supabase

After all descriptions are generated, use the Supabase client's `.insert()` method to save the array of complete player objects to your `players` table.

---

## Phase 4: Frontend - UI Components & Pages 🎨

Build the user interface using the shadcn/ui components we installed.

### Authentication UI

1. Create a login page at `app/login/page.tsx`.

2. Use the pre-built Supabase UI Auth component for a quick and secure login form (email/password or social logins).  
   [Supabase Auth Helpers Guide](https://supabase.com/docs/guides/auth/auth-helpers/nextjs#auth-ui)

3. Configure the component and the necessary API route (`app/auth/callback/route.ts`) for authentication callbacks.

4. Use middleware (`middleware.ts`) to protect the root route (`/`) and redirect unauthenticated users to `/login`.

### Main Data Table Page

**File: `app/page.tsx`**

This is the primary view for authenticated users.

1. Create a client component, `PlayerDataView`, that will contain all the interactive logic.

2. The `page.tsx` will handle fetching the initial user data by calling the `getPlayerStats` server action and passing it to `PlayerDataView`.

### Status Badge

At the top of the page, add a shadcn `Badge` component. Its state will be managed by a `useState` hook (e.g., `syncStatus`) and will display text like:
- "Synced"
- "Syncing changes..."
- "Fetching data..."
- "Error"

### Data Table

Use the shadcn DataTable component.  
[DataTable Documentation](https://ui.shadcn.com/docs/components/data-table)

1. Define columns for Player, Team, Position, Hits (H), Home Runs (HR), and Batting Average (AVG).

2. Implement sorting for the H and HR columns.

3. For the stats columns (H, HR, AVG), render an `Input` component instead of plain text. This will make the table directly editable.

### Player Description Popover

1. Wrap each `TableRow` in the data table with the `Popover` component from shadcn.

2. Set the `PopoverTrigger` to be the table row itself.

3. Inside the `PopoverContent`, display the player's name and the LLM-generated description field from your data. Clicking any row should immediately show the pre-fetched description without any loading.

---

## Phase 5: Connecting UI, State, and Actions 🔌

Wire up the client-side state management to interact with our server actions for a seamless user experience.

### Initial Data Load

When the `PlayerDataView` component mounts, it should call the `checkAndSeedDataForUser` server action. This ensures that if the user is new, their data is fetched, processed by the LLM, and stored. Update the status badge to "Seeding data..." during this process. After completion, call `getPlayerStats` to populate the table.

### Real-time Editable Table with Debounce

1. When a user types in one of the `Input` fields in the table, update the local component state immediately for a responsive UI.

2. Create a debounce mechanism using `useEffect` and `setTimeout`. When the input value changes, set the status badge to "Syncing changes..." and start a timer (e.g., 750ms).

3. If the user stops typing for 750ms, the timer will fire the `updatePlayerStat` server action with the new data.

4. On successful completion of the action, update the badge to "Synced." If there's an error, change it to "Error." This prevents excessive database calls while the user is actively typing.

### State Management

Use simple `useState` hooks within the `PlayerDataView` component to manage the list of players and the sync status badge. There's no need for a more complex state management library for this project.

---

## Summary

By following these five phases, you will have built a complete, full-stack application that:

- ✅ Uses Next.js with TypeScript and Tailwind CSS
- ✅ Integrates Supabase for authentication and database
- ✅ Leverages the Vercel AI SDK for LLM-generated content
- ✅ Features a modern, interactive UI with shadcn/ui components
- ✅ Implements real-time editable data with debounced saving
- ✅ Provides a seamless user experience with status indicators

Good luck building your Baseball Stats App! ⚾
