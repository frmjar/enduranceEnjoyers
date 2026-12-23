import { google } from 'googleapis'

type SheetsClient = ReturnType<typeof google.sheets>

interface GoogleCredentials {
  type: string
  private_key: string
  client_email: string
}

const getCredentials = (): GoogleCredentials | null => {
  const type = import.meta.env.GOOGLE_TYPE
  const privateKey = import.meta.env.GOOGLE_PRIVATE_KEY
  const clientEmail = import.meta.env.GOOGLE_CLIENT_EMAIL

  if (
    typeof type !== 'string' || !type ||
    typeof privateKey !== 'string' || !privateKey ||
    typeof clientEmail !== 'string' || !clientEmail
  ) {
    return null
  }

  return {
    type,
    private_key: privateKey.replace(/\\n/g, '\n'),
    client_email: clientEmail
  }
}

let sheetsClient: SheetsClient | null | undefined

export const isGoogleConfigured = (): boolean => getCredentials() !== null

export const getSheets = (): SheetsClient | null => {
  if (sheetsClient !== undefined) return sheetsClient

  const credentials = getCredentials()
  if (!credentials) {
    sheetsClient = null
    return null
  }

  sheetsClient = google.sheets({
    version: 'v4',
    auth: new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    })
  })

  return sheetsClient
}
