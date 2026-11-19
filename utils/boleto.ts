// Código de barras do boleto.
//
// O que é guardado no lançamento é só dígito, sem ponto nem espaço, porque é
// nesse formato que o internet banking aceita colar. Os três tamanhos válidos:
//   44 - código de barras (o que o leitor de código lê)
//   47 - linha digitável de boleto bancário
//   48 - linha digitável de arrecadação/convênio (água, luz, tributo)

export const TAMANHOS_VALIDOS = [44, 47, 48];

export const somenteDigitos = (valor: string): string => (valor || '').replace(/\D/g, '');

/** Mod 10 dos campos da linha digitável: pesos 2 e 1 alternados da direita para a esquerda. */
const mod10 = (bloco: string): number => {
  let soma = 0;
  let peso = 2;
  for (let i = bloco.length - 1; i >= 0; i--) {
    const produto = Number(bloco[i]) * peso;
    soma += produto > 9 ? produto - 9 : produto;
    peso = peso === 2 ? 1 : 2;
  }
  return (10 - (soma % 10)) % 10;
};

/**
 * Confere os dígitos verificadores dos três primeiros campos da linha
 * digitável de 47 posições — é o que pega erro de digitação. Os outros
 * formatos (44 e 48) têm variações de cálculo que não compensam adivinhar:
 * para eles só o tamanho é conferido.
 */
export const digitosConferem = (digitos: string): boolean => {
  if (digitos.length !== 47) return true;
  const campos: [string, string][] = [
    [digitos.slice(0, 9), digitos[9]],
    [digitos.slice(10, 20), digitos[20]],
    [digitos.slice(21, 31), digitos[31]],
  ];
  return campos.every(([bloco, dv]) => mod10(bloco) === Number(dv));
};

/** Mensagem do que está errado, ou vazio quando está em ordem. */
export const problemaDoCodigo = (digitos: string): string => {
  if (!digitos) return '';
  if (!TAMANHOS_VALIDOS.includes(digitos.length)) {
    return `${digitos.length} dígitos — um boleto tem 47 (banco), 48 (concessionária) ou 44 (código de barras).`;
  }
  if (!digitosConferem(digitos)) {
    return 'O dígito verificador não bate. Confira se faltou ou sobrou algum número.';
  }
  return '';
};

/** Quebra em blocos só para leitura na tela; o que vai para o banco de dados é sem separador. */
export const formatarCodigo = (digitos: string): string => {
  if (digitos.length === 47) {
    return [
      `${digitos.slice(0, 5)}.${digitos.slice(5, 10)}`,
      `${digitos.slice(10, 15)}.${digitos.slice(15, 21)}`,
      `${digitos.slice(21, 26)}.${digitos.slice(26, 32)}`,
      digitos.slice(32, 33),
      digitos.slice(33),
    ].join(' ');
  }
  if (digitos.length === 48) {
    return digitos.replace(/(.{12})(?=.)/g, '$1 ');
  }
  return digitos.replace(/(.{4})(?=.)/g, '$1 ');
};
