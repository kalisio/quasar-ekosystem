import { fetchCities } from '../services/cities.js'

// Change handlers of the profile form, by the paths of the values they observe
export const handlers = {
  // The cities depend on the country: the selected city, which belongs to the previous country, is cleared, and the
  // cities of the new country become both the options of the field and the values accepted by validation
  async '/location/country' ({ value, setValue, patchSchema }) {
    await setValue('/location/city', undefined)
    await patchSchema('/location/city', {
      field: { props: { options: [], disable: true, loading: true, hint: { $t: 'profile.citiesLoading' } } }
    })
    let cities
    try {
      cities = await fetchCities(value)
    } catch {
      await patchSchema('/location/city', {
        enum: [null],
        field: {
          props: { loading: false, hint: { $t: 'profile.citiesError' } },
          messages: { required: 'profile.citiesError' }
        }
      })
      return
    }

    const hasCities = cities.length > 0
    await patchSchema('/location/city', {
      // AJV requires a nonempty enum. Null is excluded by the city's string type.
      enum: hasCities ? cities : [null],
      field: {
        props: {
          options: cities.map(value => ({ value, label: { $t: `profile.cities.${value}` } })),
          disable: !hasCities,
          loading: false,
          hint: { $t: hasCities ? 'profile.citiesAvailable' : 'profile.citiesEmpty', params: { count: cities.length } }
        },
        messages: { required: hasCities ? 'validation.cityRequired' : 'profile.citiesEmpty' }
      }
    })
  },
  // The frequency only applies to the subscribers of the newsletter
  async '/preferences/newsletter' ({ value, patchSchema }) {
    await patchSchema('/preferences/frequency', { field: { props: { disable: !value } } })
  }
}
