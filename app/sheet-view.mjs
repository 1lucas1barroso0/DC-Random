import {
  archetypes, archetypeById, attributes, conditions, equipment, equipmentById, improvements,
  knowledge, knowledgeById, limitationTypes, originById, originElements, origins, powers, powerById,
  tierOrder, tiers, traits, traitById,
} from './entropy-data.mjs';
import { archetypeSlots, calculate, inOriginKit, maxPowerGrade, quotePower, sign } from './entropy.mjs';
import { art, dcById, links } from './dc-data.mjs';
import { badge, button, esc, external, icon, input, link, options, section, select, textarea } from './ui.mjs';
import { inlineSheet, pageHeading } from './views.mjs';

export const tabs = [
  ['identity', 'Identidade', 'person'],
  ['stats', 'Atributos e PAX', 'layers'],
  ['resources', 'Poderes e recursos', 'zap'],
  ['play', 'Em jogo', 'target'],
  ['review', 'Revisão', 'check'],
];
export const collections = {
  powers: { name: 'Poderes', singular: 'Poder', index: powerById, options: powers, glyph: 'zap' },
  knowledge: { name: 'Conhecimentos', singular: 'Conhecimento', index: knowledgeById, options: knowledge, glyph: 'book' },
  traits: { name: 'Traços', singular: 'Traço', index: traitById, options: traits, glyph: 'gem' },
  equipment: { name: 'Equipamentos', singular: 'Equipamento', index: equipmentById, options: equipment, glyph: 'shield' },
  attacks: { name: 'Ataques', singular: 'Ataque', index: {}, options: [], glyph: 'sword' },
};

