// A que leilão um lançamento pertence.
//
// Não é uma pergunta de um campo só. Um pagamento pode ser repartido em
// fatias (`split_revenue`) e cada fatia leva o seu próprio leilão — é assim
// que uma nota de hotel de R$ 1.000 vira diária de dois remates. Em 24/11/2026
// havia 3.098 fatias com leilão, e 2.852 delas em lançamentos cujo cabeçalho
// está vazio: quem filtrasse pelo campo do cabeçalho não achava nenhuma.

import { Lancamento } from '../types';
import { lerDivisoes, Divisao } from './ofxSugestao';

export type { Divisao };

export const divisoesDo = (l: Lancamento): Divisao[] => lerDivisoes(l);

/** Todos os leilões que o lançamento toca: o do cabeçalho e os das fatias. */
export const leiloesDoLancamento = (l: Lancamento): string[] => {
  const ids = new Set<string>();
  if (l.leilao_id) ids.add(l.leilao_id);
  divisoesDo(l).forEach(d => { if (d.leilao_id) ids.add(d.leilao_id); });
  return Array.from(ids);
};

/** O lançamento entra no filtro se o cabeçalho OU qualquer fatia for de um dos leilões. */
export const pertenceAoLeilao = (l: Lancamento, selecionados: Set<string>): boolean => {
  if (selecionados.size === 0) return true;
  return leiloesDoLancamento(l).some(id => selecionados.has(id));
};

/**
 * O que escrever na coluna Leilão. Com o cabeçalho vazio e as fatias
 * apontando para remates, mostrar vazio esconde justamente o que a pessoa
 * procurava — então a coluna diz de quais leilões o lançamento é.
 */
export const rotuloLeilao = (l: Lancamento, nomes: Map<string, string>): string => {
  const ids = leiloesDoLancamento(l);
  if (ids.length === 0) return '';
  if (ids.length === 1) return nomes.get(ids[0]) || '';
  return `${ids.length} leilões (dividido)`;
};

/**
 * Uma linha por fatia, com a rubrica, o valor e o leilão da própria fatia —
 * o lançamento inteiro quando não há divisão. É o formato que todo relatório
 * por leilão precisa para não perder despesa repartida.
 */
export const expandirFatias = (lancamentos: Lancamento[]): Lancamento[] => {
  const linhas: Lancamento[] = [];
  lancamentos.forEach(l => {
    const divisoes = divisoesDo(l);
    if (divisoes.length > 0) {
      divisoes.forEach(d => linhas.push({
        ...l,
        categoria_id: d.categoria_id,
        valor: d.valor,
        leilao_id: d.leilao_id || l.leilao_id,
        fornecedor: d.fornecedor || l.fornecedor,
        split_revenue: null,
      }));
    } else {
      linhas.push(l);
    }
  });
  return linhas;
};
