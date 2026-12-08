import { fetchCities } from '../services/cities.js'

// Change handlers of the profile form, by the paths of the values they observe
export const handlers = {
  // The cities depend on the country: the selected city, which belongs to the previous country, is cleared, and the
  // cities of the new country become both the options of the field and the values accepted by validation
  async '/location/country' ({ value, setValue, patchSchema }) {
    await setValue('/location/city', undefined)
    await patchSchema('/location/city', {
      field: { props: { options: [], disable: true, loading: true, hint: 'Loading the cities…' } }
    })
    const cities = await fetchCities(value)
    await patchSchema('/location/city', {
      enum: cities,
      field: { props: { options: cities, disable: false, loading: false, hint: `${cities.length} cities available` } }
    })
  },
  // The frequency only applies to the subscribers of the newsletter
  async '/preferences/newsletter' ({ value, patchSchema }) {
    await patchSchema('/preferences/frequency', { field: { props: { disable: !value } } })
  }
}
