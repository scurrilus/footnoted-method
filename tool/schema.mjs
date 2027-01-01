// A small validator for the keywords that schema/result.schema.json uses:
// type, const, enum, pattern, minimum, required, properties, items and $ref.
// No package is needed, so that the tool keeps running on Node.js alone.
// Fields the schema does not know are reported too, because they are often typos.

const typeOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value)

/** Every place where `value` does not follow `schema`, as { path, problem, message }. */
export function validate(schema, value, root = schema, path = '$') {
  if (schema.$ref) return validate(root.$defs[schema.$ref.split('/').pop()], value, root, path)
  const type = typeOf(value)
  if (schema.type && schema.type !== type && !(schema.type === 'number' && type === 'integer')) {
    return [{ path, problem: 'type', message: `is ${type === 'undefined' ? 'missing' : `a ${type}`}, not a ${schema.type}` }]
  }
  const out = []
  if (schema.const !== undefined && value !== schema.const) out.push({ path, problem: 'value', message: `must be "${schema.const}", not "${value}"` })
  if (schema.enum && !schema.enum.includes(value)) out.push({ path, problem: 'value', message: `"${value}" is not one of ${schema.enum.join(', ')}` })
  if (schema.pattern && typeof value === 'string' && !new RegExp(schema.pattern).test(value)) out.push({ path, problem: 'value', message: `"${value}" does not have the form ${schema.pattern}` })
  if (schema.minimum !== undefined && typeof value === 'number' && value < schema.minimum) out.push({ path, problem: 'value', message: `${value} is below ${schema.minimum}` })
  if (type === 'object') {
    for (const key of schema.required ?? []) if (value[key] === undefined) out.push({ path: `${path}.${key}`, problem: 'missing', message: 'is missing' })
    if (schema.properties) {
      for (const [key, v] of Object.entries(value)) {
        if (schema.properties[key]) out.push(...validate(schema.properties[key], v, root, `${path}.${key}`))
        else out.push({ path: `${path}.${key}`, problem: 'unknown', message: 'is not a field of the format; is it a typo?' })
      }
    }
  }
  if (schema.items && Array.isArray(value)) value.forEach((v, i) => out.push(...validate(schema.items, v, root, `${path}[${i}]`)))
  return out
}
