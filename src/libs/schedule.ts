import type { RaceData } from '../utils/date'
import { getSheets } from './google'

const DEFAULT_RANGE = 'B397:J'
const RACE_DATE_PATTERN = /^\d{1,2}\s+[a-záéíóúüñ]+\s+\d{4}$/i
const CACHE_TTL_MS = 60_000

let cachedRaces: { data: RaceData[], expiresAt: number } | null = null

const normalizeRows = (rows: string[][]): RaceData[] => {
  const races: RaceData[] = []
  let lastSeason = ''
  let lastWeek = ''
  let lastFecha = ''

  for (const row of rows) {
    const seasonCell = String(row[0] ?? '').trim()
    const weekCell = String(row[1] ?? '').trim()
    const fechaCell = String(row[2] ?? '').trim()

    if (seasonCell) lastSeason = seasonCell
    if (weekCell) lastWeek = weekCell
    if (fechaCell) lastFecha = fechaCell

    const serie = String(row[3] ?? '').trim()
    const circuito = String(row[6] ?? '').trim()

    if (!RACE_DATE_PATTERN.test(lastFecha) || !serie || !circuito) continue

    races.push({
      Season: lastSeason,
      Week: lastWeek,
      Fecha: lastFecha,
      Serie: serie,
      Team: String(row[4] ?? '').trim().toUpperCase(),
      Duracion: String(row[5] ?? '').trim(),
      Circuito: circuito,
      Lluvia: String(row[7] ?? '').trim(),
      Coches: String(row[8] ?? '').trim()
    })
  }

  return races
}

export const getRaces = async (): Promise<RaceData[]> => {
  if (cachedRaces && cachedRaces.expiresAt > Date.now()) {
    return cachedRaces.data
  }

  const spreadsheetId = import.meta.env.SHEET_ID_RESISTENCIAS
  const sheets = getSheets()

  if (!sheets || typeof spreadsheetId !== 'string' || !spreadsheetId) {
    return []
  }

  try {
    const configuredRange = import.meta.env.SHEET_RANGE_RESISTENCIAS
    const range = typeof configuredRange === 'string' && configuredRange.trim()
      ? configuredRange.trim()
      : DEFAULT_RANGE

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range
    })

    const data = normalizeRows((response.data.values ?? []) as string[][])
    cachedRaces = { data, expiresAt: Date.now() + CACHE_TTL_MS }
    return data
  } catch (error) {
    console.error('Error fetching schedule from Google Sheets:', error)
    return []
  }
}
