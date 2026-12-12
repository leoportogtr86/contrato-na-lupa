import './style.css';
import { compileContract, exportContract, validateContract } from './contract.js';
import { readJson, rangeForIssue } from './json-document.js';
import { exampleJson, orderFields } from './examples.js';
import { createEditor } from './editor.js';
import { element, focusField, renderContractErrors, renderFields, renderResult } from './view.js';

const fields = orderFields.map(field => ({ ...field }));
const json = element('json');
const strict = element('strict');
const editor = createEditor(json, element('gutter'), element('highlight'));

function stale() {
  if (element('result').dataset.state !== 'idle') {
    renderResult('idle', 'Houve alterações. Valide de novo.', [], json.value, editor.jump);
  }
  editor.sync();
  renderContractErrors([]);
  element('export-status').textContent = '';
}

function build() {
  const result = compileContract(fields, strict.checked);
  renderContractErrors(result.issues ?? []);
  return result.schema;
}

function show(state, title, issues = []) {
  editor.sync(issues.find(issue => issue.range)?.range);
  renderResult(state, title, issues, json.value, editor.jump);
}

function validate() {
  const schema = build();
  if (!schema) { show('problem', 'Revise os campos do contrato.'); return; }
  const document = readJson(json.value);
  if (document.issue) { show('problem', 'JSON inválido', [document.issue]); return; }
  const issues = validateContract(schema, fields, document.data)
    .map(issue => ({ ...issue, range: rangeForIssue(document.root, issue) }));
  if (!issues.length) show('success', 'O evento passou no contrato.');
  else show('problem', issues.length === 1 ? '1 problema no contrato' : issues.length + ' problemas no contrato', issues);
}

function refreshFields() {
  renderFields(fields, (index, field) => { fields[index] = field; stale(); }, index => {
    fields.splice(index, 1);
    refreshFields();
    stale();
    if (fields.length) focusField(Math.min(index, fields.length - 1));
    else element('add').focus();
  });
}

function loadExample(invalid) {
  if (!build()) { show('problem', 'Revise o contrato antes de gerar um exemplo.'); return; }
  json.value = exampleJson(fields, invalid);
  json.scrollTop = json.scrollLeft = 0;
  validate();
}

element('add').addEventListener('click', () => {
  fields.push({ name: '', type: 'text', required: true });
  refreshFields();
  stale();
  focusField(fields.length - 1);
});
element('valid-example').addEventListener('click', () => loadExample(false));
element('invalid-example').addEventListener('click', () => loadExample(true));
element('validate').addEventListener('click', validate);
strict.addEventListener('change', stale);
json.addEventListener('input', stale);
json.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    validate();
  }
});

element('export').addEventListener('click', () => {
  const schema = build();
  if (!schema) {
    element('export-status').textContent = 'Corrija o contrato antes de exportar.';
    return;
  }
  const file = new Blob([JSON.stringify(exportContract(schema), null, 2) + '\n'], { type: 'application/schema+json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'contrato.schema.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  element('export-status').textContent = 'JSON Schema pronto para download.';
});

refreshFields();
loadExample(true);
