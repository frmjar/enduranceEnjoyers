import type { APIRoute } from 'astro'
import { sheets } from '../../libs/google'

export const prerender = false

const SPREADSHEET_ID = import.meta.env.SHEET_ID_RESISTENCIAS
const headers = ['Season', 'Week', 'Fecha', 'Serie', 'Team', 'Duracion', 'Circuito', 'Lluvia', 'Coches']
const cacheHeaders = {
  'Content-Type': 'application/json',
  'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
}

export const GET: APIRoute = async (): Promise<Response> => {
  try {
    if (!SPREADSHEET_ID) {
      console.warn('SHEET_ID_RESISTENCIAS no configurado')
      return new Response(JSON.stringify([]), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      })
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'B443:J469'
    })

    const rows = response.data.values ?? []

    let lastSeason = ''
    let lastWeek = ''
    let lastFecha = ''

    const data = rows.map(row => {
      if (row[0]) lastSeason = row[0]
      else row[0] = lastSeason

      if (row[1]) lastWeek = row[1]
      else row[1] = lastWeek

      if (row[2]) lastFecha = row[2]
      else row[2] = lastFecha

      return Object.fromEntries(headers.map((h, i): [string, string] => [h, String(row[i] ?? '')])) as Record<string, string>
    })

    return new Response(JSON.stringify(data), {
      headers: cacheHeaders
    })
  } catch (error) {
    console.error('Error fetching resistencias from Sheets:', error)
    return new Response(JSON.stringify([]), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    })
  }
}
