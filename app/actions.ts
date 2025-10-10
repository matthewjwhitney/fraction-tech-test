'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'

export type PlayerStat = {
  id: string
  api_id: number
  user_id: string
  player: string
  team: string | null
  position: string
  h: number
  hr: number
  avg: number
  games: number
  hits_per_game: number | null
  description: string | null
  created_at: string
}

export type BaseballApiPlayer = {
  'Player name': string
  position: string
  Hits: number
  'home run': number
  AVG: number
  Games: number
}

// Helper function to calculate hits per game
function calculateHitsPerGame(hits: number, games: number): number | null {
  if (games === 0) return null
  return hits / games
}

export async function getPlayerStats(): Promise<PlayerStat[]> {
  const supabase = await createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('Not authenticated')
  }

  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('user_id', user.id)
    .order('player', { ascending: true })

  if (error) {
    throw new Error(`Failed to fetch player stats: ${error.message}`)
  }

  return data as PlayerStat[]
}

export async function updatePlayerStat({
  id,
  updates,
}: {
  id: string
  updates: Partial<Pick<PlayerStat, 'h' | 'hr' | 'avg' | 'games'>>
}): Promise<void> {
  const supabase = await createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('Not authenticated')
  }

  // If h or games is being updated, we need to recalculate hits_per_game
  let finalUpdates: Record<string, any> = { ...updates }
  if ('h' in updates || 'games' in updates) {
    // Fetch current player data
    const { data: currentPlayer, error: fetchError } = await supabase
      .from('players')
      .select('h, games')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError) {
      throw new Error(`Failed to fetch current player data: ${fetchError.message}`)
    }

    // Calculate new hits_per_game with updated values
    const newHits = updates.h !== undefined ? updates.h : currentPlayer.h
    const newGames = updates.games !== undefined ? updates.games : currentPlayer.games
    const hitsPerGame = calculateHitsPerGame(newHits, newGames)
    
    finalUpdates.hits_per_game = hitsPerGame
  }

  const { error } = await supabase
    .from('players')
    .update(finalUpdates)
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    throw new Error(`Failed to update player stat: ${error.message}`)
  }

  revalidatePath('/')
}

