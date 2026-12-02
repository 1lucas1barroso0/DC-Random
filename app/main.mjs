import { categoryById, dcById } from './dc-data.mjs';
import { available, compatibleDraft, conceptToSheet, currentConcept, normalizeDraft, settle } from './concept.mjs';
import { conditions, powerById, slug } from './entropy-data.mjs';
import { archetypeSlots, calculate, inOriginKit, integer, newSheet, normalizeSheet, quotePower, sign, uid } from './entropy.mjs';
import { pick } from './randomness.mjs';
import { archiveView, collections, libraryRows, printableSheet, sheetView, tabs } from './sheet-view.mjs';
import { createBackup, loadWorkspace, parseBackup, saveWorkspace } from './storage.mjs';
import { button, esc, icon } from './ui.mjs';
import { footer, header, homeView, randomPool, randomView, roletasView, sourcesView } from './views.mjs';
import { drawWheel, rotationFor } from './wheel.mjs';

const main = document.querySelector('#conteudo');
const topbar = document.querySelector('#topbar');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#toast');
const printArea = document.querySelector('#print-area');
const routes = new Set(['/', '/random', '/roletas', '/fichas', '/fontes']);
const titles = {
  '/': 'Torre de Vigilância · Justice League Unlimited RPG',
  '/random': 'DC Random · Torre de Vigilância',
  '/roletas': 'DC Roletas · Torre de Vigilância',
  '/fichas': 'Fichas de Herói · Torre de Vigilância',
  '/fontes': 'Fontes e créditos · Torre de Vigilância',
};
const workspace = loadWorkspace();
workspace.history = workspace.history.filter((id) => typeof id === 'string' && Object.hasOwn(dcById, id));
workspace.bookmarks = workspace.bookmarks.filter((id) => Object.hasOwn(dcById, id));
workspace.draft = normalizeDraft(workspace.draft);
const random = { category: 'all', result: '', archive: 'recent' };
const state = { tab: 'identity', busy: false, animation: null, modal: null, saved: true, dialogFocus: null };

function route() {
  const path = location.pathname.replace(/\/$/, '') || '/';
  return routes.has(path) ? path : '/';
}

function currentSheet() {
  const id = new URLSearchParams(location.search).get('heroi');
  return workspace.characters.find((sheet) => sheet.id === id);
}

function render() {
  const path = route();
  document.title = titles[path];
  if (topbar.dataset.path !== path) {
    topbar.innerHTML = header(path);
    topbar.dataset.path = path;
  }
  document.querySelector('#footer').innerHTML = footer();
  if (path === '/random') main.innerHTML = randomView(workspace, random);
  else if (path === '/roletas') {
    main.innerHTML = roletasView(workspace.draft);
    redrawWheel();
  } else if (path === '/fichas') {
    const sheet = currentSheet();
    main.innerHTML = sheet ? sheetView(sheet, state.tab) : archiveView(workspace);
    if (sheet && !state.saved) saveLabel();
  } else if (path === '/fontes') main.innerHTML = sourcesView();
  else main.innerHTML = homeView(workspace);
}

function redrawWheel() {
  const canvas = document.querySelector('#wheel');
  if (!canvas) return;
  const draft = workspace.draft;
  const choices = available(draft, draft.active);
  const index = choices.findIndex((item) => item.key === draft.picks[draft.active]);
  drawWheel(canvas, choices);
  canvas.style.transform = 'rotate(' + rotationFor(choices, index) + 'deg)';
}

function saveLabel() {
  const label = document.querySelector('#save-label');
  if (!label) return;
  label.innerHTML = state.saved ? icon('check') + ' Salva neste navegador' : icon('alert') + ' Alterações ainda não salvas';
  label.classList.toggle('unsaved', !state.saved);
}

function persist() {
  state.saved = saveWorkspace(workspace);
  saveLabel();
  return state.saved;
}

let toastTimer;
function toast(text) {
  window.clearTimeout(toastTimer);
  notice.textContent = text;
  notice.hidden = false;
  toastTimer = window.setTimeout(() => { notice.hidden = true; }, 4200);
}

function cancelSpin() {
  window.clearTimeout(state.animation);
  state.animation = null;
  state.busy = false;
}

