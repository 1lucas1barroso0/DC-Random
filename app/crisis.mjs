import { randomIndex } from './randomness.mjs';

// Livro básico, p. 44. Os efeitos abaixo são resumos em texto próprio.
export const crisisTable = [
  ['Perda dos Poderes!', 'Até o fim da Edição, os Heróis ficam sem seus Poderes. As habilidades genéticas ou internas continuam disponíveis.'],
  ['Crise de Identidade!', 'Até o fim da Cena, cada jogador usa a ficha do jogador à sua esquerda.'],
  ['Eu, Maligno!', 'Surge uma versão sombria de um dos Heróis.'],
  ['Múltiplas Crises!', 'Role mais dois d20 nesta tabela. As crises resultantes ocorrem simultaneamente.'],
  ['Catástrofe!', 'Uma catástrofe natural, como um terremoto ou um furacão, ameaça a cidade.'],
  ['Opinião Pública Negativa!', 'Uma reportagem coloca a equipe sob ataque da opinião pública.'],
  ['Metacrise!', 'Os habitantes da região ganham poderes metahumanos.'],
  ['Vilão Aliado!', 'Um inimigo se une à equipe por algum tempo. Suas intenções continuam em segredo.'],
  ['Um Antigo Inimigo Retorna!', 'Um adversário que a equipe já enfrentou volta à história.'],
  ['Viajante do Tempo!', 'Um viajante temporal chega com notícias capazes de abalar a situação.'],
  ['Portal para o Passado!', 'Uma passagem se abre para o passado distante. Ela pode trazer figuras de outras eras ou arrastar os Heróis para lá.'],
  ['Traição Heroica!', 'Um aliado se volta contra os Heróis.'],
  ['Invasão Alienígena!', 'Uma nave chega à Terra, anuncia a invasão e exige a rendição do planeta.'],
  ['Era uma Ilusão!', 'O que aconteceu na Cena anterior foi uma ilusão.'],
  ['Era um Clone!', 'Um personagem importante do Editor se revela um clone.'],
  ['Teletransporte Involuntário!', 'Um Tubo de Explosão leva o grupo a um Local desconhecido.'],
  ['Portal para o Futuro!', 'Uma passagem para o futuro se abre. Dela podem sair robôs, uma versão alternativa de um Herói ou a Legião dos Super-Heróis pedindo ajuda.'],
  ['Julgamento!', 'Um grupo exige que os Heróis respondam em julgamento por crises atribuídas a eles.'],
  ['Deuses na Terra!', 'Uma força divina, como os Novos Deuses ou o panteão grego, aparece na Terra.'],
  ['Novos Poderes!', 'O Editor escolhe os novos Poderes que os Heróis terão até o fim da Edição.'],
];

export function rollCrisis(cryptoProvider) {
  const rolls = [];
  for (let pending = 1; pending > 0; pending--) {
    const face = randomIndex(crisisTable.length, cryptoProvider) + 1;
    rolls.push(face);
    if (face === 4) pending += 2;
  }
  return rolls;
}
