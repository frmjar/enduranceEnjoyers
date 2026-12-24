import type { RaceData } from '../utils/date'
import { sheets } from './google'

const SPREADSHEET_ID = import.meta.env.SHEET_ID_RESISTENCIAS
const headers: Array<keyof RaceData> = ['Season', 'Week', 'Fecha', 'Serie', 'Team', 'Duracion', 'Circuito', 'Lluvia', 'Coches']

export const getResistencias = async (): Promise<RaceData[]> => {
  if (!SPREADSHEET_ID) {
    console.warn('SHEET_ID_RESISTENCIAS no configurado')
    return []
  }

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: 'B443:J469'
  })

  const rows = response.data.values ?? []

  let lastSeason = ''
  let lastWeek = ''
  let lastFecha = ''

  return rows.map((row) => {
    if (row[0]) lastSeason = row[0]
    else row[0] = lastSeason

    if (row[1]) lastWeek = row[1]
    else row[1] = lastWeek

    if (row[2]) lastFecha = row[2]
    else row[2] = lastFecha

    return Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ''])) as RaceData
  })
}
