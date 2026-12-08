import { assert, is } from '@kalisio/common-core/predicates'
import { object, path } from '@kalisio/common-core/utilities'

function getFields (source) {
  const fields = []

  function visit (source, segments) {
    if (!is.plainObject(source?.properties)) return
    for (const [property, subschema] of Object.entries(source.properties)) {
      const fieldSegments = [...segments, property]
      const field = subschema?.field
      if (field) {
        const fieldPath = path.toPointer(fieldSegments)
        assert.that(field, is.plainObject, `Invalid field at '${fieldPath}'`)
        assert.that(field.component, is.string, `Missing component at '${fieldPath}'`)
        fields.push({
          ...field,
          path: fieldPath,
          props: field.props ?? {}
        })
      } else {
        visit(subschema, fieldSegments)
      }
    }
  }

  visit(source, [])
  return fields
}

function getGroups (source, fields) {
  const remaining = new Map(fields.map(field => [field.path, field]))
  const groups = []

  for (const group of source.groups ?? []) {
    const groupFields = []
    for (const fieldPath of group.fields) {
      const field = remaining.get(fieldPath)
      if (!field) continue
      groupFields.push(field)
      remaining.delete(fieldPath)
    }
    if (groupFields.length) {
      groups.push({
        ...group,
        fields: groupFields
      })
    }
  }

  return {
    groups,
    ungrouped: [...remaining.values()]
  }
}

function getFieldErrors (errors, fieldPath) {
  return errors.filter(error => {
    const segments = path.parse(error.instancePath)
    if (error.keyword === 'required') {
      segments.push(error.params.missingProperty)
    }
    return path.isWithin(segments, fieldPath)
  })
}

// Validators reject the field and groups keywords, which only describe the user interface
function omitMetadata (source) {
  const result = object.clone(source)

  function visit (subschema) {
    if (!is.plainObject(subschema)) return
    delete subschema.field
    if (is.plainObject(subschema.properties)) {
      Object.values(subschema.properties).forEach(visit)
    }
  }

  visit(result)
  delete result.groups
  return result
}

// Copies the values at the given paths. Missing properties stay missing, and the first value on the way that is
// not a plain object is copied as is, so that validation reports it instead of a rebuilt valid structure.
function projectValues (source, paths) {
  const result = {}
  for (const fieldPath of paths) {
    const segments = path.parse(fieldPath)
    for (let length = 1; length <= segments.length; length++) {
      const prefix = segments.slice(0, length)
      if (!object.has(source, prefix)) break
      const value = object.get(source, prefix)
      if (length === segments.length || !is.plainObject(value)) {
        // object.clone() rejects null and undefined
        object.set(result, prefix, is.nil(value) ? value : object.clone(value))
        break
      }
      // Created explicitly, since object.set() would create arrays for index-like property names
      if (!object.has(result, prefix)) object.set(result, prefix, {})
    }
  }
  return result
}

export const schema = {
  getFields,
  getGroups,
  getFieldErrors,
  omitMetadata,
  projectValues
}
