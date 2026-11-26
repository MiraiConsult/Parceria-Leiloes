// Como pagar a conta.
//
// Começou como "código de barras" e isso não dava conta: guia do FGTS, boleto
// de cartório e muita conta de 2026 só vêm com chave PIX ou QR Code. Chave e
// "copia e cola" não são dígitos e passam de 48 caracteres, então não entravam
// no campo antigo. Agora o lançamento guarda o tipo e o código correspondente.

export type TipoPagamento = 'boleto' | 'pix' | 'transferencia';

export const TIPOS_PAGAMENTO: { id: TipoPagamento; rotulo: string; curto: string }[] = [
  { id: 'boleto', rotulo: 'Código de barras', curto: 'boleto' },
  { id: 'pix', rotulo: 'PIX', curto: 'pix' },
  { id: 'transferencia', rotulo: 'Transferência', curto: 'transf.' },
];

export const TIPO_PADRAO: TipoPagamento = 'boleto';

/** Os três tamanhos de linha digitável: 44 código de barras, 47 bancário, 48 arrecadação. */
export const TAMANHOS_VALIDOS = [44, 47, 48];

/** Teto por tipo. O do boleto é o formato; o dos outros é o limite da coluna. */
export const LIMITE_POR_TIPO: Record<TipoPagamento, number> = {
  boleto: 48,
  pix: 1000,
  transferencia: 1000,
};

export const ehTipoPagamento = (valor: unknown): valor is TipoPagamento =>
  valor === 'boleto' || valor === 'pix' || valor === 'transferencia';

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

export type FormatoPix =
  | 'copia-e-cola'
  | 'cpf'
  | 'cnpj'
  | 'email'
  | 'telefone'
  | 'aleatoria'
  | 'desconhecido';

/** O que foi colado no campo PIX. Serve para rotular na tela, não para travar. */
export const classificarPix = (valor: string): FormatoPix => {
  const texto = (valor || '').trim();
  if (!texto) return 'desconhecido';
  // BR Code (o "copia e cola" do QR) sempre abre com o indicador de formato 0002 01.
  if (texto.startsWith('000201')) return 'copia-e-cola';
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(texto)) return 'aleatoria';
  if (texto.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(texto) ? 'email' : 'desconhecido';
  const digitos = somenteDigitos(texto);
  if (digitos === texto.replace(/[.\-/]/g, '')) {
    if (digitos.length === 11) return 'cpf';
    if (digitos.length === 14) return 'cnpj';
  }
  if (texto.startsWith('+') && digitos.length >= 12 && digitos.length <= 13) return 'telefone';
  if (/^\d{10,11}$/.test(digitos) && texto.startsWith('+')) return 'telefone';
  return 'desconhecido';
};

/**
 * CRC16-CCITT do BR Code: os 4 últimos caracteres do copia e cola fecham a
 * conta do resto. É o que pega o colar pela metade — o erro mais comum com
 * QR Code, porque metade do código parece um código inteiro.
 */
const crc16 = (texto: string): string => {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

export const copiaEColaFecha = (valor: string): boolean => {
  const texto = (valor || '').trim();
  const corte = texto.lastIndexOf('6304');
  if (corte < 0 || texto.length - corte !== 8) return false;
  return crc16(texto.slice(0, corte + 4)) === texto.slice(corte + 4).toUpperCase();
};

/** Deixa no campo só o que aquele tipo aceita, do jeito que vai para o banco. */
export const limparEntrada = (tipo: TipoPagamento, texto: string): string => {
  if (tipo === 'boleto') return somenteDigitos(texto).slice(0, LIMITE_POR_TIPO.boleto);
  if (tipo === 'pix') return (texto || '').replace(/\s+/g, '').slice(0, LIMITE_POR_TIPO.pix);
  return (texto || '').slice(0, LIMITE_POR_TIPO.transferencia);
};

/** Mensagem do que está errado, ou vazio quando está em ordem. */
export const problemaDoPagamento = (tipo: TipoPagamento, valor: string): string => {
  const texto = (valor || '').trim();
  if (!texto) return '';
  if (tipo === 'boleto') {
    if (!TAMANHOS_VALIDOS.includes(texto.length)) {
      return `${texto.length} dígitos — um boleto tem 47 (banco), 48 (concessionária) ou 44 (código de barras). Se a conta só tem PIX ou QR Code, troque o tipo aqui em cima.`;
    }
    if (!digitosConferem(texto)) {
      return 'O dígito verificador não bate. Confira se faltou ou sobrou algum número.';
    }
    return '';
  }
  if (tipo === 'pix') {
    const formato = classificarPix(texto);
    if (formato === 'copia-e-cola' && !copiaEColaFecha(texto)) {
      return 'O copia e cola parece incompleto — confira se copiou até o fim.';
    }
    if (formato === 'desconhecido') {
      return 'Não reconheci como CPF, CNPJ, e-mail, telefone, chave aleatória nem copia e cola. Confira antes de salvar.';
    }
    return '';
  }
  return '';
};

/** Rótulo do que está no campo, para quem for pagar saber o que está copiando. */
export const rotuloDoPagamento = (tipo: TipoPagamento, valor: string): string => {
  const texto = (valor || '').trim();
  if (!texto) return '';
  if (tipo === 'boleto') return `${texto.length} dígitos`;
  if (tipo === 'transferencia') return 'dados da conta';
  const formato = classificarPix(texto);
  const nomes: Record<FormatoPix, string> = {
    'copia-e-cola': 'PIX copia e cola',
    cpf: 'chave CPF',
    cnpj: 'chave CNPJ',
    email: 'chave e-mail',
    telefone: 'chave telefone',
    aleatoria: 'chave aleatória',
    desconhecido: 'chave PIX',
  };
  return nomes[formato];
};

/** Quebra em blocos só para leitura na tela; o que vai para o banco é sem separador. */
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

/** Como mostrar o valor na tela, por tipo. Com problema, mostra cru para a pessoa ver o que digitou. */
export const formatarParaTela = (tipo: TipoPagamento, valor: string): string => {
  if (tipo !== 'boleto') return valor || '';
  const digitos = valor || '';
  return problemaDoPagamento('boleto', digitos) ? digitos : formatarCodigo(digitos);
};

/** Tipo que a planilha de importação não trouxe: deduzido do que está escrito. */
export const adivinharTipo = (valor: string): TipoPagamento => {
  const texto = (valor || '').trim();
  if (!texto) return TIPO_PADRAO;
  const digitos = somenteDigitos(texto);
  if (digitos === texto && TAMANHOS_VALIDOS.includes(texto.length)) return 'boleto';
  if (classificarPix(texto) !== 'desconhecido') return 'pix';
  return 'transferencia';
};

/** Placeholder e dica de cada tipo, para o campo não precisar explicar duas vezes. */
export const DICA_POR_TIPO: Record<TipoPagamento, { placeholder: string; ajuda: string }> = {
  boleto: {
    placeholder: 'Cole ou leia a linha digitável do boleto',
    ajuda: 'Quem for pagar copia daqui, sem precisar procurar o boleto.',
  },
  pix: {
    placeholder: 'Chave PIX (CNPJ, e-mail, telefone, aleatória) ou o copia e cola do QR Code',
    ajuda: 'Serve para guia do FGTS e conta que só tem QR Code: cole o copia e cola inteiro.',
  },
  transferencia: {
    placeholder: 'Banco, agência, conta e CPF/CNPJ do titular',
    ajuda: 'Escreva como quem vai pagar precisa ler. Texto livre.',
  },
};
