import { clockSizes } from './editor-scenes.mjs';
import { button, esc } from './ui.mjs';

const integrityEffects = [
  'Colapso do Local', 'Poucos civis e facções hostis', 'Heróis perdem 1d12 DET', 'Serviços essenciais falham',
  'Desvantagem para acalmar ou controlar a população', 'Interdição e reação das autoridades',
  'Ao menos um civil precisa de resgate em cada Rodada', '−3 para perceber, buscar e rastrear',
  'Danos iniciais e trânsito em desordem', 'Local intacto',
];

const actions = [
  ['sucesso', 'Sucesso'], ['dupla', 'Página Dupla'], ['fracasso', 'Fracasso'], ['corte', 'Corte Editorial'],
  ['perigo', 'Avançar perigo'],
];

function sceneView(scene) {
  const status = { contida: 'Objetivo cumprido', consequencia: 'Relógio completo' }[scene.result];
  const act = (value, label) => button(label, 'editor-scene', null, 'btn',
    'data-id="' + esc(scene.id) + '" data-value="' + value + '"');
  return '<article class="manual-rule"><h3>' + esc(scene.title) + '</h3><p>' +
    (scene.catastrophe ? 'Catástrofe · Tensão ' + scene.target + ' · Desastre ' + scene.disaster : 'Relógio de Resgate') +
    '</p><p>' + esc(scene.consequence) + '</p><label>Relógio · ' + scene.clock + '/' + scene.size +
    '<progress value="' + scene.clock + '" max="' + scene.size + '"></progress></label>' +
    '<p>Integridade ' + scene.integrity + '/10 · ' + integrityEffects[scene.integrity - 1] + '</p>' +
    (status ? '<p><strong>' + status + (scene.result === 'consequencia' && scene.impact ?
      ' · Impacto ' + scene.impact + ' na Integridade' : '') + '</strong></p>' : '<div class="button-row">' +
      actions.filter(([id]) => scene.catastrophe || !['sucesso', 'dupla'].includes(id)).map(([id, label]) => act(id, label)).join('') +
      (!scene.catastrophe ? act('objetivo', 'Concluir Resgate') : '') + '</div>') +
    (scene.integrity > 1 ? '<div class="button-row">' + act('integridade', 'Dano colateral · −1 Integridade') + '</div>' : '') + '</article>';
}

export function editorView(scenes) {
  const numeric = (label, name, value, min, max) => '<label class="field">' + label + '<input type="number" name="' +
    name + '" value="' + value + '" min="' + min + '" max="' + max + '" step="1" required></label>';
  return '<section id="mesa-do-editor" class="panel manual-chapter"><h2>Mesa do Editor</h2>' +
    '<p>Registre o resultado final de cada Teste de Resgate, depois de resolver Quase! e ajustes de mesa.</p>' +
    '<div class="manual-reference-grid">' + scenes.map(sceneView).join('') + '</div>' +
    '<details' + (scenes.length ? '' : ' open') + '><summary>Preparar Resgate ou Catástrofe</summary>' +
    '<form id="editor-scene-form"><div class="form-grid two">' +
    '<label class="field">Título<input name="title" required maxlength="120"></label>' +
    '<label class="field">Tipo<select name="kind"><option value="rescue">Resgate</option><option value="catastrophe">Catástrofe</option></select></label>' +
    '<label class="field">Segmentos do Relógio<select name="size">' + clockSizes.map((size) =>
      '<option' + (size === 4 ? ' selected' : '') + '>' + size + '</option>').join('') + '</select></label>' +
    numeric('Integridade inicial', 'integrity', 10, 1, 10) + '</div>' +
    '<label class="field">Consequência do Relógio completo<input name="consequence" required maxlength="450"></label>' +
    '<div class="form-grid three" id="catastrophe-fields" hidden>' + numeric('Número-Alvo', 'target', 15, 1, 500) +
    numeric('Valor de Desastre', 'disaster', 8, 1, 100) + numeric('Impacto', 'impact', 1, 0, 9) + '</div>' +
    '<label id="rescue-collateral" class="checkbox"><input type="checkbox" name="collateral"> Aplicar perda de Integridade se o Relógio completar</label>' +
    '<button type="submit" class="btn primary">Criar Cena</button></form></details></section>';
}
