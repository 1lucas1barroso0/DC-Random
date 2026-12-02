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
  ['alcance', 'Alcance pessoal', 'Impossibilidade. A capacidade central depende de estar perto e enxergar o alvo.'],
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

const recipeRows = [
  ['Linha de Frente', 'humano', 'artes-marciais', 'gotham blud star', 'cavaleiro-das-trevas anti-heroi detetive', 'comunidade independente', 'dignidade reparar casa', 'juramento alcance', 'Mantém uma rede de abrigos e conhece as pessoas que ficam para trás nas evacuações.'],
  ['Vigília', 'humano', 'esferas-tecnologicas', 'gotham metro ivy', 'detetive genio', 'independente cientifica liga', 'verdade reparar', 'recurso juramento', 'Usa sondas discretas para reconstruir o que aconteceu quando testemunhos se contradizem.'],
  ['Ponto de Apoio', 'humano', 'exoesqueleto', 'metro ivy star', 'genio campeao-do-amanha novato', 'resgate cientifica liga', 'vida casa legado', 'recurso teste', 'Testa um traje de resgate criado para trabalhar em áreas que veículos pesados não alcançam.'],
  ['Linha Estelar', 'humano', 'anel-do-lanterna-verde', 'coast oa torre', 'soldado-da-causa avatar-escolhido herdeiro-do-manto', 'oa liga', 'legado vida ponte', 'recurso juramento', 'Recebeu uma missão de auxílio interplanetário e terá de ganhar a confiança da equipe de campo.'],
  ['Retícula', 'humano', 'atirador', 'gotham star blud', 'detetive anti-heroi revolucionario', 'comunidade independente', 'verdade dignidade', 'recurso juramento', 'Usa ferramentas de precisão para abrir rotas de fuga enquanto a equipe retira os civis.'],
  ['Resposta Um', 'humano', 'aliado-robotico', 'metro ivy central', 'genio novato viajante', 'cientifica resgate', 'reparar vida', 'recurso foco', 'Tem um parceiro robótico treinado para mapear lugares inacessíveis. O relacionamento com a máquina ainda está se formando.'],
  ['Sopro de Sal', 'atlante', 'aquamancia', 'atl harbor', 'emissario-da-paz nobre herdeiro-do-manto', 'diplomatica liga', 'ponte casa legado', 'mediacao juramento', 'Ajuda povos da superfície e do fundo do mar a coordenar o socorro entre as duas comunidades.'],
  ['Quebra-Mar', 'atlante', 'armas-brancas', 'atl harbor', 'soldado-da-causa revolucionario viajante', 'diplomatica resgate independente', 'casa dignidade ponte', 'juramento mediacao', 'A técnica atlante que aprendeu serve para conter conflitos antes que cheguem aos portos.'],
  ['Voto de Bronze', 'amazona', 'armas-brancas', 'them metro torre', 'emissario-da-paz nobre herdeiro-do-manto', 'diplomatica liga', 'ponte legado dignidade', 'mediacao juramento', 'É enviada para que os acordos feitos em nome de Themyscira tenham representantes em campo.'],
  ['Coluna', 'amazona', 'superforca', 'them metro blud', 'campeao-do-amanha enfurecido revolucionario', 'liga resgate comunidade', 'vida dignidade casa', 'juramento excesso', 'Treina para intervir onde uma ação mal medida poria em risco quem veio proteger.'],
  ['Limiar', 'homo-magi', 'portais', 'fawcett opal gotham', 'detetive emissario-da-paz viajante', 'arcana independente liga', 'ponte verdade casa', 'foco recurso', 'Guarda passagens que acumulam dívidas antigas entre a cidade e visitantes de outros planos.'],
  ['Risco de Giz', 'homo-magi', 'feiticaria', 'fawcett ivy gotham', 'genio detetive performista', 'arcana cientifica independente', 'verdade reparar casa', 'foco recurso', 'Registra e estuda os incidentes mágicos que as pessoas confundem com coincidências.'],
  ['Dobra de Luz', 'homo-magi', 'ilusionismo', 'gotham fawcett metro', 'performista detetive novato', 'arcana independente comunidade', 'verdade casa vida', 'foco alcance', 'Usa ilusões para esconder quem precisa de tempo para escapar. Sua atividade civil ajuda a explicar por que costuma estar no local.'],
  ['Vereda', 'mitico', 'o-verde', 'opal blue harbor', 'avatar-escolhido emissario-da-paz viajante', 'arcana comunidade', 'ponte dignidade casa', 'ritual', 'Tem um acordo com uma força viva da região. A proteção do lugar mantém esse vínculo ativo.'],
  ['Passagem Noturna', 'mitico', 'manipulacao-de-sombras', 'gotham opal fawcett', 'avatar-escolhido detetive anti-heroi', 'arcana independente', 'livre reparar verdade', 'ritual', 'Traz a lembrança de um mundo quase esquecido em troca do acesso a suas sombras.'],
  ['Farol de Vidro', 'kryptoniano', 'voo', 'metro torre blue', 'campeao-do-amanha viajante herdeiro-do-manto', 'liga resgate', 'legado vida casa', 'krypt', 'Aprendeu a voar em resgates discretos antes de se apresentar à Liga. Procura um lugar próprio na Terra.'],
  ['Contrapeso', 'kryptoniano', 'superforca', 'metro ivy torre', 'campeao-do-amanha enfurecido novato', 'resgate cientifica liga', 'vida reparar dignidade', 'krypt', 'Volta a locais em que seu primeiro impulso ajudou a salvar pessoas, mas deixou um custo para quem mora ali.'],
  ['Memória Clara', 'marciano', 'telepatia', 'metro gotham torre', 'emissario-da-paz detetive viajante', 'liga cientifica independente', 'ponte verdade casa', 'fogo', 'Escuta quem pede ajuda durante crises e procura estabelecer limites claros para o acesso a memórias.'],
  ['Papel de Seda', 'marciano', 'metamorfose-corporal', 'gotham blud star', 'detetive viajante revolucionario', 'independente liga comunidade', 'dignidade verdade livre', 'fogo', 'Atravessa ambientes nos quais uma aparência conhecida chamaria atenção demais. Mantém amizades que conhecem seu rosto real.'],
  ['Oficina Zero', 'construto', 'tecnopatia', 'ivy metro central', 'genio revolucionario viajante', 'cientifica independente comunidade', 'livre verdade vida', 'recurso foco', 'Detecta falhas em serviços essenciais e quer decidir por conta própria qual solicitação investigar primeiro.'],
  ['Guarda-Fio', 'construto', 'exoesqueleto', 'metro ivy blud', 'genio campeao-do-amanha soldado-da-causa', 'resgate cientifica liga', 'livre vida casa', 'recurso teste', 'Projetado para inspeções de risco, passou a coordenar equipes humanas antes de completar sua própria reconstrução.'],
  ['Aro de Chuva', 'construto', 'disparo-energetico', 'ivy star central', 'genio herdeiro-do-manto revolucionario', 'cientifica resgate independente', 'reparar livre vida', 'recurso excesso', 'Seu emissor foi construído para abrir saídas em zonas isoladas. A pessoa que o projetou deixou instruções contraditórias.'],
  ['Trama', 'clone', 'superforca', 'metro ivy torre', 'herdeiro-do-manto revolucionario novato', 'cientifica independente liga', 'livre legado verdade', 'teste juramento', 'Encontrou gente que se lembra de sua matriz de um jeito que não consta nos registros do laboratório.'],
  ['Faísca de Revezamento', 'velocista', 'forca-de-aceleracao', 'central keystone blue', 'novato herdeiro-do-manto campeao-do-amanha', 'resgate titans liga', 'vida legado casa', 'frio', 'Mapeia caminhos seguros para que equipes locais consigam manter uma evacuação depois de sua passagem.'],
  ['Minuto Perdido', 'velocista', 'intangibilidade', 'central keystone metro', 'detetive viajante herdeiro-do-manto', 'cientifica independente liga', 'verdade reparar legado', 'frio', 'Reconstrói o trajeto de vítimas de um incidente estranho, passando por lugares que ainda não foram reabertos.'],
  ['Faixa de Sol', 'tamaraneano', 'disparo-energetico', 'torre metro coast', 'viajante emissario-da-paz novato', 'titans liga diplomatica', 'ponte livre casa', 'sombra', 'Oferece ajuda em operações que precisam equilibrar choque de culturas e risco em campo.'],
  ['Ponte Solar', 'tamaraneano', 'voo', 'torre them coast', 'emissario-da-paz campeao-do-amanha viajante', 'diplomatica liga resgate', 'ponte vida casa', 'sombra', 'Deu início a uma rota de auxílio entre a Terra e pessoas deslocadas que conheceu longe daqui.'],
  ['Mestre de Altura', 'thanagariano', 'voo', 'torre coast opal', 'soldado-da-causa viajante emissario-da-paz', 'liga oa resgate', 'ponte reparar vida', 'recurso juramento', 'Trabalha com salvamento aéreo enquanto tenta pôr em prática o que aprendeu fora das forças de Thanagar.'],
  ['Vetor de Aço', 'thanagariano', 'armas-brancas', 'coast star torre', 'soldado-da-causa anti-heroi herdeiro-do-manto', 'liga independente oa', 'reparar legado livre', 'juramento recurso', 'Transformou um equipamento antigo de sua corporação em ferramenta para proteger rotas de transporte.'],
  ['Janela da Fonte', 'novo-deus', 'invulnerabilidade', 'gene torre metro', 'viajante avatar-escolhido emissario-da-paz', 'liga diplomatica oa', 'ponte vida livre', 'radion', 'Chegou para colaborar com resgates que atravessam mundos e quer saber como a Terra lida com o poder que recebeu.'],
  ['Sinal da Fonte', 'novo-deus', 'voo', 'gene torre coast', 'nobre viajante campeao-do-amanha', 'liga oa diplomatica', 'ponte legado vida', 'radion', 'Serve de contato entre equipes terrestres e viajantes que chegam pelas rotas da Nova Gênese.'],
  ['Rastro de Chuva', 'meta-animal', 'olfato-especial', 'gorila blud harbor', 'detetive viajante anti-heroi', 'independente resgate liga', 'verdade casa vida', 'estimulo', 'Percebe rastros que a cidade apaga depressa e aprendeu a seguir pistas sem depender de vigilância permanente.'],
  ['Unha de Carvalho', 'meta-animal', 'presas-garras', 'gorila blue harbor', 'enfurecido campeao-do-amanha viajante', 'resgate independente comunidade', 'casa livre vida', 'estimulo', 'Aprendeu a usar ferramentas naturais para abrir acessos durante desastres e tem uma comunidade que conhece sua história.'],
  ['Campo Seguro', 'metahumano', 'campo-de-forca', 'metro central ivy', 'campeao-do-amanha novato revolucionario', 'resgate liga comunidade', 'vida dignidade casa', 'foco excesso', 'Sustenta corredores de evacuação quando as estruturas normais falham e quer aprender a proteger mais de um ponto de cada vez.'],
  ['Quebra de Gelo', 'metahumano', 'criocinese', 'central harbor blud', 'novato revolucionario detetive', 'resgate comunidade independente', 'reparar vida verdade', 'excesso alcance', 'Aprendeu a conter vazamentos e desmoronamentos com gelo rápido. A mesma habilidade pode tornar um lugar escorregadio para os outros.'],
  ['Órbita Curta', 'metahumano', 'manipulacao-de-gravidade', 'ivy metro torre', 'genio novato viajante', 'cientifica resgate liga', 'reparar vida livre', 'foco alcance', 'Em crises, muda o peso aparente de estruturas e cargas, mas é cobrado pela equipe a medir o alcance antes de agir.'],
  ['Última Luz', 'metahumano', 'precognicao', 'gotham metro central', 'detetive avatar-escolhido revolucionario', 'independente liga comunidade', 'verdade reparar dignidade', 'foco teste', 'Teve visões de uma crise que ninguém conseguiu confirmar e agora busca provas com a ajuda das pessoas afetadas.'],
  ['Coral Vivo', 'metahumano', 'hidrocinese', 'vanguard', 'experimento revolucionario novato', 'aurora comunidade resgate', 'livre casa reparar', 'excesso teste', 'Uma alteração inesperada mudou como lida com as águas da cidade. Quer saber quem pesquisava a região antes do acidente.', true],
  ['Sinal de Falha', 'construto', 'tecnopatia', 'vanguard', 'experimento genio viajante', 'aurora cientifica independente', 'livre verdade reparar', 'recurso teste', 'A rede local reconheceu seu sinal antes que alguém descobrisse quem havia alterado seu corpo.', true],
];

