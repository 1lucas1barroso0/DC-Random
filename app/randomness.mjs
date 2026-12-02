export function randomIndex(size, cryptoProvider = globalThis.crypto) {
  if (!Number.isSafeInteger(size) || size < 1 || size > 0x100000000) throw new RangeError('Tamanho de sorteio inválido.');
  if (!cryptoProvider?.getRandomValues) throw new Error('O navegador não disponibiliza a fonte de sorteio.');
  const range = 0x100000000;
  const boundary = range - (range % size);
  const value = new Uint32Array(1);
  do { cryptoProvider.getRandomValues(value); } while (value[0] >= boundary);
  return value[0] % size;
}

export const weight = (option) => option.weight ?? 1;
export const pick = (options) => options[randomIndex(options.length)];

export function weightedChoice(options, cryptoProvider) {
  const total = options.reduce((sum, option) => sum + weight(option), 0);
  let index = randomIndex(total, cryptoProvider);
  for (const option of options) {
    index -= weight(option);
    if (index < 0) return option;
  }
  throw new RangeError('Opções de sorteio inválidas.');
}
