import { links } from './dc-data.mjs';
import { archetypes, attributes, conditions, equipment, knowledge, limitationTypes, origins, powers, tiers, traits } from './entropy-data.mjs';
import { damageTypes, reachOptions, referenceForPower, statuses } from './rule-options.mjs';
import { esc, external } from './ui.mjs';

const chapter = (id, title, page, body) => '<section id="' + id + '" class="panel manual-chapter"><h2>' + title +
  '</h2>' + body + '<p class="manual-page">Livro básico · ' + page + '</p></section>';
const sub = (title, text) => '<h3>' + title + '</h3><p>' + text + '</p>';
const list = (items, ordered = false) => '<' + (ordered ? 'ol' : 'ul') + '>' + items.map((item) => '<li>' + item + '</li>').join('') + '</' + (ordered ? 'ol' : 'ul') + '>';

const playing = chapter('jogar', 'Como jogar', 'pp. 33–44, 209–229', [
  sub('Quando rolar', 'Diga o que seu herói faz e como pretende conseguir. O Editor decide se há risco ou incerteza. Para um Teste, role 1d20, some o Atributo indicado e os bônus aplicáveis. Se igualar ou superar a Tensão, você consegue. Em Testes Opostos, compare os resultados dos dois lados.'),
  sub('Exemplo', 'Você tenta desarmar um painel durante uma evacuação. O Editor pede Mente contra Tensão 15. Seu bônus é +3 e o dado cai em 12. Com 15, você desarma o painel.'),
  sub('Vantagem e Desvantagem', 'Role 2d20 e fique com o maior na Vantagem ou o menor na Desvantagem. Cancele as fontes opostas em pares. Cada fonte extra do lado que sobrar representa +2 ou −2. Quando uma regra se aplicar ao Dano, use o dado de Dano pertinente.'),
  sub('Página Dupla', 'Um Teste bem-sucedido com 20 natural ou que supere a Tensão por pelo menos 10 gera um sucesso crítico. Num ataque, role os dados de Dano duas vezes e some os resultados.'),
  sub('Pontos de Roteiro', 'Use-os para as Reviravoltas permitidas, como melhorar uma jogada ou introduzir um recurso plausível. Combine a aplicação com o Editor. Suas Limitações também ajudam a trazer complicações para a história. Consulte os usos e custos nas pp. 40–42.'),
  sub('Combate', 'Organize a Iniciativa. Cada personagem tem um Turno na Rodada e normalmente começa seu Turno com 3 Ações. Você pode combinar movimento, ataques, Poderes e apoio. Um ataque soma Precisão e Bônus de Ataque ao resultado do dado e compara com a Defesa.'),
  list(['<b>Padrão, 1 Ação.</b> Faça o Teste de Ataque normal.',
    '<b>Concentrado, 2 Ações.</b> Faça o Teste com Vantagem.',
    '<b>Total, 3 Ações.</b> Use 20 como resultado do d20 e some os modificadores. Confira a Defesa normalmente.',
    '<b>Ataques múltiplos.</b> O segundo ataque do Turno recebe −5. O terceiro recebe −10. Habilidades específicas podem alterar esses valores.']),
  sub('Dano e Condições', 'Confira o dado de Dano, os modificadores e a Redução de Dano. Subtraia o dano efetivo da Determinação. Consulte as regras de Condições ao zerar a Determinação ou ao optar por aceitar uma Condição no lugar do dano. Cansado, Ferido e K.O. formam a trilha básica. Registre Status separadamente.'),
  sub('Recuperar-se', 'Você pode usar de 1 a 3 Ações uma vez por Cena. Role um Dado de Dano do Tier por Ação gasta e recupere o total até seu máximo de Determinação. Para ataques múltiplos, conte as Ações de recuperação conforme a regra da p. 221.'),
  sub('Resgate e Interlúdio', 'Num resgate, diga quem precisa de ajuda e descreva a ação que pode salvá-lo. O Editor define o Atributo e a Tensão. No Interlúdio, trate feridas, procure aliados ou dê atenção à vida civil. A duração e a atividade mudam o que se recupera.'),
].join(''));