function navigate(href, replace = false) {
  cancelSpin();
  if (dialog.open) dialog.close();
  const execute = replace ? 'replaceState' : 'pushState';
  history[execute]({}, '', href);
  if (route() === '/fichas' && new URLSearchParams(location.search).has('novo')) {
    addSheet(newSheet(), true);
    return;
  }
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function addSheet(sheet, replace = false) {
  workspace.characters.unshift(sheet);
  workspace.activeId = sheet.id;
  state.tab = 'identity';
  const saved = persist();
  navigate('/fichas?heroi=' + encodeURIComponent(sheet.id), replace);
  if (!saved) toast('O navegador não conseguiu salvar. Exporte o JSON para conservar a ficha.');
}

function openSheet(id) {
  if (!workspace.characters.some((sheet) => sheet.id === id)) return;
  workspace.activeId = id;
  state.tab = 'identity';
  persist();
  navigate('/fichas?heroi=' + encodeURIComponent(id));
}

function updateSheet(mutator, fullRender = true) {
  const sheet = currentSheet();
  if (!sheet) return;
  const next = structuredClone(sheet);
  mutator(next);
  next.updatedAt = new Date().toISOString();
  workspace.characters[workspace.characters.indexOf(sheet)] = normalizeSheet(next);
  persist();
  if (fullRender) render();
  else updateInline(currentSheet());
}

function updateInline(sheet) {
  const stats = calculate(sheet);
  const title = document.querySelector('#sheet-title');
  if (title) title.textContent = sheet.name || 'Novo herói';
  const number = (value) => Number.isInteger(value) ? String(value) : value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  for (const cell of main.querySelectorAll('[data-stat]')) {
    const value = stats[cell.dataset.stat];
    cell.textContent = cell.dataset.stat === 'attack' && value >= 0 ? '+' + value :
      typeof value === 'number' ? number(value) : value;
  }
  for (const cell of main.querySelectorAll('[data-cost]')) cell.textContent = number(stats.costs[cell.dataset.cost]) + ' PAX';
  for (const cell of main.querySelectorAll('[data-attr]')) {
    const value = stats.attrs[cell.dataset.attr];
    cell.textContent = value >= 0 ? '+' + value : String(value);
  }
  document.querySelector('#pax-balance')?.classList.toggle('over', stats.left < 0);
  for (const label of main.querySelectorAll('[data-row-value]')) {
    const [type, id] = label.dataset.rowValue.split(':');
    const row = (type === 'powers' ? stats.powerRows : sheet[type]).find((item) => item.id === id);
    if (!row) continue;
    const option = collections[type].index[row.key];
    if (type === 'powers') {
      const price = quotePower(sheet, row, stats.gifts.powers);
      label.textContent = (price == null ? 'Definir custo' : price + ' PAX') + ' · Grau ' + row.grade;
    } else if (type === 'attacks') {
      label.textContent = [sign(stats.attack + row.attack), row.damage].filter(Boolean).join(' · ');
    } else {
      const gifts = stats.gifts[type];
      label.textContent = (gifts?.has(row.key) ? 0 : row.pax ?? option?.pax ?? (type === 'equipment' ? 0 : 4)) + ' PAX';
    }
  }
}

function makeDraw() {
  const pool = randomPool(random.category, workspace.randomScope);
  if (!pool.length) return;
  const item = pick(pool);
  random.result = item.id;
  workspace.history = [item.id, ...workspace.history.filter((id) => id !== item.id)].slice(0, 30);
  persist();
  render();
}

function openDialog(title, content, type = null) {
  state.modal = type;
  state.dialogFocus = document.activeElement;
  dialog.innerHTML = '<div class="dialog-head"><h2 id="dialog-title">' + esc(title) + '</h2>' +
    '<button class="icon-btn" type="button" data-action="close-dialog" aria-label="Fechar">' + icon('x') +
    '</button></div><div class="dialog-body">' + content + '</div>';
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[autofocus]')?.focus();
}

dialog.addEventListener('close', () => {
  state.modal = null;
  if (state.dialogFocus?.isConnected) state.dialogFocus.focus();
  state.dialogFocus = null;
});

function setDraft(next) {
  workspace.draft = normalizeDraft(next);
  persist();
  render();
}

function changeDraft(field, value) {
  const next = normalizeDraft({ ...workspace.draft, [field]: value });
  if (!compatibleDraft(next) && Object.keys(next.picks).length) {
    if (field === 'expansion' || field === 'tier') {
      const complete = Boolean(currentConcept(workspace.draft));
      const compatible = settle(next, undefined, undefined, !complete);
      if (compatible) {
        setDraft(compatible);
        return;
      }
      render();
      toast('Desafixe as opções incompatíveis antes de mudar a configuração.');
      return;
    }
  }
  setDraft(next);
}

function spin(all) {
  if (state.busy) return;
  const draft = workspace.draft;
  const stage = draft.active;
  const choices = available(draft, stage);
  if (!all && (draft.locks.includes(stage) || !choices.length)) return;
  const chosen = !all ? pick(choices).key : undefined;
  const next = settle(draft, all ? undefined : stage, chosen);
  if (!next) {
    toast('Essas escolhas fixadas não têm uma combinação disponível.');
    return;
  }
  const canvas = document.querySelector('#wheel');
  const index = choices.findIndex((item) => item.key === next.picks[stage]);
  if (!canvas || index < 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setDraft(next);
    return;
  }
  state.busy = true;
  main.querySelectorAll('button, input, select').forEach((control) => { control.disabled = true; });
  canvas.style.transition = 'transform 1.05s cubic-bezier(.1,.67,.11,1)';
  canvas.style.transform = 'rotate(' + (360 * 5 + rotationFor(choices, index)) + 'deg)';
  state.animation = window.setTimeout(() => {
    state.busy = false;
    state.animation = null;
    setDraft(next);
    main.querySelector('[data-action="' + (all ? 'spin-all' : 'spin-one') + '"]')?.focus({ preventScroll: true });
  }, 1080);
}

function wheelOptions() {
  const draft = workspace.draft;
  const choices = available(draft, draft.active);
  const fixed = draft.locks.includes(draft.active);
  const chance = choices.length ? (100 / choices.length).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%' : '';
  openDialog('Opções da roleta', choices.length ? '<p class="fine muted">' +
    (fixed ? 'Desafixe esta roleta para mudar a escolha.' : 'Cada opção abaixo tem a mesma chance neste giro. Você também pode escolher pelo nome.') +
    '</p><div class="catalog-list">' +
    choices.map((option) => '<button class="catalog-row" type="button" data-action="pick-option" data-id="' + esc(option.key) + '"' +
      (fixed ? ' disabled' : '') + '><span><strong>' + esc(option.name) + '</strong></span><span>' + chance + '</span></button>').join('') +
    '</div>' : '<p>As escolhas fixadas esgotaram as combinações desta roleta.</p>');
}

function openCatalog(type) {
  const sheet = currentSheet();
  const group = collections[type];
  if (!sheet || !group) return;
  openDialog('Adicionar ' + group.singular, (group.options.length ?
    '<label class="catalog-search field">Buscar no catálogo<input id="catalog-query" type="search" autofocus placeholder="Digite um nome ou categoria"></label>' +
    '<div id="catalog-results" class="catalog-list">' + libraryRows(type, '', sheet) + '</div>' : '') +
    '<div class="button-row catalog-footer">' + button('Adicionar personalizado', 'add-row', 'plus', 'btn primary', 'data-list="' + type + '"') + '</div>',
  { type: 'catalog', list: type });
}

function addRow(type, key) {
  const group = collections[type];
  if (!group || (key && !Object.hasOwn(group.index, key))) return;
  dialog.close();
  updateSheet((sheet) => {
    const entry = { id: uid(), key, grade: 1 };
    if (type === 'equipment' && group.index[key]?.group === 'Armadura') entry.equipped = true;
    sheet[type].push(entry);
  });
  main.querySelectorAll('.resource-row').item(main.querySelectorAll('.resource-row').length - 1)?.querySelector('input')?.focus({ preventScroll: true });
}

function downloadJson(sheets, name) {
  const blob = new Blob([createBackup(sheets)], { type: 'application/json' });
  const href = URL.createObjectURL(blob);
  const node = document.createElement('a');
  node.href = href;
  node.download = name + '.json';
  node.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function chooseFile(accept, onFile) {
  const node = document.createElement('input');
  node.type = 'file';
  node.accept = accept;
  node.addEventListener('change', () => {
    if (node.files?.[0]) onFile(node.files[0]);
  }, { once: true });
  node.click();
}

async function importFile(file) {
  try {
    if (file.size > 9_000_000) throw new Error('O arquivo ultrapassa o limite de 9 MB.');
    const imported = parseBackup(await file.text());
    workspace.characters.unshift(...imported);
    const saved = persist();
    render();
    toast(saved ? imported.length + (imported.length === 1 ? ' ficha importada.' : ' fichas importadas.') : 'As fichas foram abertas, mas o armazenamento está cheio. Exporte o arquivo.');
  } catch (error) { toast(error.message); }
}

async function importPortrait(file) {
  const activeId = currentSheet()?.id;
  try {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) throw new Error('Use JPG, PNG, WEBP ou GIF.');
    if (file.size > 12_000_000) throw new Error('Escolha uma imagem de até 12 MB.');
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 680 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/webp', .82);
    bitmap.close();
    if (activeId !== currentSheet()?.id) return;
    updateSheet((sheet) => { sheet.portrait = data; });
    if (!state.saved) toast('O retrato foi carregado, mas o armazenamento está cheio. Exporte a ficha.');
  } catch (error) { toast(error.message || 'Não foi possível abrir o retrato.'); }
}

function stepTracker(data) {
  const key = data.key;
  const delta = Number(data.delta);
  updateSheet((sheet) => {
    if (key.startsWith('use:')) {
      const id = key.slice(4);
      sheet.scene.uses[id] = integer((sheet.scene.uses[id] ?? 3) + delta, 0, 3);
    } else if (key === 'current') {
      const stats = calculate(sheet);
      sheet.scene.current = Math.max(0, stats.currentDeterm + delta);
    } else if (key === 'reputation') sheet.scene.reputation = integer(sheet.scene.reputation + delta, -3, 3);
    else if (key === 'actions' || key === 'points') sheet.scene[key] = integer(sheet.scene[key] + delta, 0, key === 'actions' ? 3 : 999);
  });
  main.querySelector('[data-key="' + CSS.escape(key) + '"][data-delta="' + delta + '"]')?.focus({ preventScroll: true });
}

const actions = {
  draw: makeDraw,
  category: ({ id }) => {
    if (id !== 'all' && !Object.hasOwn(categoryById, id)) return;
    random.category = id;
    render();
  },
  'random-scope': ({ scope }) => {
    workspace.randomScope = scope;
    random.result = '';
    persist();
    render();
  },
  'random-archive': ({ id }) => { random.archive = id; render(); },
  'random-show': ({ id }) => { if (dcById[id]) { random.result = id; render(); } },
  'use-reference': ({ id }) => {
    workspace.draft.ref = id;
    persist();
    navigate('/roletas');
  },
  bookmark: ({ id }) => {
    const saved = workspace.bookmarks.includes(id);
    workspace.bookmarks = saved ? workspace.bookmarks.filter((key) => key !== id) : [id, ...workspace.bookmarks];
    persist();
    render();
    toast(saved ? 'Referência removida dos salvos.' : 'Referência salva.');
  },
  stage: ({ id }) => setDraft({ ...workspace.draft, active: id }),
  lock: ({ id }) => {
    const draft = workspace.draft;
    if (!draft.picks[id]) return;
    const locks = draft.locks.includes(id) ? draft.locks.filter((key) => key !== id) : [...draft.locks, id];
    setDraft({ ...draft, locks });
  },
  'clear-reference': () => setDraft({ ...workspace.draft, ref: '' }),
  'reset-concept': () => setDraft({ ...workspace.draft, picks: {}, locks: [] }),
  'spin-all': () => spin(true),
  'spin-one': () => spin(false),
  'wheel-options': wheelOptions,
  'pick-option': ({ id }) => {
    const draft = workspace.draft;
    const next = settle(draft, draft.active, id);
    if (!next) return;
    dialog.close();
    setDraft(next);
  },
  'concept-sheet': () => {
    const sheet = conceptToSheet(workspace.draft);
    if (sheet) addSheet(sheet);
  },
  'open-sheet': ({ id }) => openSheet(id),
  'new-sheet': () => addSheet(newSheet()),
  'sheet-tab': ({ id }) => {
    if (!tabs.some(([key]) => key === id)) return;
    state.tab = id;
    render();
    main.querySelector('[data-action="sheet-tab"][data-id="' + id + '"]')?.focus({ preventScroll: true });
  },
  'close-dialog': () => dialog.close(),
  'open-catalog': ({ list }) => openCatalog(list),
  'add-row': ({ list, id }) => addRow(list, id ?? ''),
  'remove-row': ({ list, id }) => {
    if (!Object.hasOwn(collections, list)) return;
    updateSheet((sheet) => {
      sheet[list] = sheet[list].filter((row) => row.id !== id);
      if (list === 'powers' && !calculate(sheet).powerRows.some((item) => item.key === sheet.freePower)) sheet.freePower = '';
    });
  },
  portrait: () => chooseFile('image/jpeg,image/png,image/webp,image/gif', importPortrait),
  'remove-portrait': () => updateSheet((sheet) => { sheet.portrait = ''; }),
  'import-sheet': () => chooseFile('.json,application/json', importFile),
  'export-all': () => downloadJson(workspace.characters, 'torre-de-vigilancia-fichas'),
  'export-one': () => {
    const sheet = currentSheet();
    if (sheet) downloadJson([sheet], slug(sheet.name) || 'ficha-de-heroi');
  },
  favorite: () => updateSheet((sheet) => { sheet.favorite = !sheet.favorite; }),
  duplicate: () => {
    const sheet = currentSheet();
    if (!sheet) return;
    const now = new Date().toISOString();
    addSheet(newSheet({ ...sheet, id: uid(), name: (sheet.name || 'Herói') + ' (cópia)', favorite: false, createdAt: now, updatedAt: now }));
  },
  'delete-sheet': () => {
    const sheet = currentSheet();
    if (!sheet) return;
    openDialog('Excluir ficha', '<p>Excluir ' + esc(sheet.name || 'este herói') + ' do arquivo deste navegador?</p><div class="button-row">' +
      button('Cancelar', 'close-dialog', null, 'btn') + button('Excluir ficha', 'confirm-delete', 'trash', 'btn danger-btn') + '</div>');
  },
  'confirm-delete': () => {
    const sheet = currentSheet();
    if (!sheet) return;
    workspace.characters = workspace.characters.filter((item) => item.id !== sheet.id);
    workspace.activeId = '';
    persist();
    navigate('/fichas', true);
  },
  print: () => {
    const sheet = currentSheet();
    if (!sheet) return;
    printArea.innerHTML = printableSheet(sheet);
    window.print();
  },
  track: stepTracker,
  turn: () => updateSheet((sheet) => { sheet.scene.actions = 3; }),
  recover: () => updateSheet((sheet) => { sheet.scene.current = null; }),
  refill: () => updateSheet((sheet) => { sheet.scene.uses = {}; }),
};

document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]');
  if (control && actions[control.dataset.action]) {
    if (!control.disabled && !state.busy) actions[control.dataset.action](control.dataset);
    return;
  }
  const anchor = event.target.closest('a[href]');
  if (!anchor || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const href = anchor.getAttribute('href');
  if (!href.startsWith('/') || href.startsWith('//') || !routes.has(new URL(anchor.href).pathname)) return;
  event.preventDefault();
  navigate(href);
});

