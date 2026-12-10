// WMO weather codes as used by Open-Meteo. Each entry covers codes up to its number.
const CODES = [
  [0, 'clear'], [1, 'mainly clear'], [2, 'partly cloudy'], [3, 'overcast'], [48, 'fog'], [57, 'drizzle'],
  [67, 'rain'], [77, 'snow'], [82, 'rain showers'], [86, 'snow showers'], [99, 'thunderstorm'],
]

export const describeWeather = (code) => CODES.find(([max]) => code <= max)?.[1] ?? 'unknown'
