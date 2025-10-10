# Baseball Stats App

A modern, real-time baseball statistics tracking application built with Next.js, Supabase, and OpenAI.

> **Note**: This application was built for the Fraction.work technical assessment.

## Quick Links

- 🚀 [Quick Start Guide](docs/QUICK_START.md) - Get up and running in minutes
- ✅ [Final Status Report](docs/FINAL_STATUS.md) - Complete project summary and achievements
- 📋 [Project Status](docs/PROJECT_STATUS.md) - Current implementation status
- 📝 [Implementation Summary](docs/IMPLEMENTATION_SUMMARY.md) - Detailed technical documentation
- 📖 [Original Plan](docs/GEMINI_GENERATED_PLAN.md) - Initial project planning
- 🔄 [Migration Notes](docs/MIGRATION_COMPLETE.md) - Database migration details

## Features

- 🔐 **Secure Authentication** - Email/password authentication powered by Supabase
- 📊 **Real-time Data Table** - Interactive table with sortable columns
- ✏️ **Inline Editing** - Edit player statistics directly in the table with auto-save
- 🤖 **AI-Generated Descriptions** - Player descriptions generated using OpenAI
- 💾 **Automatic Sync** - Changes are automatically saved with debouncing
- 🔒 **Row Level Security** - Each user's data is isolated and secure
- 🎨 **Modern UI** - Beautiful interface built with Tailwind CSS and shadcn/ui
- 🌓 **Dark Mode** - Full dark mode support with theme toggle (light, dark, system)

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **AI**: Vercel AI SDK with OpenAI
- **Theme**: next-themes
- **State Management**: React hooks

## Getting Started

### Prerequisites

- Node.js 18+ installed
- A Supabase project
- An OpenAI API key

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:

Create a `.env.local` file in the root directory with the following:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
OPENAI_API_KEY=your_openai_api_key
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The application uses a single `players` table with the following structure:

```sql
CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_id int NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  player text NOT NULL,
  team text,                    -- Nullable: API doesn't provide team data
  position text NOT NULL,
  h int NOT NULL,               -- Lowercase column names (PostgreSQL convention)
  hr int NOT NULL,
  avg float NOT NULL,
  description text,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, api_id)
);

-- Row Level Security policies
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own data" ON players
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own data" ON players
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own data" ON players
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own data" ON players
  FOR DELETE USING (auth.uid() = user_id);
```

**Important Notes:**
- Column names are lowercase (`h`, `hr`, `avg`) following PostgreSQL conventions
- `team` is nullable because the baseball API doesn't provide team data
- Row Level Security (RLS) is enabled to ensure data isolation between users

## How It Works

1. **First Login**: When a user signs up and logs in for the first time:
   - The app checks if the user has any data
   - If not, it fetches baseball statistics from the HireFraction API
   - Player descriptions are generated (currently using fallback descriptions to avoid OpenAI rate limits)
   - All data is saved to the user's Supabase account

2. **Viewing Data**: 
   - Players are displayed in an interactive table
   - Click any row to view the player description in a popover
   - Sort by Hits (h) or Home Runs (hr) by clicking column headers

3. **Editing Stats**:
   - Click any stat cell to edit the value
   - Changes are automatically saved after 750ms of inactivity
   - The sync status badge shows the current state (Synced/Syncing/Error)

4. **Data Source**: 
   - Player data is fetched from: `https://api.hirefraction.com/api/test/baseball`
   - API returns fields: `Player name`, `position`, `Hits`, `home run`, `AVG`
   - Data is mapped to database schema with appropriate field name conversions

## Project Structure

```
fraction-baseball-stats/
├── app/
│   ├── actions.ts           # Server actions for data operations
│   ├── auth/
│   │   └── callback/        # Auth callback handler
│   ├── login/               # Login page
│   ├── layout.tsx           # Root layout with theme provider
│   └── page.tsx             # Main dashboard
├── components/
│   ├── ui/                  # shadcn/ui components
│   ├── player-data-view.tsx # Main data table component
│   ├── theme-provider.tsx   # Theme context provider
│   └── mode-toggle.tsx      # Dark mode toggle component
├── docs/                    # Documentation
├── lib/
│   ├── supabase/            # Supabase client utilities
│   └── utils.ts             # Utility functions
├── middleware.ts            # Auth middleware
└── vercel.json              # Vercel deployment configuration
```

## Key Features Explained

### Debounced Auto-Save
The application implements a smart debouncing mechanism that:
- Updates the UI immediately when you type
- Waits 750ms after you stop typing before saving
- Prevents excessive database calls
- Shows sync status in real-time

### AI-Generated Descriptions
Each player gets a unique, contextual description that:
- Highlights their position and statistics
- Mentions key stats (hits, home runs, batting average)
- Is generated once during data seeding
- Loads instantly when viewing (no API calls)

**Note**: OpenAI integration is currently disabled (using fallback descriptions) to avoid rate limiting during development. To enable AI descriptions, uncomment the batched generation code in `app/actions.ts`.

### Security
- All routes are protected by middleware
- Row Level Security ensures data isolation
- Authentication handled by Supabase
- Environment variables for sensitive data

### Dark Mode
The application includes full dark mode support:
- Three theme options: Light, Dark, and System (follows OS preference)
- Theme toggle in top-right corner of dashboard
- All components styled for both light and dark themes
- Smooth transitions between themes
- Theme preference persisted across sessions
- Optimized contrast for all UI elements including:
  - Background gradients (slate-50/100 → slate-950/900)
  - Table backgrounds and hover states
  - Text colors and status badges
  - Form inputs and buttons

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Deployment

This app is ready to deploy on Vercel:

1. Push your code to GitHub
2. Import the project in Vercel
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENAI_API_KEY` (optional if using fallback descriptions)
4. Deploy!
5. **Important**: After deployment, update Supabase redirect URLs:
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Add your Vercel URL: `https://your-app.vercel.app/auth/callback`
   - This ensures email confirmation links work correctly

## Important Notes

### Database Setup
The Supabase database should already be configured with:
- `players` table with lowercase column names (`h`, `hr`, `avg`)
- Row Level Security policies
- `team` column made nullable

### Supabase Authentication Setup
For proper email redirects on Vercel:
1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Add your Vercel deployment URL to **Redirect URLs**:
   - Example: `https://your-app.vercel.app/auth/callback`
3. This ensures email confirmation links use the correct domain

### Known Issues & Solutions

1. **OpenAI Rate Limits**: The free tier has a 3 requests per minute limit. The current implementation uses fallback descriptions. To enable AI generation:
   - Add a valid OpenAI API key to `.env.local`
   - Uncomment the batched generation code in `app/actions.ts`
   - The code includes 21-second delays between batches to respect rate limits

2. **Email Confirmation**: Supabase requires email confirmation for new signups. For testing:
   - Manually confirm users in Supabase dashboard, or
   - Disable email confirmation in Supabase Auth settings

3. **Column Name Mismatch**: PostgreSQL automatically lowercases unquoted identifiers. All column references use lowercase (`h`, `hr`, `avg`) to match the database schema.

4. **Duplicate Data Prevention**: The seeding function uses `upsert` with `ignoreDuplicates` to handle race conditions and page refreshes gracefully. If data already exists, it won't cause errors.

### API Data Mapping
The HireFraction API returns data with these field names:
- `Player name` → maps to `player`
- `Hits` → maps to `h`
- `home run` → maps to `hr`
- `AVG` → maps to `avg`
- `position` → maps to `position`
- No team data provided (displays as "N/A")

## License

MIT

## Author

Built for Fraction.work technical assessment

