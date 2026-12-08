// Response time of the simulated service, in milliseconds
const DELAY = 1500

// Number of profiles saved, which identifies each response
let count = 0

// Simulates a request to a remote service that saves a profile
export function saveProfile (payload) {
  return new Promise(resolve => {
    setTimeout(() => resolve({ id: ++count, savedAt: new Date().toISOString() }), DELAY)
  })
}
