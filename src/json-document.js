import { findNodeAtLocation, parseTree } from 'jsonc-parser';

export const MAX_JSON = 60_000;
const messages = {
  1: 'Símbolo inesperado.',
  2: 'Número inválido.',
  3: 'Coloque o nome do campo entre aspas duplas.',
  4: 'Faltou um valor JSON válido.',
  5: 'Faltaram os dois-pontos depois do nome do campo.',
  6: 'Faltou uma vírgula entre os elementos.',
  7: 'Faltou fechar o objeto com }.',
  8: 'Faltou fechar a lista com ].',
  9: 'Há texto extra depois do fim do JSON.',
  10: 'JSON não aceita comentários.',
  12: 'Texto com aspas incompletas.',
  14: 'Escape Unicode inválido.',
  15: 'Sequência de escape inválida.',
  16: 'Caractere inválido no texto.'
};

export function locateOffset(text, offset) {
  const lines = text.slice(0, offset).split(/\r\n|\r|\n/);
  return { line: lines.length, column: lines.at(-1).length + 1 };
}

function span(node) {
  return { start: node.offset, end: node.offset + Math.max(1, node.length) };
}

function duplicateProperty(root) {
  const pending = [{ node: root, path: [] }];
  while (pending.length) {
    const { node, path } = pending.pop();
    if (node.type === 'object') {
      const keys = new Set();
      for (const property of node.children ?? []) {
        const [key, value] = property.children;
        const next = [...path, key.value];
        if (keys.has(key.value)) return { key, path: next };
        keys.add(key.value);
        pending.push({ node: value, path: next });
      }
    } else if (node.type === 'array') {
      (node.children ?? []).forEach((value, index) =>
        pending.push({ node: value, path: [...path, index] }));
    }
  }
}

export function readJson(text) {
  if (!text.trim()) return { issue: { message: 'Cole um JSON primeiro.' } };
  if (text.length > MAX_JSON) return { issue: { message: 'Use um JSON de até 60 mil caracteres.' } };
  try {
    const errors = [];
    const root = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false });
    if (errors.length || !root) {
      const first = errors[0];
      const closing = first && ['}', ']'].includes(text[first.offset]);
      const comma = closing ? text.lastIndexOf(',', first.offset) : -1;
      const trailing = comma >= 0 && !text.slice(comma + 1, first.offset).trim()
        && [3, 4].includes(first.error);
      return { issue: {
        message: trailing ? 'Remova a vírgula antes de fechar o objeto ou a lista.'
          : messages[first?.error] ?? 'A sintaxe do JSON não é válida.',
        range: trailing ? { start: comma, end: comma + 1 } : first && span(first)
      } };
    }
    const data = JSON.parse(text);
    const duplicate = duplicateProperty(root);
    if (duplicate) return { issue: {
      message: 'Chave repetida no mesmo objeto. Deixe apenas uma ocorrência.',
      path: duplicate.path, range: span(duplicate.key)
    } };
    return { data, root };
  } catch {
    return { issue: { message: 'Não consegui ler o JSON. Confira a sintaxe ou reduza a profundidade do objeto.' } };
  }
}

export function rangeForIssue(root, issue) {
  if (!issue.path.length) return { start: root.offset, end: root.offset + 1 };
  const found = findNodeAtLocation(root, issue.path);
  if (!found) return null;
  const property = found.parent;
  return span(issue.preferKey && property?.type === 'property' ? property.children[0] : found);
}
