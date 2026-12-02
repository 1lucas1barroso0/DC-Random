import { archetypeById, archetypes, limitationTypes, originById, powerById, powers, tiers } from './entropy-data.mjs';
import { dcById, dcEntries } from './dc-data.mjs';
import { blockedByOrigin, inOriginKit, newSheet, originBenefits, uid } from './entropy.mjs';
import { weightedChoice } from './randomness.mjs';

export const stages = [
  { id: 'origin', name: 'Origem', icon: 'orbit', hint: 'De onde vêm as capacidades do personagem?' },
  { id: 'archetype', name: 'Arquétipo', icon: 'shield', hint: 'Que postura o herói adota diante do perigo?' },
  { id: 'power', name: 'Poder central', icon: 'zap', hint: 'Que capacidade define sua maneira de agir?' },
  { id: 'place', name: 'Base de atuação', icon: 'pin', hint: 'Onde essa história ganha raízes?' },
  { id: 'team', name: 'Vínculo', icon: 'users', hint: 'Quem pode contar com o personagem?' },
  { id: 'drive', name: 'Motivação', icon: 'target', hint: 'O que mantém o herói em campo?' },
  { id: 'limit', name: 'Limitação', icon: 'flag', hint: 'Em que situação seu poder ou seus princípios são postos à prova?' },
];
const stageIds = stages.map((item) => item.id);
const index = (arr) => Object.fromEntries(arr.map((x) => [x[0], { id: x[0], name: x[1], detail: x[2] }]));
const teams = index([
  ['liga', 'Liga da Justiça Sem Limites', 'A Torre de Vigilância é o ponto de contato para missões que envolvem a Liga.'],
  ['comunidade', 'Rede comunitária', 'Uma rede local acompanha os efeitos das missões sobre quem mora no bairro.'],
  ['independente', 'Atuação independente', 'O herói negocia ajuda caso a caso, inclusive com a Liga.'],
  ['titans', 'Titãs', 'O vínculo passa por mentoria ou missões conjuntas com os Titãs.'],
  ['cientifica', 'Rede científica', 'Pesquisadores e técnicos ajudam a entender crises que escapam à rotina de campo.'],
  ['diplomatica', 'Comitiva diplomática', 'A missão é evitar que acordos se desfaçam quando a política entre em jogo.'],
  ['arcana', 'Círculo de ocultistas', 'Um círculo pequeno cuida de acordos e passagens sobrenaturais.'],
  ['resgate', 'Brigada de resgate', 'O primeiro chamado vem de equipes que já cuidam de emergências no lugar.'],
  ['oa', 'Contato com a Tropa dos Lanternas Verdes', 'O vínculo começa por cooperação de campo, sem conceder um anel.'],
  ['rapina', 'Contato com as Aves de Rapina', 'Conta com contatos para missões discretas e investigações de campo.'],
  ['sociedade', 'Contato com a Sociedade da Justiça', 'Pode pedir orientação a heróis de outra geração.'],
  ['desafiadores', 'Contato com os Desafiadores', 'Troca informações com exploradores que investigam fenômenos incomuns.'],
  ['aurora', 'Contato com a Aurora Dourada', 'A equipe local pode se cruzar com o herói no começo da campanha.'],
]);
const drives = index([
  ['dignidade', 'Defender quem ficou sem voz', 'Quer que as pessoas afetadas por crises tenham poder para decidir como se reerguer.'],
  ['reparar', 'Reparar um erro antigo', 'Aceita voltar a um lugar ou assunto do qual já tentou fugir.'],
  ['ponte', 'Manter uma ponte aberta', 'Protege um acordo frágil que permite a convivência de grupos desconfiados.'],
  ['legado', 'Dar um novo sentido ao legado', 'Recebeu um nome, um compromisso ou um exemplo que precisa reinterpretar.'],
  ['casa', 'Proteger o lugar que o acolheu', 'Reage porque conhece as pessoas que estão em risco e tem uma vida entre elas.'],
  ['verdade', 'Impedir que a verdade desapareça', 'Tem um compromisso com provas, testemunhas e memórias que alguém quer apagar.'],
  ['vida', 'Tirar as pessoas da linha de fogo', 'Mede uma missão por quem chegou em segurança ao outro lado.'],
  ['livre', 'Conquistar a própria autonomia', 'Faz escolhas que desafiam a função que outros planejaram para ele.'],
]);
const limits = index([
  ['foco', 'Exige concentração', 'Anulação. Interrupções intensas quebram o efeito em curso.'],
  ['alcance', 'Só funciona por contato', 'Impossibilidade. Defina a capacidade que só funciona ao tocar um alvo.'],
  ['juramento', 'Juramento em conflito', 'Fraqueza. Romper o compromisso que sustenta o manto deixa o herói abalado.'],
  ['mediacao', 'Pacto de não agressão', 'Fraqueza. Ferir quem aceitou sua trégua abala o herói e desestabiliza a negociação.'],
  ['recurso', 'Recurso insubstituível em campo', 'Anulação. Perder o componente que alimenta a capacidade principal interrompe seu uso.'],
  ['excesso', 'Sobrecarga', 'Debilitação. Usar o poder de novo sob pressão cobra um preço físico observável.'],
  ['teste', 'Receio de repetir o acidente', 'Fraqueza. O cenário de seu acidente volta a ameaçar seu foco.'],
  ['krypt', 'Kryptonita verde e sol vermelho', 'Limitação da Origem Kryptoniano. Consulte a regra completa na p. 56.'],
  ['frio', 'Frio extremo', 'Limitação da Origem Velocista. Dano de frio pode deixá-lo Vulnerável.'],
  ['fogo', 'Pirofobia', 'Limitação da Origem Marciano. O fogo pode assustar e tornar o herói Vulnerável.'],
  ['radion', 'Rádion', 'Limitação da Origem Novo Deus. O material é especialmente prejudicial ao herói.'],
  ['sombra', 'Privação de ultravioleta', 'Limitação da Origem Tamaraneano. A privação prolongada afeta Voo e Disparo Energético.'],
  ['estimulo', 'Saturação sensorial', 'Limitação da Origem Meta-Animal. Estímulos súbitos e intensos podem afetar o herói.'],
  ['ritual', 'Símbolo de ruptura', 'Vulnerabilidade. Um símbolo de sua tradição interrompe a proteção pactuada com a Fonte de Poder.'],
]);
const placeAliases = {
  torre: 'torre-de-vigilancia', gotham: 'gotham-city', metro: 'metropolis', central: 'central-city',
  keystone: 'keystone-city', harbor: 'amnesty-bay', atl: 'atlantida', them: 'themyscira',
  ivy: 'ivy-town', fawcett: 'fawcett-city', vanguard: 'vanguard-bay', coast: 'coast-city',
  blue: 'blue-valley', star: 'star-city', blud: 'bludhaven', gorila: 'gorila-city', oa: 'oa',
  gene: 'nova-genese', opal: 'opal-city',
};
const place = (key) => dcById['places:' + (placeAliases[key] ?? key)];
const scenePlaces = dcEntries.filter((item) => item.category === 'places' && item.current);
const presentOption = (options, id) => Object.hasOwn(options, id) ? options[id] : undefined;
const stageOptions = {
  origin: (id) => presentOption(originById, id),
  archetype: (id) => presentOption(archetypeById, id),
  power: (id) => presentOption(powerById, id),
  place: (id) => place(id),
  team: (id) => presentOption(teams, id),
  drive: (id) => presentOption(drives, id),
  limit: (id) => presentOption(limits, id),
};

