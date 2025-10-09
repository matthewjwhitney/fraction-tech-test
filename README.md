# Baseball Stats App

A modern, real-time baseball statistics tracking application built with Next.js, Supabase, and OpenAI.

## Features

- 🔐 **Secure Authentication** - Email/password authentication powered by Supabase
- 📊 **Real-time Data Table** - Interactive table with sortable columns
- ✏️ **Inline Editing** - Edit player statistics directly in the table with auto-save
- 🤖 **AI-Generated Descriptions** - Player descriptions generated using OpenAI
- 💾 **Automatic Sync** - Changes are automatically saved with debouncing
- 🔒 **Row Level Security** - Each user's data is isolated and secure
- 🎨 **Modern UI** - Beautiful interface built with Tailwind CSS and shadcn/ui

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **AI**: Vercel AI SDK with OpenAI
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
  team text NOT NULL,
  position text NOT NULL,
  H int NOT NULL,
  HR int NOT NULL,
  AVG float NOT NULL,
  description text,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, api_id)
);
```

Row Level Security (RLS) is enabled to ensure users can only access their own data.

## How It Works

1. **First Login**: When a user signs up and logs in for the first time:
   - The app checks if the user has any data
   - If not, it fetches baseball statistics from the HireFraction API
   - For each player, it generates an AI description using OpenAI
   - All data is saved to the user's Supabase account

2. **Viewing Data**: 
   - Players are displayed in an interactive table
   - Click any row to view the AI-generated player description
   - Sort by Hits (H) or Home Runs (HR) by clicking column headers

3. **Editing Stats**:
   - Click any stat cell to edit the value
   - Changes are automatically saved after 750ms of inactivity
   - The sync status badge shows the current state

## Project Structure

```
fraction-baseball-stats/
├── app/
│   ├── actions.ts           # Server actions for data operations
│   ├── auth/
│   │   └── callback/        # Auth callback handler
│   ├── login/               # Login page
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main dashboard
├── components/
│   ├── ui/                  # shadcn/ui components
│   └── player-data-view.tsx # Main data table component
├── lib/
│   ├── supabase/            # Supabase client utilities
│   └── utils.ts             # Utility functions
└── middleware.ts            # Auth middleware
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
- Highlights their position and team
- Mentions key statistics
- Is generated once during data seeding
- Loads instantly when viewing (no API calls)

### Security
- All routes are protected by middleware
- Row Level Security ensures data isolation
- Authentication handled by Supabase
- Environment variables for sensitive data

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
3. Add environment variables in Vercel dashboard
4. Deploy!

## License

MIT

## Author

Built for Fraction.work technical assessment

