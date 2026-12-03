import { attributes, equipment, equipmentById } from './entropy-data.mjs';
import { actionPenalty, attackOptions, combatValues } from './combat.mjs';
import { carriedGadgets, combatAbilities, hasTrait } from './combat-abilities.mjs';
import { equipmentRules } from './manual-catalog.mjs';
import { actionsForTurn } from './play.mjs';
import { button, esc, section } from './ui.mjs';

const option = (value, label) => '<option value="' + esc(value) + '">' + esc(label) + '</option>';
const select = (label, name, values) => '<label class="field">' + label + '<select name="' + name + '">' + values + '</select></label>';
const numeric = (label, name, value, min, max) => '<label class="field">' + label + '<input name="' + name +
  '" type="number" value="' + value + '" min="' + min + '" max="' + max + '" step="1" required inputmode="numeric"></label>';
const check = (name, label, checked = false) => '<label class="checkbox"><input name="' + name + '" type="checkbox"' +
  (checked ? ' checked' : '') + '> ' + label + '</label>';
const edge = numeric('Vantagens menos Desvantagens da situação', 'edge', 0, -10, 10);

export function combatDialog(kind, sheet, base) {
  const stats = combatValues(sheet, base);
  if (kind === 'attack') {
    const attacks = attackOptions(sheet, stats);
    return select('Ataque', 'id', attacks.map(({ id, label }) => option(id, label)).join('')) +
      '<div class="form-grid two">' +
      select('Ações', 'actions', [1, 2, 3].slice(0, sheet.scene.actions).map((count, i) =>
        option(count, ['1 · Padrão', '2 · Concentrado', '3 · Total'][i])).join('')) +
      numeric('Defesa do alvo', 'target', 18, 0, 500) + edge + numeric('Outro ajuste de Ataque', 'modifier', 0, -100, 100) +
      numeric('Penalidade por ataque anterior', 'penalty', 5, 0, 5) + '</div>' +
      '<p class="fine muted">A penalidade acumulada de −' + actionPenalty(sheet) + ' e os Status aplicáveis entram no cálculo.</p>' +
      '<p class="fine muted">Use 1 Ação para ataques de Poder com custo próprio. Conte alcance, cobertura e efeitos situacionais entre as Vantagens e Desvantagens. Para Tornado Escarlate, resolva o movimento alternativo e outros alvos com a mesma jogada na mesa.</p>' +
      (stats.naturalWeaponBonus ? check('reroll', 'Rerrolar resultados 1 no Dano de Presas / Garras', true) : '') +
      (stats.powerGrade('superforca') ? check('powerful', 'Golpe Poderoso · +1 Ação e 1 DET no ataque corpo a corpo desarmado') : '');
  }
  if (kind === 'damage') {
    return '<div class="form-grid two">' + numeric('Dano bruto', 'raw', '', 0, 100000) +
      numeric('RD aplicável ao dano recebido', 'rd', stats.rd +
        (sheet.scene.brace ? stats.powerGrade('resistencia-aprimorada') : 0), 0, 100000) + '</div>' +
      '<p class="fine muted">Ajuste a RD se algum bônus não cobrir a fonte. Inclua Aguentar o Tranco somente para o próximo ataque recebido.</p>' +
      check('isAttack', 'Dano de um Ataque', true) + check('critical', 'Foi uma Página Dupla de Ataque') +
      check('condition', 'Absorver todo o Dano do Ataque marcando uma Condição');
  }
  if (kind === 'action') {
    return '<label class="field">Ação, técnica ou poder<input name="label" required maxlength="180"></label>' +
      '<div class="form-grid two">' + numeric('Ações', 'actions', 1, 0, sheet.scene.actions) +
      numeric('Custo em DET', 'det', 0, 0, stats.currentDeterm) + '</div>' +
      check('attack', 'Conta como um Ataque') + check('reaction', 'É uma Reação') + check('power', 'Ativação de um Poder');
  }
  if (kind === 'initiative') {
    return '<p>Iniciativa base ' + stats.initiative + '. Cada DET gasta no início do combate soma +1.</p>' +
      numeric('DET a gastar', 'det', 1, 1, stats.currentDeterm);
  }
  const rescue = sheet.scene.mode === 'resgate' ? select('Ações Heroicas de Resgate', 'actions',
    [option(0, 'Teste sem gastar Ações'), ...[1, 2, 3].slice(0, sheet.scene.actions)
      .map((count) => option(count, count + (count === 1 ? ' Ação' : ' Ações')))].join('')) : '';
  return '<div class="form-grid two">' + select('Atributo', 'attribute', attributes.map((item) => option(item, item)).join('')) +
    numeric('Tensão ou total do oponente', 'target', 15, -500, 500) + edge +
    numeric('Outro ajuste no Teste', 'modifier', 0, -100, 100) + rescue + '</div>' +
    check('opposed', 'Teste Oposto · compare os totais') +
    '<p class="fine muted">Escolha a Tensão com o Editor. Ferido e os Status ligados ao Atributo entram no cálculo.</p>';
}