const split = (value) => value.split(' ');
function playablePowers(origin, first) {
  const starting = newSheet({ origin });
  return powers.filter((power) => !blockedByOrigin(starting, power)).map((power) => power.id)
    .toSorted((a, b) => Number(b === first) - Number(a === first));
}

const merge = (first, more) => [...new Set([...first, ...more])];
const coreArchetypes = archetypes.filter((item) => item.source !== 'Vanguard Bay').map((item) => item.id);
const recipes = recipeRows.map(([name, origin, power, places, archetypeNames, links, motivation, drawbacks, story, expansion = false]) => {
  const preferredPlaces = split(places);
  const themes = new Set(preferredPlaces.map((id) => place(id)?.theme));
  const relatedPlaces = expansion ? [] : scenePlaces.filter((entry) => themes.has(entry.theme))
    .map((entry) => Object.keys(placeAliases).find((key) => placeAliases[key] === entry.id.slice(7)) ?? entry.id.slice(7));
  const relationships = [themes.has('street') && 'rapina', themes.has('city') && 'sociedade', themes.has('science') && 'desafiadores'].filter(Boolean);
  return {
    name, origin: [origin], archetype: merge(split(archetypeNames), coreArchetypes), power: playablePowers(origin, power),
    place: merge(preferredPlaces, relatedPlaces), team: merge(split(links), relationships),
    drive: split(motivation), limit: split(drawbacks), story, expansion,
    preferred: { power, archetype: split(archetypeNames), place: preferredPlaces },
  };
});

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

