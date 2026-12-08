import { computed, reactive, readonly, ref, shallowRef, toRaw } from 'vue'
import { AssertionError, assert, ensure, is } from '@kalisio/common-core/predicates'
import { object, path, schema as commonSchema } from '@kalisio/common-core/utilities'
import { validate as createValidator } from '@kalisio/common-core/operators/validate'
import { execute } from '@kalisio/common-core/operators/execute'
import { schema as quasarFormSchema } from '../utilities/schema.js'

// Copy of the value at a path, recording whether it exists, so that later changes cannot affect it
function snapshot (source, valuePath) {
  const value = object.get(source, valuePath)
  // object.clone() rejects null and undefined
  return { exists: object.has(source, valuePath), value: is.nil(value) ? value : object.clone(value) }
}

// Schema node at a data-relative JSON Pointer, reached through named properties
function getSchemaNode (source, schemaPath) {
  assert.that(schemaPath, value => is.string(value) && path.toPointer(value) === value, `The schema path '${schemaPath}' must be a JSON Pointer`)
  const segments = path.parse(schemaPath).flatMap(segment => ['properties', segment])
  ensure.that(segments, value => object.has(source, value), `No schema at '${schemaPath}'`, RangeError)
  return object.get(source, segments)
}

// Keywords that schema patches cannot change yet, since they define the structure of the form. The last one would
// replace the prototype of the patched node.
const STRUCTURAL_KEYWORDS = ['properties', 'groups', '__proto__']

// Validation keywords are replaced, and field metadata is merged as with object.merge()
function patchNode (node, patch) {
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'field') object.merge(node.field, value)
    // object.clone() rejects null
    else node[key] = is.nil(value) ? value : object.clone(value)
  }
}

// Removes the properties of the target that the source does not have, through nested plain objects, so that
// object.merge() can then restore the source while keeping the nested objects of the target
function prune (target, source) {
  for (const key of Object.keys(target)) {
    if (!Object.hasOwn(source, key)) delete target[key]
    else if (is.plainObject(target[key]) && is.plainObject(source[key])) prune(target[key], source[key])
  }
}

// Validation state of a model that has not been validated since its last change
const UNVALIDATED = Object.freeze({ errors: Object.freeze([]), valid: undefined, validating: false })