function updateField(control, fullRender) {
  const sheet = currentSheet();
  const path = control.dataset.field?.split('.');
  if (!sheet || !path?.length) return;
  const raw = control.type === 'checkbox' ? control.checked : control.multiple ?
    [...control.selectedOptions].map((item) => item.value) : control.value;
  updateSheet((next) => {
    let target = next;
    let field = path[0];
    if (path.length === 2) [target, field] = [next[path[0]], path[1]];
    if (path.length === 3) {
      target = next[path[0]].find((item) => item.id === path[1]);
      field = path[2];
    }
    if (!target || !Object.hasOwn(target, field)) return;
    if (field === 'archetype' && raw !== next.archetype) next.skills = [];
    target[field] = raw;
    if (field === 'origin' && !inOriginKit(next, powerById[next.freePower])) next.freePower = '';
  }, fullRender);
  if (fullRender) main.querySelector('[data-field="' + CSS.escape(control.dataset.field) + '"]')?.focus({ preventScroll: true });
}

document.addEventListener('input', (event) => {
  const control = event.target;
  if (control.id === 'catalog-query' && state.modal?.type === 'catalog') {
    dialog.querySelector('#catalog-results').innerHTML = libraryRows(state.modal.list, control.value, currentSheet());
    return;
  }
  if (control.dataset.field && ['text', 'number', 'textarea'].includes(control.type)) updateField(control, false);
});

