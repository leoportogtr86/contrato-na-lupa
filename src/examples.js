export const orderFields = [
  { name: 'tipo', type: 'text', required: true },
  { name: 'pedidoId', type: 'text', required: true },
  { name: 'quantidade', type: 'integer', required: true },
  { name: 'urgente', type: 'boolean', required: false },
  { name: 'etiquetas', type: 'texts', required: false }
];

const orderValues = {
  tipo: 'pedido.criado',
  pedidoId: 'P-1001',
  quantidade: 2,
  urgente: true,
  etiquetas: ['ecommerce', 'prioridade-alta']
};
const byType = { text: 'exemplo', integer: 2, number: 2.5, boolean: true, texts: ['exemplo'] };
const wrongType = { text: 2, integer: '2', number: '2', boolean: 'sim', texts: 'exemplo' };

export function exampleJson(fields, invalid) {
  const changed = invalid ? fields.find(field => field.name.trim() === 'quantidade') ?? fields[0] : null;
  const rows = fields.map(field => {
    const name = field.name.trim();
    const preset = orderFields.find(row => row.name === name && row.type === field.type);
    const value = field === changed ? wrongType[field.type] : preset ? orderValues[name] : byType[field.type];
    return '  ' + JSON.stringify(name) + ': ' + JSON.stringify(value);
  });
  return '{\n' + rows.join(',\n') + '\n}';
}