const coreLimits = {
  kryptoniano: 'krypt', velocista: 'frio', marciano: 'fogo', 'novo-deus': 'radion',
  tamaraneano: 'sombra', 'meta-animal': 'estimulo',
};
const intrinsicLimits = Object.values(coreLimits);
const places = [...new Set([...Object.keys(placeAliases), ...scenePlaces.map((entry) => {
  const key = entry.id.slice(7);
  return Object.keys(placeAliases).find((alias) => placeAliases[alias] === key) ?? key;
})])].filter(place);
const teamTheme = { liga: 'cosmic', comunidade: 'city', titans: 'city', cientifica: 'science',
  diplomatica: 'cosmic', arcana: 'magic', resgate: 'city', oa: 'cosmic', rapina: 'street',
  sociedade: 'city', desafiadores: 'science', aurora: 'sea' };
const powerTheme = {
  aquamancia: 'sea', hidrocinese: 'sea', 'tridente-de-poseidon': 'sea',
  'forca-de-aceleracao': 'speed', 'ataque-supersonico': 'speed', 'manipulacao-cronal': 'speed',
  'empatia-animal': 'wild', 'mimetismo-animal': 'wild', 'o-verde': 'wild', 'presas-garras': 'wild',
  'anel-do-lanterna-verde': 'cosmic', 'anel-da-lanterna-violeta': 'cosmic', 'consciencia-cosmica': 'cosmic',
};
const originTheme = {
  atlante: 'sea', amazona: 'magic', 'homo-magi': 'magic', mitico: 'magic', humano: 'street',
  construto: 'science', clone: 'science', 'meta-animal': 'wild', velocista: 'speed',
  kryptoniano: 'cosmic', marciano: 'cosmic', 'novo-deus': 'cosmic', tamaraneano: 'cosmic', thanagariano: 'cosmic',
};
const archetypeTheme = {
  'anti-heroi': 'street', 'cavaleiro-das-trevas': 'street', detetive: 'street', genio: 'science',
  'avatar-escolhido': 'magic', 'emissario-da-paz': 'cosmic', viajante: 'cosmic', experimento: 'science',
  'campeao-do-amanha': 'city', novato: 'city', revolucionario: 'city',
};
const driveTheme = { dignidade: 'city', reparar: 'street', ponte: 'cosmic', legado: 'magic',
  casa: 'city', verdade: 'science', vida: 'sea', livre: 'wild' };

