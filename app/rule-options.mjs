import { powerById, powers, slug } from './entropy-data.mjs';
import { powerIndex } from './power-index.mjs';

export const statuses = [
  'Abalado', 'Adormecido', 'Assustado', 'Atordoado', 'Caído', 'Cego', 'Confuso', 'Congelado', 'Controlado',
  'Enfraquecido', 'Envenenado', 'Envolto', 'Exausto', 'Imobilizado', 'Invisível', 'Lento', 'Queimado', 'Sangrando', 'Vulnerável',
];

export const reachOptions = ['Adjacente', 'Próximo', 'Afastado', 'Distante'];
export const damageTypes = ['Elemental', 'Energético', 'Físico', 'Mágico', 'Psíquico'];
export const weaponTypes = ['Cortante', 'Contundente', 'Perfurante'];
export const uniqueEquipmentKinds = ['Arma', 'Armadura', 'Apetrecho'];
export const uniqueEquipmentPowers = powers.filter((power) => !['Artefato', 'Magia'].includes(power.group) &&
  !['forca-de-aceleracao', 'treinamento-adicional'].includes(power.id));
export const embeddedPowerById = Object.fromEntries(uniqueEquipmentPowers.map((item) => [item.id, item]));

export const missionTypes = [
  ['Resgate', 295], ['Escolta', 295], ['Controle de Danos', 295], ['Proteção de Local', 296],
  ['Neutralização', 296], ['Infiltração', 296], ['Diplomacia', 296],
].map(([name, page]) => ({ id: slug(name), name, page }));

export const limitationExamples = [
  ['Elemento', 'Vulnerabilidade', 'Anulação'], ['Som', 'Vulnerabilidade', 'Fraqueza'],
  ['Cor', 'Vulnerabilidade'], ['Código de Conduta', 'Fraqueza'], ['Conectividade', 'Anulação'],
  ['Magia', 'Vulnerabilidade'], ['Dia/Noite', 'Debilitação'], ['Anacronismo', 'Impossibilidade'],
  ['Plantas', 'Vulnerabilidade'], ['Palavra-Chave', 'Anulação'], ['Ilusões', 'Fraqueza'], ['Símbolo', 'Fraqueza'],
  ['Fonte de Energia', 'Anulação'], ['Pessoa Importante', 'Fraqueza'], ['Bateria', 'Anulação'],
  ['Excesso de Confiança', 'Fraqueza'], ['Poder Incontrolável', 'Anulação'], ['Fisiologia Exótica', 'Debilitação'],
  ['Paranoia', 'Fraqueza'], ['Fobia', 'Fraqueza'],
].map(([name, ...types]) => ({ name, types }));

export const martialPowers = ['artes-marciais', 'armas-brancas', 'atirador'];
const senses = ['visao-especial', 'audicao-especial', 'olfato-especial'];
const technologyChoices = ['aliado-robotico', 'exoesqueleto'];
export const choicePowers = [...martialPowers, ...senses, ...technologyChoices];
export const referenceForPower = (id) => Object.hasOwn(powerIndex, id) ? powerIndex[id] : [];

export function choicesForPower(id, grade = 5) {
  if (!choicePowers.includes(id)) return [];
  return referenceForPower(id).filter(([rank]) => rank <= grade).map(([rank, page, label]) => ({
    id: id + ':' + slug(label.replace(/\s*\(.*\)$/, '')), name: label, rank, page,
    passive: label.includes('(Passiva)'), repeatable: id === 'atirador' && label.startsWith('Tiro Elemental'),
  }));
}

export function choiceCount(id, grade) {
  if (senses.includes(id)) return 1;
  if (martialPowers.includes(id) || technologyChoices.includes(id)) return grade + 1;
  return 0;
}

export function additionalTrainingOptions(sheet) {
  return sheet.powers.filter((item) => martialPowers.includes(item.key)).flatMap((item) => {
    const learned = new Set(item.choices.map((choice) => choice.key));
    return choicesForPower(item.key, item.grade)
      .filter((choice) => choice.repeatable || !learned.has(choice.id))
      .map((choice) => ({ ...choice, group: powerById[item.key].name }));
  });
}
