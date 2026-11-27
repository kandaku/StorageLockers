export const id = { type: 'integer', minimum: 1, maximum: 2147483647, example: 1 };

export function string(maxLength, example) {
  return { type: 'string', minLength: 1, maxLength, example };
}

export function object(properties) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
}