export function useForm (source, initialValues, options = {}) {
  assert.that(source, is.plainObject, 'The form schema must be a plain object')
  assert.that(initialValues, value => is.nil(value) || is.plainObject(value), 'The initial form values must be a plain object')
  assert.that(options, is.plainObject, 'The form options must be a plain object')
  const selection = options.fields
  // path.toPointer() returns a valid JSON Pointer unchanged and rewrites any other notation
  assert.that(selection, value => value === undefined || (is.array(value) && value.every(selected => is.string(selected) && path.toPointer(selected) === selected)), 'The selected fields must be an array of JSON Pointers')
  // Private copy, so that the caller's schema is preserved. Reactive, so that schema patches reach the readers of
  // getSchema(). Derived structures are computed from the raw copy, which creates no reactive dependency.
  const formSchema = reactive(object.clone(source))
  const rawSchema = toRaw(formSchema)
  // Without UI metadata, the schema is accepted by validators, commonSchema.pick() and commonSchema.defaults()
  const validationSchema = quasarFormSchema.omitMetadata(rawSchema)
  // The field objects of the schema, completed with their path and default props, so that the schema remains the single
  // source of truth and field patches reach their readers. Field discovery validates them and lists their paths.
  const declaredFields = quasarFormSchema.getFields(rawSchema).map(({ path: fieldPath }) => {
    const field = getSchemaNode(rawSchema, fieldPath).field
    field.path = fieldPath
    field.props ??= {}
    return reactive(field)
  })
  // Restored by reset(), like the initial values, effective schema and validator below
  const initialSchema = object.clone(rawSchema)
  if (selection !== undefined) {
    assert.all(selection.map(selected => ({
      value: selected,
      validator: value => declaredFields.some(field => path.isWithin(field.path, value)),
      message: `No field at '${selected}'`
    })))
  }
  assert.that(options.handlers, value => value === undefined || is.plainObject(value), 'The change handlers must be a plain object')
  // A handler receives its path, its value and previous value, the form values, getValue(), getSchema() and its own
  // setValue() and patchSchema(). It may be asynchronous, and it must await each of its setValue() and patchSchema()
  // calls before starting the next one or completing: its changes belong to its cascade and are processed before the
  // handler resumes. A change that is not awaited is still processed before the cascade goes on, but concurrently with
  // the rest of the handler. These functions throw when another change of the handler is pending or once the handler
  // has completed, and a failed change fails the cascade even when the handler catches its rejection. A handler must
  // not await form.setValue(), patchSchema(), reset() or validate(), which wait for its own cascade.
  const handlers = Object.entries(options.handlers ?? {}).map(([handlerPath, handler]) => ({ path: handlerPath, handler }))
  assert.all(handlers.flatMap(({ path: handlerPath, handler }) => [
    { value: handlerPath, validator: value => path.toPointer(value) === value, message: `The change handler path '${handlerPath}' must be a JSON Pointer` },
    { value: handler, validator: is.function, message: `The change handler for '${handlerPath}' must be a function` }
  ]))
  // A field is selected by its own path or by the path of a parent property, as in commonSchema.pick()
  // Read-only, since only patchSchema() may change them
  const fields = (selection === undefined
    ? declaredFields
    : declaredFields.filter(field => selection.some(selected => path.isWithin(field.path, selected)))).map(field => readonly(field))
  const fieldPaths = fields.map(field => field.path)
  const { groups, ungrouped } = quasarFormSchema.getGroups(rawSchema, fields)
  // Effective validation schema and the validator compiled from it, both replaced when a schema patch changes the
  // effective schema. The schema is never modified in place, so that each version can be exposed as an immutable
  // snapshot, and so that the initial ones can be restored without recompilation.
  const initialEffectiveSchema = getEffectiveSchema(validationSchema)
  const initialValidator = createValidator(initialEffectiveSchema)
  const effective = shallowRef(initialEffectiveSchema)
  let validator = initialValidator
  // Defaults come from the full schema, since commonSchema.pick() discards the defaults of the objects it changes.
  // commonSchema.defaults() returns a new value. It treats null as a value, so missing values are passed as undefined,
  // and it returns undefined without values or defaults.
  const initial = commonSchema.defaults(validationSchema, initialValues ?? undefined) ?? {}
  assert.that(initial, is.plainObject, 'The form values must be a plain object')
  const model = reactive(object.clone(initial))
  const values = readonly(model)
  // Errors, validity and progress of the validation, replaced as a whole so that synchronous effects never observe
  // a mix of two states
  const validation = shallowRef(UNVALIDATED)
  const errors = readonly(computed(() => validation.value.errors))
  const valid = computed(() => validation.value.valid)
  const validating = computed(() => validation.value.validating)
  const loading = ref(false)
  // Identifies the latest validation, the only one whose result applies to the current model
  let sequence = 0
  // External operations, changes and resets, run one at a time in arrival order. A failed operation does not prevent the
  // next ones from running, and loading stays enabled from the first queued operation until the last one completes.
  const operations = execute({ concurrency: 1, onChange: ({ idle }) => { loading.value = !idle } })

  // Picked from the selected field paths, so that properties without fields under a selected parent are
  // not validated. An empty selection keeps no property instead of falling back to the full schema.
  function getEffectiveSchema (validationSchema) {
    return selection === undefined ? validationSchema : commonSchema.pick(validationSchema, fieldPaths)
  }

  function resetValidation () {
    // Results of running validations no longer apply to the model
    sequence++
    validation.value = UNVALIDATED
  }

  function getValue (path) {
    return object.get(values, path)
  }

  function setValue (valuePath, value) {
    // Each external change starts its own cascade: the handlers it runs, outermost first, and the previous value
    // of each handler waiting to run
    return operations.run(() => applyChange({ running: [], pending: new Map() }, valuePath, value))
  }

  function getSchema (schemaPath) {
    const node = getSchemaNode(formSchema, schemaPath)
    // Boolean subschemas are returned as is
    return is.object(node) ? readonly(node) : node
  }

  function patchSchema (schemaPath, patch) {
    // Queued like external changes, so that it is applied in arrival order
    return operations.run(() => applyPatch(schemaPath, patch))
  }

  function reset () {
    // Queued like external changes, so that the handlers of a running cascade cannot overwrite the reset form. Restores
    // the initial values, schema, effective schema and validator, without running change handlers.
    return operations.run(() => {
      validator = initialValidator
      // First, so that synchronous effects of the following changes never observe obsolete validation results
      resetValidation()
      // Restored in place, so that the schema nodes and field objects keep their identity. Skipped when unchanged,
      // since object.merge() replaces every array.
      if (!object.isEqual(rawSchema, initialSchema)) {
        prune(formSchema, initialSchema)
        object.merge(formSchema, initialSchema)
      }
      effective.value = initialEffectiveSchema
      object.replace(model, initial)
    })
  }

  async function applyChange (cascade, valuePath, value) {
    // Compared on raw values so that the check creates no reactive dependency
    const raw = toRaw(model)
    const next = toRaw(value)
    // A missing property differs from a property holding undefined
    if (object.has(raw, valuePath) && object.isEqual(object.get(raw, valuePath), next)) return
    // Equivalent path representations designate the same handlers, including those of parent and child paths
    const pointer = path.toPointer(valuePath)
    const triggered = handlers.filter(entry => path.overlaps(entry.path, pointer))
    // Previous values are copied before the change, which may modify them in place. A handler that is already
    // waiting keeps the previous value of its earliest change.
    for (const entry of triggered) {
      if (!cascade.pending.has(entry.path)) cascade.pending.set(entry.path, snapshot(raw, entry.path))
    }
    // object.clone() rejects null and undefined
    object.set(model, valuePath, is.nil(next) ? next : object.clone(next))
    resetValidation()
    // Declaration order, each change made by a handler being processed before the handler resumes
    for (const entry of triggered) await runHandler(cascade, entry)
  }

  // Validation keywords are replaced and field metadata is merged. Structural changes are not supported yet, so that the
  // fields and groups stay valid. A patch changes no value, applies no default and triggers no change handlers.
  function applyPatch (schemaPath, patch) {
    const node = getSchemaNode(rawSchema, schemaPath)
    // Active in production, since an invalid patch would make the schema inconsistent with the fields and groups
    ensure.that(node, is.plainObject, `The boolean schema at '${schemaPath}' cannot be patched`, TypeError)
    ensure.that(patch, value => is.plainObject(value) && !Object.keys(value).some(key => STRUCTURAL_KEYWORDS.includes(key)), `The schema patch for '${schemaPath}' cannot change the schema structure`, TypeError)
    // Only declared fields, which have their path, have field metadata to patch
    ensure.that(node, value => !Object.hasOwn(patch, 'field') || (is.plainObject(value.field) && value.field.path === schemaPath), `No field at '${schemaPath}'`, RangeError)
    // Keywords cannot be removed yet: an undefined field would remove the field node, and an undefined validation
    // keyword would remain as an invalid one
    ensure.that(patch, value => Object.entries(value).every(([key, item]) => key === 'field' ? is.plainObject(item) : item !== undefined), `The schema patch for '${schemaPath}' cannot remove field metadata or validation keywords`, TypeError)
    // Private copy, used both to prepare the candidate and to publish it, so that synchronous effects of the validation
    // state cannot change the supplied patch in between
    const copy = object.clone(patch)
    // Prepared on a copy of the enriched schema, so that an invalid patch, UI metadata included, leaves the schema, the
    // validator and the validation state untouched
    const candidate = object.clone(rawSchema)
    const candidateNode = getSchemaNode(candidate, schemaPath)
    patchNode(candidateNode, copy)
    if (object.isEqual(candidateNode, node)) return
    // The resulting field is validated rather than the patch: optional metadata and props accept any value, undefined
    // included, while the mandatory properties must stay valid
    if (Object.hasOwn(copy, 'field')) {
      ensure.all([
        { value: candidateNode.field.component, validator: is.string, message: `Missing component at '${schemaPath}'` },
        { value: candidateNode.field.props, validator: is.plainObject, message: `Invalid field props at '${schemaPath}'` },
        { value: candidateNode.field.path, validator: value => value === schemaPath, message: `The schema patch for '${schemaPath}' cannot change the field path` }
      ], TypeError)
    }
    // Derived as at initialization, which may throw for a schema that cannot be projected. UI metadata is omitted, so
    // that UI-only patches and changes to unselected properties keep the validator.
    const candidateEffective = getEffectiveSchema(quasarFormSchema.omitMetadata(candidate))
    const changed = !object.isEqual(candidateEffective, effective.value)
    // The validator is compiled from the candidate effective schema, only when it changed, and before anything changes,
    // so that a compilation failure rejects the whole patch
    if (changed) {
      validator = createValidator(candidateEffective)
      // Results of the previous validator no longer apply, those of running validations included. Invalidated before
      // the schema changes, so that synchronous effects never observe new constraints with obsolete results.
      resetValidation()
    }
    // Through the reactive node, so that the readers of the schema and of the field objects are notified
    patchNode(reactive(node), copy)
    if (changed) effective.value = candidateEffective
  }

  async function runHandler (cascade, { path: handlerPath, handler }) {
    // A handler already run by a nested change is not notified again
    if (!cascade.pending.has(handlerPath)) return
    const previous = cascade.pending.get(handlerPath)
    cascade.pending.delete(handlerPath)
    // A value back to its previous value is ignored before cycles are detected
    const raw = toRaw(model)
    if (object.has(raw, handlerPath) === previous.exists && object.isEqual(object.get(raw, handlerPath), previous.value)) return
    // Active in production, since a cycle would otherwise cascade endlessly
    ensure.that(handlerPath, value => !cascade.running.includes(value), `Circular change handlers: ${[...cascade.running, handlerPath].join(' → ')}`, AssertionError)
    cascade.running.push(handlerPath)
    // Changes made through the context of this handler: one at a time, and only while the handler runs
    const activation = { active: true, change: undefined, failure: undefined }
    try {
      const result = handler({
        path: handlerPath,
        value: getValue(handlerPath),
        previousValue: previous.value,
        values,
        getValue,
        getSchema,
        setValue: (valuePath, value) => runInternal(activation, handlerPath, () => applyChange(cascade, valuePath, value)),
        patchSchema: (schemaPath, patch) => runInternal(activation, handlerPath, () => applyPatch(schemaPath, patch))
      })
      // Not awaited when synchronous, so that the context of the handler expires as soon as it returns, before any other
      // code can run
      if (is.thenable(result)) await result
    } finally {
      // Deactivated first, so that no change can start once the handler has completed
      activation.active = false
      // A change that the handler did not await is processed before the cascade goes on, so that it cannot run
      // concurrently with the rest of the cascade or with the next external operations
      if (activation.change) await activation.change
      cascade.running.pop()
    }
    // A failed change fails the cascade even when the handler did not await it or caught its rejection, since its error
    // would otherwise be lost. When the handler fails too, the error of the handler is the one reported.
    if (activation.failure) throw activation.failure.error
  }

  function runInternal (activation, handlerPath, operation) {
    // Active in production, and thrown in the code of the handler, since these are programming errors that would
    // otherwise let a handler modify the model concurrently or after its cascade
    ensure.that(activation, ({ active }) => active, `The change handler for '${handlerPath}' has completed and can no longer change the form`, AssertionError)
    ensure.that(activation, ({ change }) => change === undefined, `The change handler for '${handlerPath}' must await each setValue() or patchSchema() call before the next one`, AssertionError)
    // Started in a microtask, like external operations, so that the pending change is recorded before it runs and any
    // reentrant call is rejected. Not queued, since its cascade is already running: awaiting it cannot deadlock.
    const change = Promise.resolve().then(operation)
    // Registered before the handler can await the change, so that the change is no longer pending when the handler
    // resumes. Never rejects, so that a change the handler did not await cannot produce an unhandled rejection: its
    // failure is reported by the cascade.
    activation.change = change.then(() => {
      activation.change = undefined
    }, error => {
      activation.change = undefined
      if (!activation.failure) activation.failure = { error }
    })
    return change
  }

  async function validate () {
    // Waits for the queued changes and resets. operations.settle() is not a lock: other operations may start before
    // this function resumes, hence the check again after each wait.
    if (!operations.idle) {
      await operations.settle()
      return validate()
    }
    // Taken right after the check, with no asynchronous boundary or reactive change in between, so that the snapshot
    // belongs to a stable model. A copy, so that the validator never reads or modifies the model itself. With a field
    // selection, only the selected values are kept, as in the effective schema. Returned with the result as the
    // validated values: the very data the validator received, including any change that Ajv options such as useDefaults
    // or coerceTypes would make, and independent of the model, which may change afterwards.
    const raw = toRaw(model)
    const data = selection === undefined ? object.clone(raw) : quasarFormSchema.projectValues(raw, fieldPaths)
    const id = ++sequence
    // A result is current while no newer validation or effective change happened and no external operation is
    // queued. Synchronous effects of each state change may start operations or validations, so it is checked again
    // after each one.
    const current = () => id === sequence && operations.idle
    try {
      validation.value = { ...validation.value, validating: true }
      let result
      try {
        result = await validator(data)
      } catch (error) {
        // Ignored like an obsolete result, since it concerns values that no longer apply. Only the validator is
        // covered, so that other failures still propagate.
        if (!current()) return undefined
        throw error
      }
      if (!current()) return undefined
      validation.value = { errors: result.errors, valid: result.valid, validating: false }
      // Not returned when an effect of the publication made it obsolete, so that callers cannot rely on it
      return current() ? { ...result, values: data } : undefined
    } finally {
      // Also restores the state after a failure. An obsolete validation leaves it to the newer one or to the change.
      if (id === sequence && validation.value.validating) validation.value = { ...validation.value, validating: false }
    }
  }

  function getErrors (path) {
    return readonly(quasarFormSchema.getFieldErrors(errors.value, path))
  }

  return {
    values,
    fields,
    groups,
    ungrouped,
    // A getter, so that the property keeps returning a schema object, now read-only and replaced by a new object
    // whenever a schema patch changes it
    get effectiveSchema () {
      return readonly(effective.value)
    },
    errors,
    valid,
    validating,
    loading: readonly(loading),
    getValue,
    setValue,
    getSchema,
    patchSchema,
    reset,
    // Public, so that QeForm can make running validations obsolete when it is unmounted
    resetValidation,
    validate,
    getErrors
  }
}