document.addEventListener('change', (event) => {
  const control = event.target;
  if (control.dataset.draft) changeDraft(control.dataset.draft, control.type === 'checkbox' ? control.checked : control.value);
  else if (control.dataset.field && ['select-one', 'select-multiple', 'checkbox'].includes(control.type)) updateField(control, true);
  else if (control.dataset.skill) {
    const skill = control.dataset.skill;
    const sheet = currentSheet();
    if (control.checked && sheet.skills.length >= archetypeSlots(sheet)) {
      control.checked = false;
      toast('Você já selecionou todas as Habilidades disponíveis para este Tier.');
      return;
    }
    updateSheet((next) => {
      next.skills = control.checked ? [...next.skills, skill] : next.skills.filter((item) => item !== skill);
    }, false);
  } else if (control.dataset.condition) {
    const condition = control.dataset.condition;
    if (!conditions.includes(condition)) return;
    updateSheet((sheet) => {
      sheet.scene.conditions = control.checked ? [...sheet.scene.conditions, condition] : sheet.scene.conditions.filter((item) => item !== condition);
    }, false);
  }
});

window.addEventListener('popstate', () => { cancelSpin(); render(); });
window.addEventListener('afterprint', () => { printArea.replaceChildren(); });
document.fonts?.ready.then(() => { if (route() === '/roletas' && !state.busy) redrawWheel(); });

if (route() === '/fichas' && new URLSearchParams(location.search).has('novo')) addSheet(newSheet(), true);
else render();