export async function checkAndSeedDataForUser(): Promise<{ status: 'seeded' | 'exists' }> {
  const supabase = await createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('Not authenticated')
  }

  // Check if user already has data
  const { count, error: countError } = await supabase
    .from('players')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  if (countError) {
    throw new Error(`Failed to check existing data: ${countError.message}`)
  }

  if (count && count > 0) {
    return { status: 'exists' }
  }

  // Fetch data from the baseball API
  const response = await fetch('https://api.hirefraction.com/api/test/baseball')
  if (!response.ok) {
    throw new Error('Failed to fetch baseball data from API')
  }

  const apiPlayers: BaseballApiPlayer[] = await response.json()

  // Map players to database format
  // Note: AI description generation is disabled to avoid rate limits during development
  // To enable, uncomment the AI generation code and add proper rate limit handling
  const playersWithDescriptions = apiPlayers.map((player, index) => {
    const playerName = player['Player name']
    const hits = player.Hits
    const homeRuns = player['home run']
    const games = player.Games
    const hitsPerGame = calculateHitsPerGame(hits, games)
    
    return {
      api_id: index + 1,
      user_id: user.id,
      player: playerName,
      team: null,
      position: player.position,
      h: hits,
      hr: homeRuns,
      avg: player.AVG,
      games: games,
      hits_per_game: hitsPerGame,
      description: `${playerName} is a legendary ${player.position} with an impressive ${hits} hits and ${homeRuns} home runs, maintaining a ${player.AVG.toFixed(3)} batting average throughout their career.`,
    }
  })
  
  // Uncomment below for AI-generated descriptions (requires rate limit handling):
  /*
  const batchSize = 2 // Process 2 at a time to respect rate limits
  const delayBetweenBatches = 21000 // 21 seconds between batches
  const playersWithDescriptions = []

  for (let i = 0; i < apiPlayers.length; i += batchSize) {
    const batch = apiPlayers.slice(i, i + batchSize)
    const batchResults = await Promise.all(
      batch.map(async (player, batchIndex) => {
        const index = i + batchIndex
        const playerName = player['Player name']
        const hits = player.Hits
        const homeRuns = player['home run']
        const games = player.Games
        const hitsPerGame = calculateHitsPerGame(hits, games)
        
        try {
          const { text } = await generateText({
            model: openai('gpt-4o-mini'),
            prompt: `Generate a short, engaging description for baseball player ${playerName} (${player.position}). Stats: ${hits} hits, ${homeRuns} home runs. Keep under 100 words.`,
          })
          
          return { api_id: index + 1, user_id: user.id, player: playerName, team: null, position: player.position, h: hits, hr: homeRuns, avg: player.AVG, games: games, hits_per_game: hitsPerGame, description: text }
        } catch (error) {
          console.error(`Failed to generate description for ${playerName}:`, error)
          return { api_id: index + 1, user_id: user.id, player: playerName, team: null, position: player.position, h: hits, hr: homeRuns, avg: player.AVG, games: games, hits_per_game: hitsPerGame, description: `${playerName} is a ${player.position} with ${hits} hits and ${homeRuns} home runs.` }
        }
      })
    )
    playersWithDescriptions.push(...batchResults)
    if (i + batchSize < apiPlayers.length) await new Promise(resolve => setTimeout(resolve, delayBetweenBatches))
  }
  */

  // Insert all players with descriptions into Supabase
  // Use upsert to handle potential duplicates gracefully
  const { error: insertError } = await supabase
    .from('players')
    .upsert(playersWithDescriptions, {
      onConflict: 'user_id,api_id',
      ignoreDuplicates: true
    })

  if (insertError) {
    // If still getting errors after upsert, log but don't throw
    console.error('Insert error (may be benign):', insertError.message)
    
    // Double-check if data exists now
    const { count: finalCount } = await supabase
      .from('players')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
    
    if (!finalCount || finalCount === 0) {
      // Only throw if we truly have no data
      throw new Error(`Failed to insert player data: ${insertError.message}`)
    }
  }

  revalidatePath('/')
  return { status: 'seeded' }
}

export async function backfillGamesData(): Promise<{ status: 'updated' | 'no_changes' }> {
  const supabase = await createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('Not authenticated')
  }

  // Check if user has any records with null games or hits_per_game
  const { data: existingPlayers, error: fetchError } = await supabase
    .from('players')
    .select('id, api_id, h, games, hits_per_game')
    .eq('user_id', user.id)
    .or('games.is.null,hits_per_game.is.null')

  if (fetchError) {
    throw new Error(`Failed to fetch existing players: ${fetchError.message}`)
  }

  if (!existingPlayers || existingPlayers.length === 0) {
    return { status: 'no_changes' }
  }

  // Fetch data from the baseball API
  const response = await fetch('https://api.hirefraction.com/api/test/baseball')
  if (!response.ok) {
    throw new Error('Failed to fetch baseball data from API')
  }

  const apiPlayers: BaseballApiPlayer[] = await response.json()

  // Create a map of api_id to games for quick lookup
  const gamesMap = new Map<number, number>()
  apiPlayers.forEach((player, index) => {
    gamesMap.set(index + 1, player.Games)
  })

  // Update each player's games value and calculate hits_per_game
  for (const player of existingPlayers) {
    const games = gamesMap.get(player.api_id)
    if (games !== undefined) {
      const hitsPerGame = calculateHitsPerGame(player.h, games)
      await supabase
        .from('players')
        .update({ games, hits_per_game: hitsPerGame })
        .eq('id', player.id)
        .eq('user_id', user.id)
    }
  }

  // Note: revalidatePath is not called here because this function is called during render
  // The data will be fetched fresh immediately after this function completes
  return { status: 'updated' }
}