for (const entry of dcEntries.filter((item) => item.category === 'teams')) {
  if (Object.values(teams).some((team) => team.name.includes(entry.name) || entry.name.includes(team.name))) continue;
  teams[entry.id] = { id: entry.id, name: 'Contato com ' + entry.name,
    detail: 'Defina quem da equipe conhece o herói e por quê.' };
  teamTheme[entry.id] = entry.theme;
}

Object.assign(limits, index([
  ['vulnerabilidade', 'Vulnerabilidade', 'Vulnerabilidade. Escolha o elemento, material ou fenômeno que afeta o herói.'],
  ['fraqueza', 'Fraqueza', 'Fraqueza. Defina o que deixa o herói debilitado e quando isso acontece.'],
  ['anulacao', 'Anulação', 'Anulação. Descreva o que impede o personagem de usar um poder.'],
  ['debilitacao', 'Debilitação', 'Debilitação. Escolha uma situação em que a capacidade fica enfraquecida.'],
  ['impossibilidade', 'Impossibilidade', 'Impossibilidade. Anote o que a capacidade é incapaz de fazer.'],
]));

export function normalizeDraft(raw = {}) {
  return {
    tier: Object.hasOwn(tiers, raw.tier) ? raw.tier : 'D',
    expansion: raw.expansion === true,
    active: stageIds.includes(raw.active) ? raw.active : 'origin',
    picks: Object.fromEntries(stageIds.filter((id) => stageOptions[id](raw.picks?.[id])).map((id) => [id, raw.picks[id]])),
    locks: stageIds.filter((id) => Array.isArray(raw.locks) && raw.locks.includes(id) && stageOptions[id](raw.picks?.[id])),
    ref: Object.hasOwn(dcById, raw.ref) ? raw.ref : '',
  };
}

const stageKeys = {
  origin: Object.keys(originById), archetype: archetypes.map(({ id }) => id), power: powers.map(({ id }) => id),
  place: places, team: Object.keys(teams), drive: Object.keys(drives), limit: Object.keys(limits),
};
const originSheets = Object.fromEntries(Object.keys(originById).map((origin) => [origin, newSheet({ origin })]));

function legal(draft, picks) {
  const { origin, archetype, power, place: base, team, limit } = picks;
  if (!draft.expansion && (archetypeById[archetype]?.source === 'Vanguard Bay' || base === 'vanguard' || team === 'aurora')) return false;
  const spec = powerById[power];
  if (origin && spec && blockedByOrigin(originSheets[origin], spec)) return false;
  if (!origin && power && limit) return Object.keys(originById).some((id) => legal(draft, { ...picks, origin: id }));
  if (origin && limit) {
    if (coreLimits[origin]) return limit === coreLimits[origin];
    if (intrinsicLimits.includes(limit)) return false;
    if (origin === 'mitico') return limits[limit].detail.startsWith('Vulnerabilidade.');
    if (limit === 'recurso' && spec && spec.group === 'Superpoder') return false;
    if (limit === 'alcance' && ['voo', 'autossustento', 'regeneracao', 'invulnerabilidade', 'resistencia-aprimorada',
      'forma-gigante', 'forma-minuscula', 'velocidade-sobre-humana', 'supersalto'].includes(power)) return false;
  }
  return true;
}

function fixedPicks(draft, stage, preserve = true) {
  const earlier = preserve && stage ? stageIds.slice(0, stageIds.indexOf(stage)) : [];
  return Object.fromEntries([...new Set([...draft.locks, ...earlier])]
    .filter((id) => id !== stage && draft.picks[id]).map((id) => [id, draft.picks[id]]));
}

function optionTheme(stage, key) {
  const power = powerById[key];
  switch (stage) {
    case 'origin': return originTheme[key];
    case 'archetype': return archetypeTheme[key];
    case 'power': return powerTheme[key] ?? ({ Magia: 'magic', Tecnologia: 'science', 'Treinamento Marcial': 'street' })[power?.group];
    case 'place': return place(key)?.theme;
    case 'team': return teamTheme[key];
    case 'drive': return driveTheme[key];
    default: return undefined;
  }
}

