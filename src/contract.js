import * as z from 'zod';

export const MAX_FIELDS = 30;
export const FIELD_TYPES = {
  text: { label: 'Texto', expected: 'texto', schema: z.string },
  integer: { label: 'Inteiro', expected: 'inteiro', schema: z.int },
  number: { label: 'Número', expected: 'número', schema: z.number },
  boolean: { label: 'Booleano', expected: 'booleano', schema: z.boolean },
  texts: { label: 'Lista de textos', expected: 'lista de textos', schema: () => z.array(z.string()) }
};

const NAME = /^[\p{L}_][\p{L}\p{N}_-]{0,39}$/u;
const RESERVED = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype']);
export const formatPath = path => '$' + path.map(part =>
  typeof part === 'number' ? '[' + part + ']' :
    NAME.test(part) ? '.' + part : '[' + JSON.stringify(part) + ']'
).join('');

export function compileContract(fields, strict) {
  if (fields.length === 0) return { issues: [{ message: 'Adicione pelo menos um campo ao contrato.' }] };
  if (fields.length > MAX_FIELDS) return { issues: [{ message: 'O limite é de 30 campos por contrato.' }] };
  const shape = Object.create(null);
  const issues = [];
  for (const [index, field] of fields.entries()) {
    const name = field.name.trim();
    if (!NAME.test(name) || RESERVED.has(name)) {
      issues.push({ index, message: 'Use um nome válido de até 40 caracteres, sem espaços e começando por uma letra ou _.' });
      continue;
    }
    if (!Object.hasOwn(FIELD_TYPES, field.type)) {
      issues.push({ index, message: 'Escolha um tipo válido.' });
      continue;
    }
    if (Object.hasOwn(shape, name)) {
      issues.push({ index, message: 'O campo “' + name + '” já existe no contrato.' });
      continue;
    }
    const schema = FIELD_TYPES[field.type].schema();
    shape[name] = field.required ? schema : schema.optional();
  }
  if (issues.length) return { issues };
  return { schema: strict ? z.strictObject(shape) : z.looseObject(shape) };
}

export function exportContract(schema) {
  return z.toJSONSchema(schema, { target: 'draft-2020-12', io: 'input' });
}

export function validateContract(schema, fields, data) {
  const result = schema.safeParse(data);
  if (result.success) return [];
  const types = new Map(fields.map(field => [field.name.trim(), field.type]));
  return result.error.issues.flatMap(issue => {
    const { code, path, expected } = issue;
    if (code === 'unrecognized_keys') {
      return issue.keys.map(key => ({
        path: [...path, key], message: 'Campo extra: não está definido no contrato.', preferKey: true
      }));
    }
    const value = path.reduce((current, key) =>
      current !== null && typeof current === 'object' && Object.hasOwn(current, key)
        ? current[key] : undefined, data);
    let message = 'O valor não atende ao contrato.';
    if (code === 'invalid_type') {
      const type = FIELD_TYPES[types.get(path[0])]?.expected;
      const target = path.length > 1 ? 'texto' : type ?? 'objeto JSON';
      message = value === undefined ? 'Campo obrigatório ausente.'
        : 'Esperava ' + target + ', mas recebeu ' + valueType(value) + '.';
      if (expected === 'int' && typeof value === 'number') {
        message = 'Use um inteiro, sem casas decimais.';
      }
    } else if ((code === 'too_big' || code === 'too_small') && typeof value === 'number') {
      message = 'O número está fora do intervalo seguro de inteiros do JavaScript.';
    }
    return [{ path, message }];
  });
}

function valueType(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'lista';
  if (typeof value === 'number') {
    return !Number.isFinite(value) ? 'número fora da faixa' : Number.isInteger(value) ? 'inteiro' : 'número com decimais';
  }
  return { string: 'texto', boolean: 'booleano', object: 'objeto' }[typeof value] ?? 'outro tipo';
}
