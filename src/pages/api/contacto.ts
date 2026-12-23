import type { APIRoute } from 'astro'
import { getSheets } from '../../libs/google'

export const prerender = false

const SPREADSHEET_ID = import.meta.env.SHEET_ID_CONTACTO
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const json = (body: Record<string, unknown>, status = 200): Response => {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
}

export const POST: APIRoute = async ({ request }): Promise<Response> => {
  let data: FormData
  try {
    data = await request.formData()
  } catch {
    return json({ success: false, message: 'Solicitud inválida.' }, 400)
  }

  const iracingName = data.get('iracingName')?.toString().trim() ?? ''
  const discord = data.get('discord')?.toString().trim() ?? ''
  const email = data.get('email')?.toString().trim() ?? ''
  const experience = data.get('experience')?.toString().trim().toLowerCase() ?? ''
  const additionalInfo = data.get('additionalInfo')?.toString().trim() ?? ''
  const honeypot = data.get('website')?.toString().trim() ?? ''

  // Respuesta silenciosa para bots que rellenan el campo trampa
  if (honeypot) return json({ success: true })

  if (iracingName.length < 2 || iracingName.length > 80) {
    return json({ success: false, message: 'Indica tu nombre en iRacing.' }, 400)
  }
  if (discord.length < 1 || discord.length > 80) {
    return json({ success: false, message: 'Indica tu usuario de Discord.' }, 400)
  }
  if (email && (email.length > 120 || !EMAIL_PATTERN.test(email))) {
    return json({ success: false, message: 'El email no es válido.' }, 400)
  }
  if (experience !== 'si' && experience !== 'no') {
    return json({ success: false, message: 'Indica tu experiencia en iRacing.' }, 400)
  }
  if (additionalInfo.length > 2000) {
    return json({ success: false, message: 'El mensaje es demasiado largo.' }, 400)
  }

  const sheets = getSheets()
  if (!sheets || typeof SPREADSHEET_ID !== 'string' || !SPREADSHEET_ID) {
    console.error('Google Sheets no está configurado para el formulario de contacto')
    return json({ success: false, message: 'El formulario no está disponible en este momento.' }, 503)
  }

  const now = new Date()
  const formattedDate = [
    now.getDate().toString().padStart(2, '0'),
    '/',
    (now.getMonth() + 1).toString().padStart(2, '0'),
    '/',
    now.getFullYear(),
    ' ',
    now.getHours().toString().padStart(2, '0'),
    ':',
    now.getMinutes().toString().padStart(2, '0'),
    ':',
    now.getSeconds().toString().padStart(2, '0')
  ].join('')

  try {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'A1',
      valueInputOption: 'RAW',
      requestBody: {
        values: [[formattedDate, iracingName, '', email, '', experience, discord, additionalInfo]]
      }
    })
  } catch (error) {
    console.error('Error al guardar en Sheets:', error)
    return json({ success: false, message: 'No se pudo guardar la solicitud.' }, 500)
  }

  return json({ success: true })
}
