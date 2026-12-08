import { markRaw, toRaw } from 'vue'
import { assert, is } from '@kalisio/common-core/predicates'
import { Registry } from '@kalisio/common-core/structures'

// Components by name: those of the fields and those injected into their slots. A component is an object, including
// those created by defineAsyncComponent(), or a function for functional components. An asynchronous loader must be
// wrapped with defineAsyncComponent().
export class ComponentRegistry extends Registry {
  constructor (name = 'components') {
    super(name)
    // Never made reactive, even when held by reactive state or passed as a prop, since a Vue proxy cannot access the
    // private fields of Registry
    markRaw(this)
  }

  // Unlike Registry, accepts an adapter, applied once to the component before it is stored
  register (key, component, adapter) {
    return super.register(key, this.#adapt(key, component, adapter))
  }

  replace (key, component, adapter) {
    return super.replace(key, this.#adapt(key, component, adapter))
  }

  #adapt (key, component, adapter) {
    if (adapter === undefined) return component
    assert.that(adapter, is.function, 'adapter must be a function')
    // The result is validated like any component when it is registered
    this._validateEntry(key, component)
    // Unwrapped, so that the adapter receives the component itself rather than a reactive proxy
    return adapter(toRaw(component))
  }

  _validateEntry (key, component) {
    super._validateEntry(key, component)
    assert.that(component, value => is.plainObject(value) || is.function(value), 'component must be a Vue component')
  }

  // Stores the component itself, marked raw so that Vue never makes it reactive, even when it is read through reactive
  // state. A reactive proxy is unwrapped first, so that the original component is stored.
  _set (key, component) {
    return super._set(key, markRaw(toRaw(component)))
  }
}