function chanceWeight(draft, stage, value, fixed) {
  const theme = optionTheme(stage, value);
  const ref = dcById[draft.ref];
  const matches = theme ? Object.entries(fixed).filter(([id, key]) => optionTheme(id, key) === theme).length : 0;
  let weight = 1 + matches * 2 + (theme && theme === ref?.theme ? 2 : 0);
  if (stage === 'place' && place(value)?.id === ref?.id) weight += 4;
  if (stage === 'power' && fixed.origin) {
    if (inOriginKit(originSheets[fixed.origin], powerById[value])) weight += 4;
    if (originBenefits(originSheets[fixed.origin]).powers[value]) weight += 2;
  }
  if (stage === 'limit' && fixed.power) {
    const group = powerById[fixed.power]?.group;
    if ((group === 'Tecnologia' || group === 'Artefato') && ['recurso', 'anulacao'].includes(value)) weight += 4;
    if (group === 'Magia' && ['ritual', 'foco', 'vulnerabilidade'].includes(value)) weight += 4;
    if (group === 'Treinamento Marcial' && ['alcance', 'juramento', 'mediacao'].includes(value)) weight += 4;
    if (group === 'Superpoder' && ['foco', 'excesso', 'debilitacao'].includes(value)) weight += 4;
  }
  return weight;
}

export function available(draft, id, preserve = true) {
  const fixed = fixedPicks(draft, id, preserve);
  const keys = draft.locks.includes(id) && draft.picks[id] ? [draft.picks[id]] : stageKeys[id];
  return keys.filter((value) => legal(draft, { ...fixed, [id]: value }))
    .map((value) => {
      const option = stageOptions[id](value);
      const detail = id === 'power' && fixed.origin ?
        (inOriginKit(originSheets[fixed.origin], option) ? 'Do kit da Origem' : 'Fora do kit da Origem') : '';
      return { ...option, key: value, detail: detail || option.detail, weight: chanceWeight(draft, id, value, fixed) };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function draftOption(stage, id) {
  return stageOptions[stage]?.(id);
}

export function compatibleDraft(draft) {
  return legal(draft, draft.picks);
}

export function settle(draft, active, chosen, preserveExisting = Boolean(active)) {
  if (active && draft.locks.includes(active) && chosen !== draft.picks[active]) return null;
  const picks = fixedPicks(draft, active, preserveExisting);
  const working = { ...draft, picks };
  if (active) {
    const options = available(working, active, preserveExisting);
    const selected = chosen ? options.find((item) => item.key === chosen) : options.length && weightedChoice(options);
    if (!selected) return null;
    picks[active] = selected.key;
  }
  if (!legal(draft, picks)) return null;
  for (const id of stageIds) {
    if (picks[id]) continue;
    if (preserveExisting) {
      const old = draft.picks[id];
      if (old && legal(draft, { ...picks, [id]: old })) picks[id] = old;
    } else {
      const options = available(working, id);
      if (!options.length) return null;
      picks[id] = weightedChoice(options).key;
    }
  }
  return working;
}

export function currentConcept(draft) {
  if (!stageIds.every((id) => draft.picks[id]) || !compatibleDraft(draft)) return null;
  const power = powerById[draft.picks.power];
  const city = place(draft.picks.place);
  const team = teams[draft.picks.team];
  const drive = drives[draft.picks.drive];
  const drawback = limits[draft.picks.limit];
  const origin = originById[draft.picks.origin];
  const archetype = archetypeById[draft.picks.archetype];
  return { power, city, team, drive, drawback, origin, archetype };
}

export function conceptToSheet(draft) {
  const idea = currentConcept(draft);
  if (!idea) return null;
  const seed = {
    place: idea.city.name, team: idea.team.name,
    mission: idea.drive.name, tier: draft.tier,
    origin: idea.origin.id, archetype: idea.archetype.id, expansion: draft.expansion,
    limitName: idea.origin.limit ? '' : idea.drawback.name,
    limitType: idea.origin.limit ? '' : limitationTypes.find((type) => idea.drawback.detail.startsWith(type + '.')) ?? '',
    powers: [{ id: uid(), key: idea.power.id, grade: 1 }],
    inspiration: [...new Set([draft.ref, idea.city.id].filter(Boolean))],
  };
  if (seed.origin === 'clone') {
    if (idea.power.group === 'Superpoder') seed.cloneExtra = idea.power.id;
    else seed.cloneKit = [seed.powers[0].key];
  }
  if (idea.power.group === 'Artefato' && !inOriginKit(newSheet(seed), idea.power) && idea.power.id !== 'equipamento-unico') {
    seed.traits = [{ id: uid(), key: 'portador' }];
  }
  const sheet = newSheet(seed);
  const free = idea.power;
  if (inOriginKit(sheet, free) && !originBenefits(sheet).powers[free.id] && !['equipamento-unico', 'treinamento-adicional'].includes(free.id)) sheet.freePower = free.id;
  return sheet;
}
