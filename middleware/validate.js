import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true });
ajv.addKeyword('example');
addFormats(ajv);

export function validateBody(schema) {
  const validate = ajv.compile(schema);
  return (req, res, next) => {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      for (const [key, value] of Object.entries(req.body)) {
        if (typeof value === 'string') req.body[key] = value.trim();
      }
    }

    if (!validate(req.body)) {
      return res.status(400).json({
        error: 'Проверьте поля запроса',
        details: validate.errors.map(({ instancePath, message, params }) => ({
          field: instancePath.slice(1) || params.missingProperty || params.additionalProperty || 'body',
          message,
        })),
      });
    }

    next();
  };
}

export function parseId(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2147483647) {
    return null;
  }
  return Number(value);
}

export function validateId(req, res, next) {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Параметр id должен быть положительным целым числом' });
  }
  res.locals.id = id;
  next();
}