function eligible(draft, fixed) {
  return recipes.filter((recipe) => {
    if (recipe.expansion && !draft.expansion) return false;
    return Object.entries(fixed).every(([field, value]) => recipe[field].includes(value));
  });
}

function fixedPicks(draft, stage, preserve = true) {
  const earlier = preserve && stage ? stageIds.slice(0, stageIds.indexOf(stage)) : [];
  const fixed = [...new Set([...draft.locks, ...earlier])];
  return Object.fromEntries(fixed.filter((id) => id !== stage && draft.picks[id]).map((id) => [id, draft.picks[id]]));
}

export function available(draft, id, preserve = true) {
  const fixed = fixedPicks(draft, id, preserve);
  const values = [...new Set(eligible(draft, fixed).flatMap((item) => item[id]))];
  return values.map((value) => ({ ...stageOptions[id](value), key: value }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function draftOption(stage, id) {
  return stageOptions[stage]?.(id);
}

function themeWeight(recipe, draft) {
  const reference = dcById[draft.ref];
  if (!reference) return 1;
  if (recipe.place.some((id) => place(id)?.id === reference.id)) return 8;
  return recipe.place.some((id) => place(id)?.theme === reference.theme) ? 3 : 1;
}

export function compatibleDraft(draft) {
  return eligible(draft, draft.picks).length > 0;
}

export function settle(draft, active, chosen, preserveExisting = Boolean(active)) {
  if (active && draft.locks.includes(active) && chosen !== draft.picks[active]) return null;
  const fixed = fixedPicks(draft, active, preserveExisting);
  if (active && chosen) fixed[active] = chosen;
  let pool = eligible(draft, fixed);
  if (!pool.length) return null;
  if (preserveExisting) {
    const preserved = (recipe) => stageIds.filter((id) => id !== active && recipe[id].includes(draft.picks[id])).length;
    const mostCompatible = Math.max(...pool.map(preserved));
    pool = pool.filter((recipe) => preserved(recipe) === mostCompatible);
  }
  const recipe = weightedChoice(pool.map((item) => ({ ...item, weight: themeWeight(item, draft) })));
  const picks = {};
  for (const id of stageIds) {
    const previous = draft.picks[id];
    const options = recipe[id];
    if (fixed[id]) picks[id] = fixed[id];
    else if (preserveExisting && options.includes(previous)) picks[id] = previous;
    else if (!preserveExisting || id === active) {
      picks[id] = weightedChoice(options.map((value) => ({
        value, weight: recipe.preferred[id] === value || recipe.preferred[id]?.includes(value) ? 3 : 1,
      }))).value;
    }
  }
  return { ...draft, picks };
}

export function currentConcept(draft) {
  if (!stageIds.every((id) => draft.picks[id])) return null;
  const options = eligible(draft, draft.picks);
  const recipe = options.find((item) => item.preferred.power === draft.picks.power) ?? options[0];
  if (!recipe) return null;
  const power = powerById[draft.picks.power];
  const city = place(draft.picks.place);
  const team = teams[draft.picks.team];
  const drive = drives[draft.picks.drive];
  const drawback = limits[draft.picks.limit];
  const origin = originById[draft.picks.origin];
  const archetype = archetypeById[draft.picks.archetype];
  const givenName = recipe.preferred.power === power.id;
  const firstCase = {
    science: 'um fenômeno que a equipe local ainda tenta explicar', street: 'um caso que deixou o bairro sem respostas',
    city: 'uma emergência que mobiliza moradores da região', speed: 'um incidente que deixou pistas em locais afastados',
    sea: 'um chamado de socorro ligado às águas da região', cosmic: 'um pedido de ajuda que atravessa fronteiras planetárias',
    magic: 'um acontecimento que escapa às explicações habituais', wild: 'um conflito entre o território local e quem chega de fora',
  };
  const situation = givenName ? recipe.story : 'Em ' + city.name + ', o primeiro chamado envolve ' +
    (firstCase[city.theme] ?? 'um problema que já afeta a comunidade') + '. O herói recorre a ' + power.name + ' durante a missão.';
  return {
    name: givenName ? recipe.name : 'Herói de ' + city.name, power, city, team, drive, drawback,
    text: [situation, team.detail, drive.detail].join(' '), origin, archetype,
  };
}

export function conceptToSheet(draft) {
  const idea = currentConcept(draft);
  if (!idea) return null;
  const seed = {
    name: idea.name, place: idea.city.name, team: idea.team.name,
    concept: idea.text, mission: idea.drive.name, tier: draft.tier,
    origin: idea.origin.id, archetype: idea.archetype.id, expansion: draft.expansion,
    limitName: idea.drawback.name, limitNote: idea.drawback.detail,
    limitType: limitationTypes.find((type) => idea.drawback.detail.startsWith(type + '.')) ?? '',
    powers: [{ id: uid(), key: idea.power.id, grade: 1 }],
    inspiration: [...new Set([draft.ref, idea.city.id].filter(Boolean))],
  };
  if (seed.origin === 'humano') {
    seed.originKnowledge = idea.power.group === 'Tecnologia' ? 'tecnologia' : 'investigacao';
    seed.humanTrait = 'contato-confiavel';
  }
  if (seed.origin === 'mitico') seed.mythicSource = 'Vínculo com a força que guarda o lugar onde o herói atua.';
  if (idea.power.id === 'treinamento-adicional') {
    seed.powers.unshift({ id: uid(), key: 'artes-marciais', grade: 1 });
  }
  if (seed.origin === 'clone') {
    if (idea.power.group === 'Superpoder') seed.cloneExtra = idea.power.id;
    else seed.cloneKit = [seed.powers[0].key];
  }
  if (idea.power.id === 'equipamento-unico') {
    seed.powers[0].embeddedPower = 'campo-de-forca';
    seed.powers[0].equipmentKind = 'Apetrecho';
    seed.powers[0].name = 'Dispositivo de proteção';
    seed.powers[0].equipped = true;
  }
  if (idea.power.group === 'Artefato' && !inOriginKit(newSheet(seed), idea.power) && idea.power.id !== 'equipamento-unico') {
    seed.traits = [{ id: uid(), key: 'portador' }];
  }
  const sheet = newSheet(seed);
  const free = idea.power.id === 'treinamento-adicional' ? powerById['artes-marciais'] : idea.power;
  if (inOriginKit(sheet, free) && !originBenefits(sheet).powers[free.id] && free.id !== 'equipamento-unico') sheet.freePower = free.id;
  return sheet;
}
