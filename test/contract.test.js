import test from 'node:test';
import assert from 'node:assert/strict';
import { compileContract, exportContract, formatPath, validateContract } from '../src/contract.js';
import { exampleJson, orderFields } from '../src/examples.js';
import { locateOffset, rangeForIssue, readJson } from '../src/json-document.js';

const strict = compileContract(orderFields, true).schema;
const validate = input => validateContract(strict, orderFields, input);

test('exemplo válido passa e o inválido aponta o valor exato', () => {
  assert.deepEqual(validate(JSON.parse(exampleJson(orderFields, false))), []);
  const text = exampleJson(orderFields, true);
  const parsed = readJson(text);
  const [issue] = validate(parsed.data);
  assert.deepEqual(issue.path, ['quantidade']);
  const range = rangeForIssue(parsed.root, issue);
  assert.equal(text.slice(range.start, range.end), '"2"');
  assert.equal(locateOffset(text, range.start).line, 4);
});

test('localiza erro em item de lista e em chave extra', () => {
  const text = '{"tipo":"x","pedidoId":"A","quantidade":2,"etiquetas":["a",2],"extra":3}';
  const { data, root } = readJson(text);
  const issues = validate(data);
  assert.deepEqual(issues.map(issue => formatPath(issue.path)), ['$.etiquetas[1]', '$.extra']);
  assert.deepEqual(issues.map(issue => {
    const { start, end } = rangeForIssue(root, issue);
    return text.slice(start, end);
  }), ['2', '"extra"']);
});

test('campos ausentes, opcionais, inteiros e null', () => {
  const keys = { tipo: 'x', pedidoId: 'P', quantidade: 2 };
  assert.deepEqual(validate(keys), []);
  assert.equal(validate({ ...keys, quantidade: 2.5 })[0].path[0], 'quantidade');
  assert.equal(validate({ ...keys, urgente: null })[0].path[0], 'urgente');
  assert.match(validate({ tipo: 'x', pedidoId: 'P' })[0].message, /ausente/);
});

test('extras no modo flexível e exportação a partir do mesmo contrato', () => {
  const loose = compileContract(orderFields, false).schema;
  const value = { ...JSON.parse(exampleJson(orderFields, false)), desconhecido: 'ok' };
  assert.deepEqual(validateContract(loose, orderFields, value), []);
  assert.equal(exportContract(strict).additionalProperties, false);
  assert.notEqual(exportContract(loose).additionalProperties, false);
  assert.equal(exportContract(strict).properties.quantidade.type, 'integer');
  assert.deepEqual(exportContract(strict).required, ['tipo', 'pedidoId', 'quantidade']);
});

test('rejeita contrato vazio, nome duplicado e nomes reservados', () => {
  assert.ok(compileContract([], true).issues.length);
  assert.equal(compileContract([orderFields[0], orderFields[0]], true).issues[0].index, 1);
  for (const name of ['__proto__', 'constructor', 'com espaço']) {
    assert.ok(compileContract([{ name, type: 'text', required: true }], true).issues.length);
  }
});

test('não aceita comentários, vírgula final, entradas vazias nem duplicatas', () => {
  for (const text of [' ', '{"x":2,}', '{ /* exemplo */ "x":2 }', 'x'.repeat(60001)]) {
    assert.ok(readJson(text).issue);
  }
  const comma = readJson('{"x":2,}').issue;
  assert.match(comma.message, /vírgula/);
  assert.deepEqual(comma.range, { start: 6, end: 7 });
  const { issue } = readJson('{"payload":[{"x":1,"x":2}]}');
  assert.equal(formatPath(issue.path), '$.payload[0].x');
  assert.match(issue.message, /repetida/);
  assert.equal(locateOffset('x\r\ny', 3).line, 2);
});

test('exemplos seguem campos adicionados em vez de sobrescrever o contrato', () => {
  const fields = [{ name: 'meuCampo', type: 'number', required: true }];
  const { schema } = compileContract(fields, true);
  assert.deepEqual(validateContract(schema, fields, JSON.parse(exampleJson(fields, false))), []);
  assert.deepEqual(validateContract(schema, fields, JSON.parse(exampleJson(fields, true)))[0].path, ['meuCampo']);
});
