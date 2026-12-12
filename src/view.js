import { FIELD_TYPES, formatPath, MAX_FIELDS } from './contract.js';
import { locateOffset } from './json-document.js';

export const element = id => document.getElementById(id);

function node(tag, attributes = {}, text = '') {
  const item = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) item.setAttribute(name, value);
  if (text) item.textContent = text;
  return item;
}

export function renderFields(fields, onChange, onRemove) {
  const rows = fields.map((field, index) => {
    const n = index + 1;
    const row = node('div', { class: 'field-grid field' });
    const name = node('input', { type: 'text', maxlength: '40', 'aria-label': 'Nome do campo ' + n,
      placeholder: 'nomeDoCampo', autocomplete: 'off', spellcheck: 'false' });
    const type = node('select', { 'aria-label': 'Tipo do campo ' + n });
    const required = node('input', { type: 'checkbox', 'aria-label': 'Campo ' + n + ' obrigatório' });
    const remove = node('button', { class: 'remove', type: 'button', 'aria-label': 'Remover campo ' + n, title: 'Remover campo' });
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(icon.namespaceURI, 'path');
    path.setAttribute('d', 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5');
    icon.append(path);
    remove.append(icon);
    name.value = field.name;
    for (const [value, { label }] of Object.entries(FIELD_TYPES)) type.add(new Option(label, value));
    type.value = field.type;
    required.checked = field.required;
    const change = () => onChange(index, { name: name.value, type: type.value, required: required.checked });
    name.addEventListener('input', change);
    type.addEventListener('change', change);
    required.addEventListener('change', change);
    remove.addEventListener('click', () => onRemove(index));
    row.append(name, type, required, remove);
    return row;
  });
  element('fields').replaceChildren(...rows);
  element('add').disabled = fields.length >= MAX_FIELDS;
}

export function focusField(index) {
  element('fields').children[index]?.querySelector('input')?.focus();
}

export function renderContractErrors(issues) {
  const box = element('contract-errors');
  box.hidden = !issues.length;
  box.replaceChildren(...issues.map(({ index, message }) =>
    node('p', {}, index === undefined ? message : 'Linha ' + (index + 1) + ': ' + message)));
  [...element('fields').children].forEach((row, index) => {
    const input = row.querySelector('input');
    if (issues.some(issue => issue.index === index)) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  });
}

export function renderResult(state, title, issues, text, onJump) {
  element('result').dataset.state = state;
  element('result-title').textContent = title;
  const list = issues.map(issue => {
    const li = node('li');
    const location = issue.range && locateOffset(text, issue.range.start);
    const label = issue.path ? formatPath(issue.path) : location ? 'Linha ' + location.line + ', coluna ' + location.column : 'JSON';
    if (location) {
      const button = node('button', { type: 'button', class: 'jump' }, label);
      button.title = 'Ir para linha ' + location.line + ', coluna ' + location.column;
      button.addEventListener('click', () => onJump(issue.range));
      li.append(button);
    } else if (issue.path) {
      li.append(node('code', {}, label));
    }
    li.append(document.createTextNode((li.childNodes.length ? ' · ' : '') + issue.message));
    return li;
  });
  element('issues').replaceChildren(...list);
}