const editing = chapter('narrar', 'Como narrar', 'pp. 33–44, 209–229, 275–325', [
  sub('Prepare uma Edição', 'Combine o Tier, a versão do universo DC e o tipo de missão. Dê ao grupo um chamado concreto, uma ameaça capaz de agir e algo que importe aos heróis. Prepare situações que possam mudar conforme as decisões da equipe.'),
  list(['<b>Abra com um problema visível.</b> Em Metrópolis, um trem para sobre uma ponte enquanto o rio sobe.',
    '<b>Deixe a equipe escolher.</b> Alguém pode evacuar os passageiros, sustentar a ponte ou investigar a falha que parou o trem.',
    '<b>Mostre as consequências.</b> Resolva o risco imediato, mostre quem foi ajudado e deixe a causa do incidente render outra Cena se fizer sentido.'], true),
  sub('Escolha a Tensão', 'Use a tabela do Tier nas pp. 210–211 e considere escala, pressa, oposição e preparo. Peça um Teste quando o resultado puder mudar a Cena. Conte aos jogadores o que está em risco. Em caso de falha, mostre o que piora ou o que ainda precisa ser feito.'),
  sub('Divida o espaço em zonas', 'Descreva as áreas que importam e o que divide uma da outra. Indique quem está Adjacente, Próximo, Afastado ou Distante. Mude a descrição quando uma zona alagar, pegar fogo ou perder cobertura.'),
  sub('Use o Relógio do Juízo Final', 'Em uma crise com várias etapas, nomeie a consequência que o grupo quer evitar. O livro sugere 2, 4, 6 ou 8 segmentos de acordo com a complexidade. Na ponte, “o vagão cai” pode ser um relógio de 4 segmentos. Mostre o avanço com sinais que os heróis possam perceber.'),
  sub('Dê função às Ameaças', 'Um Capanga pressiona o grupo de um jeito diferente de um Chefão, um Grupo ou uma Catástrofe. Use os Arquétipos de Ameaça e o Tier para escolher valores. Defina o objetivo da Ameaça e quando ela recua, muda de alvo ou pede ajuda.'),
  sub('Pontos de Edição e Dado de Crise', 'Comece a Edição com um Ponto de Edição por jogador. Use os gastos previstos para mudar a situação na ficção. O Dado de Crise é um d20 com tabela própria para desastres e reviravoltas. Consulte a tabela antes de acionar a mecânica.'),
  sub('Feche a missão', 'Compare o resultado com o objetivo declarado, dê espaço às consequências e decida se cabe um Interlúdio. Registre o que mudou, os PAX concedidos e os ganchos para outra Edição.'),
].join(''));

const creation = chapter('criar', 'Criar um herói', 'pp. 47–71, 73–199', list([
  'Combine o Tier com o Editor.',
  'Escolha a Origem e confira kit, benefícios e Limitação.',
  'Escolha o Arquétipo e as Habilidades disponíveis no Tier.',
  'Compre Atributos em aumentos de +3 e confira a reserva de PAX.',
  'Compre Poderes, registre Graus e resolva as escolhas de cada Poder.',
  'Escolha Conhecimentos, Traços e Equipamentos que serão úteis na campanha.',
  'Complete a identidade, a história e as Limitações. Resolva as pendências na revisão da ficha.',
], true) + '<a class="btn primary" href="/fichas?novo=1">Criar ficha</a>');

