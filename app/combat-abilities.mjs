import { equipmentById } from './entropy-data.mjs';
import { canReact, detCost, payAction, recordPlay } from './combat.mjs';

const abilities = [
  { id: 'block', name: 'Bloquear', reaction: true, actions: 1, note: 'Contra um ataque físico.' },
  { id: 'dodge', name: 'Esquivar', reaction: true, actions: 1 },
  { id: 'giant', name: 'Ativar Gigantificação', power: 'forma-gigante', actions: 1, det: 2, note: '+2 Potência, +2 Resistência e +1 RD por Grau. Manutenção de 1 DET ao avançar o turno.' },
  { id: 'brace', name: 'Aguentar o Tranco', power: 'resistencia-aprimorada', actions: 2, det: 1, note: 'Some o Grau à RD aplicável ao próximo ataque até seu próximo Turno.' },
  { id: 'tickles', name: 'Faz Cócegas', power: 'invulnerabilidade', reaction: true, actions: 1, det: 1, use: 'sceneUses', note: 'Reaja a uma Página Dupla de ataque contra você para anular o ataque.' },
  { id: 'accelerated', name: 'Movimento Acelerado', power: 'forca-de-aceleracao', reaction: true, actions: 1, det: 1, note: 'Faça uma Ação de Movimento fora do seu Turno.' },
  { id: 'speed-rescue', name: 'Resgate Relâmpago', power: 'forca-de-aceleracao', actions: 1, det: 6, note: 'Em Cena de Resgate, salve os civis no mesmo Local.' },
  { id: 'rapid-mind', name: 'Mente Acelerada', power: 'forca-de-aceleracao', actions: 1, det: 1, note: 'Ganhe Vantagem no próximo Teste de Mente sobre o assunto da fonte consultada.' },
  { id: 'scan', name: 'Varredura Completa', power: 'forca-de-aceleracao', grade: 3, actions: 1, det: 4, note: 'O Editor revela um detalhe, uma pista ou a posição dos inimigos.' },
  { id: 'phase', name: 'Vibração Molecular', power: 'forca-de-aceleracao', grade: 3, move: true, actions: 1, det: 4, note: 'Atravesse uma barreira durante o movimento.' },
  { id: 'here', name: 'Tô Aqui!', power: 'forca-de-aceleracao', grade: 3, reaction: true, actions: 1, det: 4, use: 'roundUses', note: 'Reaja ao ser alvo de um ataque. Anule o Dano e reapareça Próximo à fonte.' },
  { id: 'speed-item', name: 'É pra Já! · item comum', power: 'forca-de-aceleracao', grade: 2, use: 'editionUses', note: 'Obtenha um item comum que esteja no mesmo Local.' },
  { id: 'speed-move', name: 'É pra Já! · movimento antes ou depois de atacar', power: 'forca-de-aceleracao', grade: 2, move: true, actions: 0, use: 'turnUses', note: 'Uma Ação de Movimento gratuita por Turno, antes ou depois de um Ataque.' },
  { id: 'truth', name: 'Verdade e Justiça', skill: 'Verdade e Justiça', det: 4, use: 'sceneUses',
    note: 'Passe no Teste para revelar a verdade, mostrar o invisível ou expor corrupção.' },
];

export function combatAbilities(sheet, stats) {
  const { scene } = sheet;
  const movementBlocked = scene.statuses.some((status) => ['Imobilizado', 'Congelado'].includes(status));
  return abilities.filter((item) => (!item.power || stats.powerGrade(item.power) >= (item.grade ?? 1)) &&
    (!item.skill || sheet.skills.some((skill) => skill.toLowerCase() === item.skill.toLowerCase())) &&
    (item.id !== 'giant' || !stats.giant)
  ).map((item) => {
    const movement = item.move || item.id === 'accelerated';
    const actions = (item.actions ?? 0) + Number(Boolean(movement) && scene.statuses.includes('Lento'));
    const det = detCost(sheet, item.det ?? 0, actions, Boolean(item.power && item.det));
    const disabled = (item.reaction && !canReact(sheet)) || (movement && movementBlocked) ||
      (item.id === 'speed-rescue' && scene.mode !== 'resgate') ||
      actions > scene.actions || det > stats.currentDeterm || (item.use && scene[item.use].includes(item.id));
    return { ...item, actions, det, disabled };
  });
}

export function useCombatAbility(sheet, stats, id) {
  if (id === 'end-giant' && stats.giant) {
    sheet.scene.giant = false;
    recordPlay(sheet, 'Gigantificação encerrada');
    return true;
  }
  const ability = combatAbilities(sheet, stats).find((item) => item.id === id);
  if (!ability || ability.disabled || !payAction(sheet, stats, ability.actions, ability.det, ability.reaction)) return false;
  if (ability.use) sheet.scene[ability.use].push(id);
  if (id === 'giant') sheet.scene.giant = true;
  if (id === 'brace') sheet.scene.brace = true;
  const defense = id === 'block' ? stats.defense + stats.attrs.Resistência : stats.defense + stats.attrs.Agilidade;
  const result = id === 'block' || id === 'dodge' ? 'Defesa ' + defense : ability.note;
  recordPlay(sheet, [ability.name, ability.actions ? ability.actions + ' Ação(ões)' : '', ability.det ? ability.det + ' DET' : '', result].filter(Boolean).join(' · '));
  return true;
}

export const hasTrait = (sheet, stats, id) => stats.gifts.traits.has(id) || sheet.traits.some(({ key }) => key === id);

export function obtainGadget(sheet, stats, key) {
  if (!Object.hasOwn(equipmentById, key) || equipmentById[key].group !== 'Apetrecho' ||
      !hasTrait(sheet, stats, 'apetrechos-de-bolso') || sheet.scene.sceneUses.includes('pocket') ||
      sheet.scene.pocket.includes(key) || !payAction(sheet, stats, 0, 1)) return false;
  sheet.scene.pocket.push(key);
  sheet.scene.sceneUses.push('pocket');
  recordPlay(sheet, 'Apetrechos de Bolso · ' + equipmentById[key].name + ' obtido por 1 DET');
  return true;
}

export function carriedGadgets(sheet) {
  return [
    ...sheet.equipment.filter(({ key }) => Object.hasOwn(equipmentById, key) && equipmentById[key].group === 'Apetrecho'),
    ...sheet.scene.pocket.map((key) => ({ id: 'pocket:' + key, key })),
  ];
}

export function useGadget(sheet, stats, id) {
  const item = carriedGadgets(sheet).find((entry) => entry.id === id);
  const uses = sheet.scene.uses[id] ?? 3;
  if (!item || uses < 1 || !payAction(sheet, stats, 1)) return false;
  sheet.scene.uses[id] = uses - 1;
  recordPlay(sheet, equipmentById[item.key].name + ' · 1 Ação · ' + (uses - 1) + ' uso(s) restante(s)');
  return true;
}

export function startSheetEdition(sheet) {
  sheet.scene.uses = {};
  sheet.scene.editionUses = [];
  sheet.scene.immortalUsed = false;
  sheet.scene.immortalOffered = false;
  sheet.scene.immortalPending = false;
  sheet.scene.points = 0;
  recordPlay(sheet, 'Nova Edição · usos por Edição e Apetrechos repostos');
}
