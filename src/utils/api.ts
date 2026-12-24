import type { RaceData } from './date'
import { getResistencias } from '../libs/resistencias'

export const fetchRaces = async (): Promise<RaceData[]> => {
  try {
    return await getResistencias()
  } catch (err) {
    console.error('Error de conexión con la API:', err)
    return []
  }
}
