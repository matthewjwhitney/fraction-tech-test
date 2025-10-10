'use client'

import { useState, useEffect } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { type PlayerStat, updatePlayerStat } from '@/app/actions'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { ArrowUpDown, LogOut } from 'lucide-react'
import { ModeToggle } from '@/components/mode-toggle'

type SyncStatus = 'synced' | 'syncing' | 'seeding' | 'fetching' | 'error'

type SortConfig = {
  key: 'h' | 'hr' | 'games' | null
  direction: 'asc' | 'desc'
}

export function PlayerDataView({ initialData }: { initialData: PlayerStat[] }) {
  const [players, setPlayers] = useState<PlayerStat[]>(initialData)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced')
  const [editingValues, setEditingValues] = useState<Record<string, any>>({})
  const [debounceTimers, setDebounceTimers] = useState<Record<string, NodeJS.Timeout>>({})
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: null, direction: 'asc' })
  const router = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const handleSort = (key: 'h' | 'hr' | 'games') => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  const sortedPlayers = [...players].sort((a, b) => {
    if (!sortConfig.key) return 0
    const aValue = a[sortConfig.key]
    const bValue = b[sortConfig.key]
    return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue
  })

  const handleInputChange = (
    playerId: string,
    field: 'h' | 'hr' | 'avg' | 'games',
    value: string
  ) => {
    const key = `${playerId}-${field}`
    
    // Update local state immediately
    setEditingValues((prev) => ({
      ...prev,
      [key]: value,
    }))

    // Clear existing timer
    if (debounceTimers[key]) {
      clearTimeout(debounceTimers[key])
    }

    // Set new debounce timer
    const timer = setTimeout(async () => {
      setSyncStatus('syncing')
      try {
        const numValue = field === 'avg' ? parseFloat(value) : parseInt(value, 10)
        
        if (isNaN(numValue)) {
          setSyncStatus('error')
          return
        }

        await updatePlayerStat({
          id: playerId,
          updates: { [field]: numValue },
        })

        // Update local state
        setPlayers((prev) =>
          prev.map((p) => {
            if (p.id === playerId) {
              const updated = { ...p, [field]: numValue }
              // Recalculate hits_per_game if h or games changed
              if (field === 'h' || field === 'games') {
                const hits = field === 'h' ? numValue : p.h
                const games = field === 'games' ? numValue : p.games
                updated.hits_per_game = games === 0 ? null : hits / games
              }
              return updated
            }
            return p
          })
        )

        setSyncStatus('synced')
      } catch (error) {
        console.error('Failed to update stat:', error)
        setSyncStatus('error')
      }
    }, 750)

    setDebounceTimers((prev) => ({
      ...prev,
      [key]: timer,
    }))
  }

  const getInputValue = (playerId: string, field: 'h' | 'hr' | 'avg' | 'games', defaultValue: number) => {
    const key = `${playerId}-${field}`
    return editingValues[key] !== undefined ? editingValues[key] : defaultValue.toString()
  }

  const getSyncBadgeVariant = () => {
    switch (syncStatus) {
      case 'synced':
        return 'default'
      case 'syncing':
        return 'secondary'
      case 'seeding':
        return 'secondary'
      case 'fetching':
        return 'secondary'
      case 'error':
        return 'destructive'
    }
  }

  const getSyncBadgeText = () => {
    switch (syncStatus) {
      case 'synced':
        return 'Synced'
      case 'syncing':
        return 'Syncing changes...'
      case 'seeding':
        return 'Seeding data...'
      case 'fetching':
        return 'Fetching data...'
      case 'error':
        return 'Error'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Baseball Player Statistics
            </h1>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Track and manage player stats in real-time
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant={getSyncBadgeVariant()} 
              className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-semibold"
            >
              {getSyncBadgeText()}
            </Badge>
            <ModeToggle />
            <Button variant="outline" onClick={handleSignOut} className="gap-2">
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        <div className="rounded-lg bg-white dark:bg-slate-900 shadow-xl">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Player</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>
                  <button
                    onClick={() => handleSort('h')}
                    className="flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Hits (H)
                    <ArrowUpDown className="h-4 w-4" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    onClick={() => handleSort('hr')}
                    className="flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Home Runs (HR)
                    <ArrowUpDown className="h-4 w-4" />
                  </button>
                </TableHead>
                <TableHead>Batting Average (AVG)</TableHead>
                <TableHead>
                  <button
                    onClick={() => handleSort('games')}
                    className="flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Games
                    <ArrowUpDown className="h-4 w-4" />
                  </button>
                </TableHead>
                <TableHead>Hits/Game</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedPlayers.map((player) => (
                <Popover key={player.id}>
                  <PopoverTrigger asChild>
                    <TableRow className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableCell className="font-medium">{player.player}</TableCell>
                      <TableCell>{player.team || 'N/A'}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={getInputValue(player.id, 'h', player.h)}
                          onChange={(e) =>
                            handleInputChange(player.id, 'h', e.target.value)
                          }
                          onClick={(e) => e.stopPropagation()}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={getInputValue(player.id, 'hr', player.hr)}
                          onChange={(e) =>
                            handleInputChange(player.id, 'hr', e.target.value)
                          }
                          onClick={(e) => e.stopPropagation()}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.001"
                          value={getInputValue(player.id, 'avg', player.avg)}
                          onChange={(e) =>
                            handleInputChange(player.id, 'avg', e.target.value)
                          }
                          onClick={(e) => e.stopPropagation()}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={getInputValue(player.id, 'games', player.games)}
                          onChange={(e) =>
                            handleInputChange(player.id, 'games', e.target.value)
                          }
                          onClick={(e) => e.stopPropagation()}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-medium">
                          {player.hits_per_game !== null ? player.hits_per_game.toFixed(3) : 'N/A'}
                        </span>
                      </TableCell>
                    </TableRow>
                  </PopoverTrigger>
                  <PopoverContent className="w-96">
                    <div className="space-y-2">
                      <h3 className="font-semibold text-lg">{player.player}</h3>
                      <div className="text-sm text-slate-600">
                        <p>
                          <span className="font-medium">{player.position}</span>{player.team ? ` • ${player.team}` : ''}
                        </p>
                      </div>
                      <p className="text-sm leading-relaxed">
                        {player.description || 'No description available.'}
                      </p>
                    </div>
                  </PopoverContent>
                </Popover>
              ))}
            </TableBody>
          </Table>
        </div>

        {sortedPlayers.length === 0 && (
          <div className="mt-8 text-center text-slate-600">
            <p>No player data available. Loading...</p>
          </div>
        )}
      </div>
    </div>
  )
}

