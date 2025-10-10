import { checkAndSeedDataForUser, getPlayerStats, backfillGamesData } from './actions'
import { PlayerDataView } from '@/components/player-data-view'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check and seed data if needed
  await checkAndSeedDataForUser()

  // Backfill games data for existing users
  await backfillGamesData()

  // Fetch player stats
  const players = await getPlayerStats()

  return <PlayerDataView initialData={players} />
}