const tensionTable = '<div class="guide-table"><table><caption>Tensão por Tier</caption><thead><tr><th>Dificuldade</th><th>D</th><th>C</th><th>B</th><th>A</th><th>S</th></tr></thead><tbody>' +
  [['Rotineiro',12,15,18,21,5],['Desafiador',15,18,21,25,8],['Difícil',18,21,24,29,10],
    ['Heroico',21,24,27,33,15],['Impossível','26+','28+','31+','36+',20]].map(([name, ...values]) =>
    '<tr><th scope="row">' + name + '</th>' + values.map((value, index) =>
      '<td>' + value + (index === 4 ? ' + Atributo Base' : '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';

const glossary = chapter('consulta', 'Consulta rápida', 'pp. 37–44, 49–50, 209–229', '<div class="guide-table"><table><caption>Valores iniciais por Tier</caption><thead><tr><th>Tier</th><th>PAX</th><th>DET</th><th>Defesa</th><th>Ataque</th><th>Dano</th><th>Grau</th></tr></thead><tbody>' +
  Object.entries(tiers).map(([tier, info]) => '<tr><th scope="row">' + tier + '</th>' +
    [info.pax, info.determ, info.defense, '+' + info.attack, info.die, info.grade ?? 'Ver Poder'].map((value) => '<td>' + value + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>' + tensionTable +
  sub('Atributos', attributes.join(', ') + '.') + sub('Alcances', reachOptions.join(', ') + '.') +
  sub('Tipos de Dano', damageTypes.join(', ') + '.') + sub('Condições', conditions.join(', ') + '.') +
  sub('Status', statuses.join(', ') + '. Consulte os efeitos nas pp. 216–217.') +
  sub('Limitações', limitationTypes.join(', ') + '.'));

function entry(item, skillIndex) {
  const refs = skillIndex ? referenceForPower(item.id) : [];
  return '<article class="manual-entry"><h4>' + esc(item.name) + '</h4><p>' +
    esc([item.group, item.pax != null ? item.pax + (skillIndex ? ' PAX por Grau' : ' PAX') : '', item.page ? 'p. ' + item.page : '', item.source].filter(Boolean).join(' · ')) +
    '</p>' + (item.detail ? '<p>' + esc(item.detail) + '</p>' : '') +
    (item.limit ? '<p><b>Limitação</b> ' + esc(item.limit) + '</p>' : '') +
    (item.skills ? '<p>' + esc(item.skills.join(' · ')) + '</p>' : '') +
    (refs.length ? '<details><summary>Habilidades e páginas</summary>' +
      list(refs.map(([rank, page, title]) => esc((rank ? 'Grau ' + rank + ' · ' : '') + title + ' · p. ' + page))) + '</details>' : '') +
    '</article>';
}

export function manualView() {
  const groups = [['Origens', origins], ['Arquétipos', archetypes], ['Poderes', powers],
    ['Conhecimentos', knowledge], ['Traços', traits], ['Equipamentos', equipment]];
  return '<div class="page-heading"><div><h1>Manual da Torre</h1><p>Justice League Unlimited RPG na mesa.</p></div></div>' +
    '<nav class="manual-nav" aria-label="Seções do manual">' +
    [['jogar','Como jogar'], ['narrar','Como narrar'], ['criar','Criar um herói'], ['consulta','Consulta rápida'],
      ['catalogos','Catálogos']].map(([id, label]) => '<a class="btn" href="#' + id + '">' + label + '</a>').join('') + '</nav>' +
    '<div class="manual-content">' + playing + editing + creation + glossary +
    '<section id="catalogos" class="panel manual-chapter"><h2>Catálogos</h2><p>Consulte as opções e as páginas do livro durante a criação. As opções de Vanguard Bay vêm da prévia.</p>' +
    '<label class="field manual-search">Buscar em todos os catálogos<input id="manual-query" type="search" placeholder="Nome ou grupo"></label>' +
    '<p id="manual-empty" hidden>Nenhum resultado.</p>' +
    groups.map(([name, items]) => '<details class="manual-group"><summary>' + name + '</summary><div class="manual-grid">' +
      items.map((item) => entry(item, name === 'Poderes')).join('') + '</div></details>').join('') +
    '</section><section class="panel manual-chapter"><h2>Material da editora</h2><div class="button-row">' +
    external(links.publisher, 'Livro básico em português', 'btn') + external(links.quickplay, 'Quickplay', 'btn') +
    '</div></section></div>';
}
