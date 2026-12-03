import { clockSizes } from './editor-scenes.mjs';
import { button, esc, options } from './ui.mjs';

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
  return '<details class="manual-rule editor-card" data-disclosure="scene-' + esc(scene.id) + '" open><summary><strong>' +
    esc(scene.title) + '</strong></summary><p>' +
    (scene.catastrophe ? 'Catástrofe · Tensão ' + scene.target + ' · Desastre ' + scene.disaster : 'Relógio de Resgate') +
    '</p><p>' + esc(scene.consequence) + '</p><label>Relógio · ' + scene.clock + '/' + scene.size +
    '<progress value="' + scene.clock + '" max="' + scene.size + '"></progress></label>' +
    '<p>Integridade ' + scene.integrity + '/10 · ' + integrityEffects[scene.integrity - 1] + '</p>' +
    (status ? '<p><strong>' + status + (scene.result === 'consequencia' && scene.impact ?
      ' · Impacto ' + scene.impact + ' na Integridade' : '') + '</strong></p>' : '<div class="button-row">' +
      actions.filter(([id]) => scene.catastrophe || !['sucesso', 'dupla'].includes(id)).map(([id, label]) => act(id, label)).join('') +
      (!scene.catastrophe ? act('objetivo', 'Concluir Resgate') : '') + '</div>') +
    '<div class="button-row">' + (scene.integrity > 1 ? act('integridade', 'Dano colateral · −1 Integridade') : '') +
    act('editar', 'Editar Cena') + act('excluir', 'Excluir Cena') + '</div></details>';
}

export function editorSceneFields(scene = null) {
  const numeric = (label, name, value, min, max) => '<label class="field">' + label + '<input type="number" name="' +
    name + '" value="' + value + '" min="' + min + '" max="' + max + '" step="1" required></label>';
  const catastrophe = scene?.catastrophe ?? false;
  return '<div class="form-grid two">' +
    '<label class="field">Título<input name="title" required maxlength="120" value="' + esc(scene?.title) + '"></label>' +
    '<label class="field">Tipo<select name="kind">' + options([{ id: 'rescue', name: 'Resgate' }, { id: 'catastrophe', name: 'Catástrofe' }],
      catastrophe ? 'catastrophe' : 'rescue') + '</select></label>' +
    '<label class="field">Segmentos do Relógio<select name="size">' + clockSizes.map((size) =>
      '<option' + (size === (scene?.size ?? 4) ? ' selected' : '') + '>' + size + '</option>').join('') + '</select></label>' +
    numeric(scene ? 'Integridade atual' : 'Integridade inicial', 'integrity', scene?.integrity ?? 10, 1, 10) +
    (scene ? numeric('Segmentos marcados', 'clock', scene.clock, 0, 8) +
      '<label class="field">Situação<select name="result">' + options([
        { id: '', name: 'Em andamento' }, { id: 'contida', name: 'Objetivo cumprido' }, { id: 'consequencia', name: 'Relógio completo' },
      ], scene.result) + '</select></label>' : '') + '</div>' +
    '<label class="field">Consequência do Relógio completo<input name="consequence" maxlength="450" value="' + esc(scene?.consequence) + '"></label>' +
    '<div class="form-grid three" data-catastrophe-fields' + (catastrophe ? '' : ' hidden') + '>' +
    numeric('Número-Alvo', 'target', scene?.target ?? 15, 1, 500) + numeric('Valor de Desastre', 'disaster', scene?.disaster ?? 8, scene ? 0 : 1, 100) +
    numeric('Impacto', 'impact', catastrophe ? scene.impact : 1, 0, 9) + '</div>' +
    '<label data-rescue-collateral class="checkbox"' + (catastrophe ? ' hidden' : '') +
    '><input type="checkbox" name="collateral"' + (scene?.collateral ? ' checked' : '') +
    '> Aplicar perda de Integridade se o Relógio completar</label>';
}

export function editorView(scenes, undo = false) {
  return '<section id="mesa-do-editor" class="panel manual-chapter"><h2>Mesa do Editor</h2>' +
    '<p>Registre o resultado final de cada Teste de Resgate, depois de resolver Quase! e ajustes de mesa.</p>' +
    (undo ? '<div class="button-row">' +
      button('Desfazer alteração de Cena', 'undo', 'history', 'btn', 'data-scope="editorScenes"') + '</div>' : '') +
    '<div class="manual-reference-grid">' + scenes.map(sceneView).join('') + '</div>' +
    '<details data-disclosure="editor-new"' + (scenes.length ? '' : ' open') + '><summary>Preparar Resgate ou Catástrofe</summary>' +
    '<form id="editor-scene-form">' + editorSceneFields() +
    '<div class="button-row"><button type="submit" class="btn primary">Criar Cena</button>' +
    '<button type="reset" class="btn">Limpar formulário</button></div></form></details></section>';
}
