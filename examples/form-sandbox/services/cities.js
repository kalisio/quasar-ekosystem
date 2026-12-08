const CITIES = {
  FR: ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Bordeaux'],
  DE: ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt'],
  ES: ['Madrid', 'Barcelona', 'Valencia', 'Seville', 'Bilbao'],
  IT: ['Rome', 'Milan', 'Naples', 'Turin', 'Florence']
}

// Response time of the simulated service, in milliseconds
const DELAY = 1000

// Simulates a request to a remote service that returns the cities of a country
export function fetchCities (country) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (country === 'unavailable') reject(new Error('Simulated city service failure'))
      else resolve([...(CITIES[country] ?? [])])
    }, DELAY)
  })
}