export function archiveView(workspace) {
  const rows = workspace.characters.toSorted((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt.localeCompare(a.updatedAt));
  return pageHeading('Fichas de Herói', 'Crie, revise e acompanhe personagens de Justice League Unlimited RPG.', 'sheet', 'mint') +
    '<div class="archive-layout"><section class="panel archive-list"><div class="row-heading"><h2>Seu arquivo</h2>' +
    button('Nova ficha', 'new-sheet', 'plus', 'btn primary') + '</div>' +
    (rows.length ? '<div class="mini-list">' + rows.map(inlineSheet).join('') + '</div>' :
      '<div class="archive-empty"><div class="empty-icon">' + icon('sheet') + '</div><h3>Quem vai atender ao chamado?</h3><p>Crie uma ficha em branco ou parta de um conceito das roletas.</p>' +
      link('Ir para DC Roletas', '/roletas', 'wheel', 'btn') + '</div>') +
    '</section><aside class="panel archive-side"><div class="row-heading"><h2>Transferir fichas</h2></div><p>As fichas ficam neste navegador. Exporte um backup para abrir em outro dispositivo.</p>' +
    '<div class="button-row">' + button('Importar JSON', 'import-sheet', 'upload', 'btn') +
    button('Exportar arquivo', 'export-all', 'download', 'btn', rows.length ? '' : 'disabled') + '</div></aside></div>';
}

const numeric = (label, field, value, min = 0, max = 10000, step = 1) => input(label, field, value,
  'type="number" inputmode="numeric" min="' + min + '" max="' + max + '" step="' + step + '"');
const labeledSelect = (values, current, placeholder = 'Selecione') => options(values, current, placeholder);
const countText = (value) => Number.isInteger(value) ? String(value) : value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const check = (name, field, value) => '<label class="checkbox"><input type="checkbox" data-field="' + esc(field) + '"' + (value ? ' checked' : '') + '> ' + esc(name) + '</label>';
const byPowers = (keys) => keys.map((key) => powerById[key]).filter(Boolean);

function originBox(sheet) {
  const origin = originById[sheet.origin];
  if (!origin) return '';
  let content = '<div class="field-brief"><b>' + esc(origin.name) + '</b><span>Livro básico · p. ' + origin.page + '</span>' +
    (origin.detail ? '<p>' + esc(origin.detail) + '</p>' : '') +
    (origin.limit ? '<p><b>Limitação da Origem</b> ' + esc(origin.limit) + '</p>' : '') + '</div>';
  if (origin.gift) content += select(origin.gift.label, 'originGift', byPowers(origin.gift.powers), sheet.originGift, 'Escolha um benefício');
  if (sheet.origin === 'humano') {
    content += '<div class="form-grid two">' + select('Conhecimento de Versatilidade', 'originKnowledge', knowledge, sheet.originKnowledge, 'Selecione') +
      select('Traço Simples de Versatilidade', 'humanTrait', traits.filter((item) => item.pax === 4 && (!item.expansion || sheet.expansion)), sheet.humanTrait, 'Selecione') + '</div>';
  }
  if (sheet.origin === 'construto') {
    content += '<div class="form-grid two">' + select('Poder elemental do kit', 'constructElement', byPowers(originElements), sheet.constructElement, 'Selecione') +
      select('Melhoria de Construto', 'constructUpgrade', improvements, sheet.constructUpgrade, 'Selecione') + '</div>';
  }
  if (sheet.origin === 'clone') {
    content += '<div class="form-grid two">' + input('Matriz original', 'cloneMatrix', sheet.cloneMatrix, 'placeholder="Herói Legado ou Vilão"') +
      select('Conhecimento herdado', 'originKnowledge', knowledge, sheet.originKnowledge, 'Selecione') +
      select('Poder de Algo Mais', 'cloneExtra', powers.filter((item) => item.group === 'Superpoder'), sheet.cloneExtra, 'Selecione') +
      '<label class="field">Kit de Poderes da matriz<select multiple size="5" data-field="cloneKit">' +
      powers.map((item) => '<option value="' + item.id + '"' + (sheet.cloneKit.includes(item.id) ? ' selected' : '') + '>' + esc(item.name) + '</option>').join('') + '</select></label></div>';
  }
  if (sheet.origin === 'mitico') content += input('Fonte de Poder', 'mythicSource', sheet.mythicSource);
  if (sheet.origin === 'novo-deus' && ['A', 'S'].includes(sheet.tier)) {
    content += select('Poder exclusivo de Ascensão Divina', 'exclusivePower', powers.filter((item) => !inOriginKit(sheet, item)), sheet.exclusivePower, 'Opcional');
  }
  return content;
}

function identityView(sheet) {
  const archetype = archetypeById[sheet.archetype];
  const eligible = archetypes.filter((item) => item.source !== 'Vanguard Bay' || sheet.expansion || item.id === sheet.archetype);
  const referenceLinks = sheet.inspiration.map((id) => dcById[id]).filter(Boolean)
    .map((item) => external(item.url, item.name, 'inline-link')).join('');
  const artField = '<div class="portrait-edit"><div class="portrait ' + (sheet.portrait ? 'has-portrait' : '') + '">' +
    (sheet.portrait ? '<img src="' + esc(sheet.portrait) + '" alt="Retrato do herói">' : icon('person')) +
    '</div><div><p class="fine muted">Retrato opcional do personagem.</p><div class="button-row">' +
    button('Anexar retrato', 'portrait', 'image', 'btn compact') + (sheet.portrait ? button('Remover retrato', 'remove-portrait', 'x', 'btn subtle compact') : '') + '</div></div></div>';
  return section('Identidade', 'Nome, identidade civil e onde a história acontece.',
    '<div class="form-grid two">' + input('Nome de herói', 'name', sheet.name, 'maxlength="120" placeholder="Nome pelo qual o herói é conhecido"') +
    input('Nome civil', 'civil', sheet.civil, 'maxlength="120"') +
    select('Identidade', 'identity', ['Secreta', 'Pública'], sheet.identity) +
    select('Tier', 'tier', tierOrder.map((id) => ({ id, name: id + ' · ' + tiers[id].name })), sheet.tier) +
    input('Base de atuação', 'place', sheet.place) + input('Equipe ou afiliação', 'team', sheet.team) + '</div>' + artField, 'person') +
    section('Origem e Arquétipo', 'Escolha a fonte das capacidades e a maneira de agir do herói.',
      check('Usar a prévia de Vanguard Bay nesta ficha', 'expansion', sheet.expansion) +
      '<div class="form-grid two">' + select('Origem', 'origin', origins, sheet.origin, 'Selecione') +
      select('Arquétipo', 'archetype', eligible, sheet.archetype, 'Selecione') + '</div>' +
      originBox(sheet) +
      (archetype ? '<div class="field-brief"><b>Habilidades · ' + archetypeSlots(sheet) + ' disponíveis</b><span>' + esc(archetype.source) +
        ' · p. ' + archetype.page + '</span><p><b>Limitação do Arquétipo</b> ' + esc(archetype.limit) + '</p><div class="skill-grid">' +
        archetype.skills.map((item) => '<label class="checkbox"><input type="checkbox" data-skill="' + esc(item) + '" ' +
          (sheet.skills.includes(item) ? 'checked' : '') + '> ' + esc(item) + '</label>').join('') + '</div></div>' : ''), 'orbit') +
    section('Limitações e história', 'Registre o que está em jogo quando o personagem age.',
      '<div class="form-grid two">' + input('Limitação pessoal', 'limitName', sheet.limitName) +
      select('Tipo da Limitação', 'limitType', limitationTypes, sheet.limitType, 'Definir com o Editor') + '</div>' +
      textarea('Como a Limitação se manifesta', 'limitNote', sheet.limitNote, 'rows="2"') +
      input('Motivação', 'mission', sheet.mission) +
      textarea('Conceito', 'concept', sheet.concept, 'rows="3"') +
      textarea('História', 'history', sheet.history, 'rows="4"') +
      textarea('Aparência', 'appearance', sheet.appearance, 'rows="2"') +
      (referenceLinks ? '<div class="reference-list"><h3>Referências DC</h3>' + referenceLinks + '</div>' : ''), 'flag');
}

const statLabels = {
  maxDeterm: 'Determinação', defense: 'Defesa', attack: 'Ataque base', initiative: 'Iniciativa', die: 'Dado de Dano', rd: 'RD',
};
const shownStat = (key, value) => key === 'attack' ? sign(value) : value;
function statStrip(stats) {
  return '<div class="stat-strip">' + Object.entries(statLabels).map(([key, name]) => '<div class="stat"><span>' + esc(name) +
    '</span><strong data-stat="' + key + '">' + shownStat(key, stats[key]) + '</strong></div>').join('') + '</div>';
}

function statsView(sheet, stats) {
  const tier = tiers[sheet.tier];
  const costLabels = { attributes: 'Atributos', powers: 'Poderes', knowledge: 'Conhecimentos', traits: 'Traços', equipment: 'Equipamentos', determination: 'Determinação' };
  return section('Atributos', 'Os valores comprados crescem de três em três. Bônus permanentes entram na coluna Total.',
    '<div class="attribute-grid">' + attributes.map((attr) => '<article class="attribute"><div class="attribute-title"><h3>' + attr +
      '</h3><strong data-attr="' + attr + '">' + sign(stats.attrs[attr]) + '</strong></div>' +
      numeric('Comprado', 'attrs.' + attr, sheet.attrs[attr], 0, sheet.tier === 'S' ? 300 : tier.attribute, 3) + '</article>').join('') + '</div>' +
      '<p class="fine muted">' + (sheet.tier === 'S' ? 'No Tier S, aumentos que ultrapassam +21 custam 10 PAX por +3.' : 'Limite de compra no Tier ' + sheet.tier + ' = +' + tier.attribute + '.') +
      '</p>', 'layers') +
    section('Pontos de Ascensão', 'Gastos de construção e PAX recebidos ao longo da campanha.',
      '<div class="pax-table">' + Object.entries(costLabels).map(([id, title]) => '<div><span>' + title +
        '</span><strong data-cost="' + id + '">' + countText(stats.costs[id]) + ' PAX</strong></div>').join('') + '</div>' +
      '<div class="form-grid two">' + numeric('PAX adicionais', 'earned', sheet.earned) +
      numeric('Pontos de Determinação comprados', 'determinationPax', sheet.determinationPax) + '</div>', 'gem') +
    section('Valores derivados', 'O ataque base soma o bônus do Tier, a Precisão e os ajustes permanentes. Registre modificadores de uma técnica na seção de ataques.',
      statStrip(stats) + '<div class="form-grid three">' + numeric('Ajuste de Determinação', 'bonus.determ', sheet.bonus.determ, -100, 100) +
      numeric('Ajuste de Defesa', 'bonus.defense', sheet.bonus.defense, -100, 100) +
      numeric('Ajuste de RD', 'bonus.rd', sheet.bonus.rd, -100, 100) +
      numeric('Ajuste de Iniciativa', 'bonus.initiative', sheet.bonus.initiative, -100, 100) +
      numeric('Ajuste de Ataque', 'bonus.attack', sheet.bonus.attack, -100, 100) + '</div>', 'target');
}

function rowEditor(type, item, sheet, stats) {
  const group = collections[type];
  const spec = group.index[item.key];
  const title = spec?.name ?? (item.name || group.singular + ' personalizado');
  const prefix = type + '.' + item.id;
  const remove = item.granted ? '' : '<button class="icon-btn danger" type="button" data-action="remove-row" data-list="' + type +
    '" data-id="' + esc(item.id) + '" aria-label="' + esc('Remover ' + title) + '">' + icon('trash') + '</button>';
  let fields = '';
  let currency = '';
  if (item.granted) {
    fields = '<p class="fine muted">Benefício de Origem. Se desejar aumentar o Grau, adicione este Poder pelo catálogo.</p>';
  } else {
    if (!spec) fields += input('Nome', prefix + '.name', item.name);
    if (type === 'powers') {
      const max = maxPowerGrade(sheet, spec);
      const cost = quotePower(sheet, item, stats.gifts.powers);
      const inside = inOriginKit(sheet, spec);
      currency = (cost == null ? 'Definir custo' : cost + ' PAX') + ' · Grau ' + item.grade;
      fields += '<div class="form-grid three">' + numeric('Grau', prefix + '.grade', item.grade, 1, 100) +
        numeric('Custo total manual em PAX', prefix + '.pax', item.pax ?? '', 0, 10000) +
        (spec && spec.group !== 'Artefato' ? check('Limitação de Poder · p. 197', prefix + '.limited', item.limited) : '') + '</div>' +
        (spec ? '<p class="fine muted">Livro básico · p. ' + spec.page + (sheet.origin ? (inside ? ' · pertence ao kit' : ' · fora do kit') : '') +
          (Number.isFinite(max) ? ' · Grau ' + max + ' como teto padrão' : '') + '</p>' : '');
    } else if (type === 'attacks') {
      fields += '<div class="form-grid three">' + numeric('Ajuste sobre o ataque base', prefix + '.attack', item.attack, -100, 100) +
        input('Dano', prefix + '.damage', item.damage, 'placeholder="Ex. 1d6 + 3"') +
        input('Alcance', prefix + '.reach', item.reach, 'placeholder="Ex. Adjacente"') + '</div>';
      currency = sign(stats.attack + item.attack) + (item.damage ? ' · ' + item.damage : '');
    } else {
      const isGift = type === 'knowledge' ? stats.gifts.knowledge.has(item.key) : type === 'traits' && stats.gifts.traits.has(item.key);
      currency = (isGift ? 0 : item.pax ?? spec?.pax ?? (type === 'equipment' ? 0 : 4)) + ' PAX';
      fields += '<div class="form-grid two">' + numeric('Custo manual em PAX', prefix + '.pax', item.pax ?? '', 0, 10000) +
        (spec?.group === 'Armadura' ? check('Armadura em uso', prefix + '.equipped', item.equipped) : '') + '</div>';
    }
    fields += textarea(type === 'powers' ? 'Técnicas, ativações e efeitos' : 'Detalhes', prefix + '.note', item.note, 'rows="2"');
  }
  return '<article class="resource-row"><div class="resource-header"><div><h3>' + esc(title) + '</h3><p class="fine"' + (item.granted ? '' : ' data-row-value="' + type + ':' + esc(item.id) + '"') + '>' +
    esc(item.granted ? 'Origem · Grau ' + item.grade : currency) + '</p></div>' + remove + '</div>' + fields + '</article>';
}

function resourcesView(sheet, stats) {
  const freeOptions = stats.powerRows.filter(({ key }) => inOriginKit(sheet, powerById[key])).map(({ key }) => powerById[key]);
  const uniqueOptions = [...new Map(freeOptions.map((item) => [item.id, item])).values()];
  const free = select('Grau gratuito do Kit de Poderes', 'freePower', uniqueOptions, sheet.freePower, uniqueOptions.length ? 'Selecione' : 'Adicione um Poder do kit');
  return Object.entries(collections).map(([type, config]) => {
    const rows = type === 'powers' ? stats.powerRows : sheet[type];
    const talents = type === 'knowledge' ? stats.gifts.knowledge : type === 'traits' ? stats.gifts.traits : new Set();
    const gifted = [...talents].filter((id) => !rows.some((item) => item.key === id)).map((id) => config.index[id].name);
    const addBtn = button('Adicionar', 'open-catalog', 'plus', 'btn compact', 'data-list="' + type + '" aria-label="Adicionar ' + config.singular + '"');
    return section(config.name, type === 'powers' ? 'Catálogo do livro básico, com Grau e PAX.' : '',
      (type === 'powers' ? free : '') +
      (gifted.length ? '<p class="fine muted">Da Origem · ' + esc(gifted.join(', ')) + '</p>' : '') +
      (rows.length ? '<div class="resource-list">' + rows.map((item) => rowEditor(type, item, sheet, stats)).join('') + '</div>' :
        '<p class="fine muted empty-line">Use Adicionar para preencher esta seção.</p>'), config.glyph, addBtn);
  }).join('');
}

function tracker(label, key, value, description) {
  return '<div class="tracker"><span>' + esc(label) + '</span><div class="track-number">' +
    button('Diminuir ' + label, 'track', 'minus', 'icon-btn icon-only', 'data-key="' + key + '" data-delta="-1" aria-label="Diminuir ' + label + '"') +
    '<output>' + esc(value) + '</output>' +
    button('Aumentar ' + label, 'track', 'plus', 'icon-btn icon-only', 'data-key="' + key + '" data-delta="1" aria-label="Aumentar ' + label + '"') +
    '</div><small>' + esc(description) + '</small></div>';
}

function playView(sheet, stats) {
  const gadgets = sheet.equipment.filter((item) => equipmentById[item.key]?.group === 'Apetrecho');
  return section('Painel de mesa', 'Os registros da cena ficam junto da ficha.', '<div class="track-grid">' +
    tracker('Determinação atual', 'current', stats.currentDeterm, 'Base atual · ' + stats.maxDeterm) +
    tracker('Pontos de Roteiro', 'points', sheet.scene.points, 'Registro da Edição') +
    tracker('Ações', 'actions', sheet.scene.actions, 'Por turno · até 3') + '</div>' +
    '<div class="button-row">' + button('Novo turno', 'turn', 'history', 'btn') +
    button('Recuperar Determinação', 'recover', 'plus', 'btn') + '</div>', 'target') +
    section('Condições e Status', '', '<div class="condition-grid">' + conditions.map((name) =>
      '<label class="checkbox condition"><input type="checkbox" data-condition="' + esc(name) + '" ' +
      (sheet.scene.conditions.includes(name) ? 'checked' : '') + '> ' + esc(name) + '</label>').join('') + '</div>' +
      textarea('Status e efeitos ativos', 'scene.status', sheet.scene.status, 'rows="3"') +
      (sheet.expansion ? tracker('Reputação do grupo', 'reputation', sign(sheet.scene.reputation), 'Vanguard Bay · de −3 a +3') : ''), 'shield') +
    (gadgets.length ? section('Apetrechos', 'Controle os usos disponíveis na Edição.', '<div class="track-grid">' +
      gadgets.map((item) => tracker(equipmentById[item.key].name, 'use:' + item.id, sheet.scene.uses[item.id] ?? 3, 'Usos restantes')).join('') +
      '</div>' + button('Repor apetrechos', 'refill', 'history', 'btn'), 'gem') : '') +
    section('Ataques e anotações', '', statStrip(stats) +
      (sheet.attacks.length ? '<ul class="attack-list">' + sheet.attacks.map((item) => '<li><b>' + esc(item.name || 'Ataque') +
        '</b><span>' + [sign(stats.attack + item.attack), item.damage, item.reach].filter(Boolean).map(esc).join(' · ') + '</span></li>').join('') + '</ul>' : '') +
      textarea('Anotações', 'notes', sheet.notes, 'rows="6"'), 'book');
}

function reviewView(sheet, stats) {
  const items = [
    ...stats.errors.map((value) => ['error', 'alert', value]),
    ...stats.warnings.map((value) => ['warning', 'info', value]),
  ];
  if (!items.length) items.push(['success', 'check', 'Nenhuma pendência nas verificações automáticas.']);
  return section('Revisão da ficha', 'Confira os custos, limites do Tier e escolhas obrigatórias antes de levar à mesa.',
    '<ul class="review-list">' + items.map(([kind, glyph, value]) => '<li class="' + kind + '">' + icon(glyph) + esc(value) + '</li>').join('') +
    '</ul><p class="fine muted">Técnicas, pré-requisitos específicos e exceções podem ser conferidos com o Editor no livro básico.</p>' +
    '<div class="button-row">' + button('Imprimir ou salvar PDF', 'print', 'print', 'btn primary') +
    button('Exportar ficha JSON', 'export-one', 'download', 'btn') +
    external(links.publisher, 'Livro básico · D20 Culture', 'btn') + '</div>', 'check') +
    '<section class="panel visual-sheet">' + printableSheet(sheet, stats) + '</section>';
}

export function summary(stats) {
  return '<div class="summary-stat"><span>PAX gastos</span><strong data-stat="spent">' + countText(stats.spent) + '</strong></div>' +
    '<div class="summary-stat"><span>Orçamento</span><strong data-stat="budget">' + stats.budget + '</strong></div>' +
    '<div class="summary-stat ' + (stats.left < 0 ? 'over' : '') + '" id="pax-balance"><span>PAX restantes</span><strong data-stat="left">' + countText(stats.left) +
    '</strong></div>';
}

export function sheetView(sheet, tab) {
  const stats = calculate(sheet);
  let content;
  if (tab === 'stats') content = statsView(sheet, stats);
  else if (tab === 'resources') content = resourcesView(sheet, stats);
  else if (tab === 'play') content = playView(sheet, stats);
  else if (tab === 'review') content = reviewView(sheet, stats);
  else content = identityView(sheet);
  return '<nav class="breadcrumb" aria-label="Localização"><a href="/">Torre de Vigilância</a><span aria-hidden="true">/</span><a href="/fichas">Fichas de Herói</a></nav>' +
    '<section class="editor-banner"><img src="' + art.fichas.image + '" alt=""><div class="editor-title">' +
    '<p class="eyebrow gold">FICHA DE HERÓI</p><h1 id="sheet-title">' + esc(sheet.name || 'Novo herói') + '</h1><p>' +
    ['Tier ' + sheet.tier + ' · ' + tiers[sheet.tier].name, originById[sheet.origin]?.name, archetypeById[sheet.archetype]?.name].filter(Boolean).map(esc).join(' · ') + '</p></div>' +
    '<div class="button-row editor-actions">' + button(sheet.favorite ? 'Favorita' : 'Favoritar', 'favorite', 'star', 'btn compact', 'aria-pressed="' + sheet.favorite + '"') +
    button('Duplicar', 'duplicate', 'copy', 'btn compact') + button('Imprimir', 'print', 'print', 'btn compact') + '</div></section>' +
    '<nav class="tab-bar" aria-label="Seções da ficha">' + tabs.map(([id, name, glyph]) =>
      button(name, 'sheet-tab', glyph, tab === id ? 'tab active' : 'tab', 'data-id="' + id + '" aria-pressed="' + (tab === id) + '"')).join('') + '</nav>' +
    '<div class="editor-layout"><div class="editor-content">' + content + '</div><aside class="editor-side"><section class="panel sticky-summary">' +
    '<div class="row-heading"><h2>Resumo</h2></div><div class="summary-row">' + summary(stats) + '</div>' +
    '<span id="save-label" class="save-label">' + icon('check') + ' Salva neste navegador</span>' +
    '<div class="summary-actions">' + button('Revisar ficha', 'sheet-tab', 'check', 'btn primary', 'data-id="review"') +
    button('Exportar JSON', 'export-one', 'download', 'btn') + button('Excluir ficha', 'delete-sheet', 'trash', 'btn subtle danger') + '</div></section></aside></div>';
}

export function printableSheet(sheet, stats = calculate(sheet)) {
  const row = (key, value) => value ? '<div class="print-fact"><b>' + esc(key) + '</b><span>' + esc(value) + '</span></div>' : '';
  const block = (name, body) => body ? '<section class="print-block"><h3>' + esc(name) + '</h3>' + body + '</section>' : '';
  const detail = (title, text) => '<div class="printed-detail"><b>' + esc(title) + '</b>' + (text ? '<p>' + esc(text) + '</p>' : '') + '</div>';
  const list = (type) => sheet[type].map((item) => detail(collections[type].index[item.key]?.name ?? item.name, item.note)).join('');
  const origin = originById[sheet.origin];
  const archetype = archetypeById[sheet.archetype];
  return '<article class="print-sheet"><header class="printed-head"><div><p>JUSTICE LEAGUE UNLIMITED RPG · FICHA DE HERÓI</p><h2>' +
    esc(sheet.name || 'Herói sem nome') + '</h2><p>' + esc([sheet.civil, 'Tier ' + sheet.tier + ' · ' + tiers[sheet.tier].name].filter(Boolean).join(' / ')) +
    '</p></div>' + (sheet.portrait ? '<img src="' + esc(sheet.portrait) + '" alt="">' : '') + '</header>' +
    '<div class="print-facts">' + row('Origem', origin?.name) + row('Arquétipo', archetype?.name) + row('Identidade', sheet.identity) +
    row('Base', sheet.place) + row('Afiliação', sheet.team) + row('PAX gastos', countText(stats.spent) + ' / ' + stats.budget) + '</div>' +
    block('Atributos', '<div class="print-attributes">' + attributes.map((attr) => row(attr, sign(stats.attrs[attr]))).join('') + '</div>') +
    block('Valores de jogo', '<div class="print-attributes">' + Object.entries(statLabels).map(([key, label]) => row(label, String(shownStat(key, stats[key])))).join('') + '</div>') +
    block('Condições e cena', '<div class="print-facts">' + row('Determinação atual', String(stats.currentDeterm)) + row('Pontos de Roteiro', String(sheet.scene.points)) +
    row('Condições', conditions.map((item) => (sheet.scene.conditions.includes(item) ? '☑ ' : '□ ') + item).join('  ')) + row('Status', sheet.scene.status) +
    (sheet.expansion ? row('Reputação do grupo', sign(sheet.scene.reputation)) : '') + '</div>') +
    block('Poderes', stats.powerRows.map((item) => detail((powerById[item.key]?.name ?? item.name ?? 'Poder') + ' · Grau ' + item.grade, item.note)).join('')) +
    block('Habilidades de Arquétipo', sheet.skills.map((name) => detail(name, '')).join('')) +
    block('Conhecimentos', [...stats.gifts.knowledge].filter((id) => !sheet.knowledge.some((item) => item.key === id)).map((id) => detail(knowledgeById[id].name, '')).join('') + list('knowledge')) +
    block('Traços', [...stats.gifts.traits].filter((id) => !sheet.traits.some((item) => item.key === id)).map((id) => detail(traitById[id].name, '')).join('') + list('traits')) +
    block('Equipamentos', list('equipment')) +
    block('Ataques', sheet.attacks.map((item) => detail((item.name || 'Ataque') + ' · ' + [sign(stats.attack + item.attack), item.damage, item.reach].filter(Boolean).join(' · '), item.note)).join('')) +
    block('Limitações', (origin?.limit ? detail('Da Origem', origin.limit) : '') + (archetype ? detail('Do Arquétipo', archetype.limit) : '') +
      (sheet.limitName ? detail([sheet.limitName, sheet.limitType].filter(Boolean).join(' · '), sheet.limitNote) : '')) +
    block('História e anotações', [row('Motivação', sheet.mission), row('Conceito', sheet.concept), row('História', sheet.history), row('Aparência', sheet.appearance), row('Anotações', sheet.notes)].join('')) +
    '<footer>Ficha independente para o sistema Entropia · Torre de Vigilância</footer></article>';
}

export function libraryRows(type, query, sheet) {
  const group = collections[type];
  const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const search = normalize(query.trim());
  const available = group.options.filter((item) => (!item.expansion || sheet.expansion) &&
    (!search || normalize(item.name + ' ' + (item.group ?? '')).includes(search)));
  return available.length ? available.map((item) => {
    const duplicateAllowed = ['treinamento-adicional', 'equipamento-unico', 'academico'].includes(item.id) || type === 'equipment';
    const duplicate = !duplicateAllowed && sheet[type].some((row) => row.key === item.id);
    const details = [item.group, item.pax == null ? 'Custo a definir' : item.pax + ' PAX' + (type === 'powers' && item.max > 1 ? '/Grau' : ''),
      item.page ? 'p. ' + item.page : '', item.expansion ? 'Vanguard Bay' : '',
      type === 'powers' && sheet.origin ? (inOriginKit(sheet, item) ? 'Do kit' : 'Fora do kit') : ''];
    return '<button type="button" class="catalog-row" data-action="add-row" data-list="' + type + '" data-id="' + item.id + '"' +
      (duplicate ? ' disabled' : '') + '><span><strong>' + esc(item.name) + '</strong><small>' + esc(details.filter(Boolean).join(' · ')) +
      '</small></span>' + icon(duplicate ? 'check' : 'plus') + '</button>';
  }).join('') : '<p class="fine muted empty-line">Nenhuma opção encontrada.</p>';
}