export function combatPanel(sheet, base) {
  const stats = combatValues(sheet, base);
  const available = actionsForTurn(sheet) > 0;
  const actions = available && sheet.scene.actions > 0;
  const choices = combatAbilities(sheet, stats);
  const statuses = sheet.scene.statuses;
  const turns = '<div class="button-row">' +
    button('Rolar Teste', 'combat-dialog', 'shuffle', 'btn', 'data-id="test"' + (available ? '' : ' disabled')) +
    button('Rolar Ataque', 'combat-dialog', 'target', 'btn', 'data-id="attack"' + (actions ? '' : ' disabled')) +
    button('Receber Dano', 'combat-dialog', 'shield', 'btn', 'data-id="damage"') +
    button('Registrar Ação', 'combat-dialog', 'plus', 'btn', 'data-id="action"' + (available ? '' : ' disabled')) +
    button('Nova Rodada', 'combat-round', 'history', 'btn') + '</div>';
  const details = '<div class="button-row">' + choices.map(({ id, name, det, disabled }) =>
    button(name + (det ? ' · ' + det + ' DET' : ''), 'combat-ability', null, 'btn', 'data-id="' + id + '"' +
      (disabled || !available ? ' disabled' : ''))).join('') +
    (stats.giant ? button('Voltar ao tamanho normal', 'combat-ability', null, 'btn', 'data-id="end-giant"') : '') + '</div>';
  const initiative = stats.initiative + sheet.scene.initiativeBoost;
  const facts = '<p>Iniciativa ' + initiative + ' · Defesa ' + stats.defense + ' · Bloqueio ' + (stats.defense + stats.attrs.Resistência) +
    ' · Esquiva ' + (stats.defense + stats.attrs.Agilidade) + ' · RD ' + stats.rd + '</p><p class="fine muted">' +
    (sheet.scene.reacted ? 'Reação usada nesta Rodada.' : 'Reação disponível com uma Ação em reserva.') +
    ' Penalidade do próximo Ataque: ' + (actionPenalty(sheet) ? '−' + actionPenalty(sheet) : '0') + '.</p>' +
    (stats.giant ? '<p class="fine">Forma Gigante · Potência ' + stats.attrs.Potência + ' · Resistência ' + stats.attrs.Resistência +
      ' · 1 DET de manutenção ao avançar o turno.</p>' : '') +
    (sheet.scene.brace ? '<p class="fine">Aguentar o Tranco · +' + stats.powerGrade('resistencia-aprimorada') + ' RD contra o próximo ataque.</p>' : '') +
    (stats.powerGrade('forca-de-aceleracao') >= 3 ? '<p class="fine">Força de Aceleração · ' +
      (stats.powerGrade('forca-de-aceleracao') >= 5 ? 'deslocamento sem limite por Zonas conforme a escala do Poder' :
        (stats.powerGrade('forca-de-aceleracao') >= 4 ? '3' : '2') + ' Zonas por Ação de Movimento') + '.</p>' : '') +
    (statuses.some((status) => ['Congelado', 'Envenenado', 'Envolto', 'Queimado'].includes(status)) ?
      '<p class="fine">Resolva em Receber Dano os efeitos contínuos da Rodada e informe a RD aplicável à fonte.</p>' : '');
  const boost = available && stats.currentDeterm > 0 && !sheet.scene.initiativeBoost ?
    button('Aumentar Iniciativa', 'combat-dialog', null, 'btn', 'data-id="initiative"') : '';
  const almost = sheet.scene.lastTest && sheet.scene.lastTest <= stats.currentDeterm && available ?
    button('Quase! · ' + sheet.scene.lastTest + ' DET', 'combat-almost', 'plus', 'btn') : '';
  const immortal = sheet.scene.immortalPending ? '<p class="fine">Imortal · retorno previsto na próxima Rodada.</p>' :
    sheet.scene.immortalOffered && sheet.scene.conditions.includes('K.O.') ?
      button('Escolher retorno de Imortal', 'combat-immortal', 'plus', 'btn') : '';
  const log = sheet.scene.log.length ? '<ol class="combat-log" aria-label="Últimas ações e rolagens">' +
    sheet.scene.log.map((entry) => '<li>' + esc(entry) + '</li>').join('') + '</ol>' : '';
  return section('Combate e Testes', '', turns + facts + details + boost + almost + immortal + log, 'target');
}

export function gadgetDialog(sheet) {
  return select('Apetrecho a obter', 'id', equipment.filter(({ group, id }) => group === 'Apetrecho' && !sheet.scene.pocket.includes(id))
    .map((item) => option(item.id, item.name)).join(''));
}

export function gadgetPanel(sheet, stats, tracker) {
  const gadgets = carriedGadgets(sheet);
  const pocket = hasTrait(sheet, stats, 'apetrechos-de-bolso');
  if (!gadgets.length && !pocket) return '';
  const add = pocket ? button('Obter Apetrecho · 1 DET', 'combat-dialog', 'plus', 'btn', 'data-id="pocket"' +
    (sheet.scene.sceneUses.includes('pocket') || stats.currentDeterm < 1 || !actionsForTurn(sheet) ? ' disabled' : '')) : '';
  const rows = gadgets.map(({ id, key }) => {
    const uses = sheet.scene.uses[id] ?? 3;
    return '<div>' + tracker(equipmentById[key].name, 'use:' + id, uses, 'Usos restantes', 0, 3) +
      button('Usar · 1 Ação', 'combat-gadget', null, 'btn', 'data-id="' + esc(id) + '"' +
        (uses && sheet.scene.actions && actionsForTurn(sheet) ? '' : ' disabled')) +
      '<p class="fine">' + esc(equipmentRules[equipmentById[key].name]?.[1] || '') + '</p></div>';
  }).join('');
  return section('Apetrechos', 'Recarregam no início da Edição.', add + '<div class="track-grid">' + rows + '</div>', 'gem');
}
