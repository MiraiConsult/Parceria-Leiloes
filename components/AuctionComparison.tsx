import React, { useMemo, useState } from 'react';
import { Previsao, Categoria, Lancamento, Leilao } from '../types';
import MultiSelectFilter from './MultiSelectFilter';
import { formatCurrency } from '../utils/format';
import { BarChart3, Printer, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { expandirFatias } from '../utils/leilao';

interface AuctionComparisonProps {
  previsoes: Previsao[];
  categories: Categoria[];
  lancamentos: Lancamento[];
  leiloes: Leilao[];
  selectedPrevisaoIds: Set<string>;
  setSelectedPrevisaoIds: (ids: Set<string>) => void;
}

type Coluna = {
  receitas: Map<string, number>;
  despesas: Map<string, number>;
  totals: { receitas: number; despesas: number; resultado: number };
};

const colunaVazia = (): Coluna => ({
  receitas: new Map<string, number>(),
  despesas: new Map<string, number>(),
  totals: { receitas: 0, despesas: 0, resultado: 0 },
});

/** Fornecedor é texto livre nos dois lados; comparar exige normalizar. */
const chaveFornecedor = (nome: string | undefined | null): string =>
  (nome || '').trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const chaveDespesa = (catId: string, fornecedor: string | undefined | null): string =>
  `${catId}|${chaveFornecedor(fornecedor)}`;

const AuctionComparison: React.FC<AuctionComparisonProps> = ({
  previsoes,
  categories,
  lancamentos,
  leiloes,
  selectedPrevisaoIds,
  setSelectedPrevisaoIds,
}) => {
  // O comparativo nasceu só com o previsto. Ver o que o leilão gastou de
  // verdade era o que faltava — e a despesa repartida em fatias só aparece
  // quando se lê `split_revenue`, não o leilão do cabeçalho.
  const [mostrarRealizado, setMostrarRealizado] = useState(true);
  const [incluirPendentes, setIncluirPendentes] = useState(true);

  const categoryMap = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
  const leilaoMap = useMemo(() => new Map(leiloes.map(l => [l.id, l.nome])), [leiloes]);

  /** Uma linha por fatia, pra diária dividida entre dois remates contar nos dois. */
  const linhasRealizadas = useMemo(() => expandirFatias(lancamentos), [lancamentos]);

  const processedData = useMemo(() => {
    const selectedPrevisoes = previsoes
      .filter(p => selectedPrevisaoIds.has(p.id))
      .sort((a, b) => a.nome_cenario.localeCompare(b.nome_cenario));

    const receitaRowsMap = new Map<string, { catId: string; rubrica: string }>();
    const despesaRowsMap = new Map<string, { catId: string; rubrica: string; fornecedor: string }>();

    const registraReceita = (catId: string, rubrica: string) => {
      if (!receitaRowsMap.has(catId)) receitaRowsMap.set(catId, { catId, rubrica });
    };
    const registraDespesa = (catId: string, rubrica: string, fornecedor: string) => {
      const key = chaveDespesa(catId, fornecedor);
      if (!despesaRowsMap.has(key)) despesaRowsMap.set(key, { catId, rubrica, fornecedor: fornecedor || '' });
    };

    // --- Previsto ---
    const colunasPrevisto = new Map<string, Coluna>();
    selectedPrevisoes.forEach(previsao => {
      const coluna = colunaVazia();
      previsao.itens.forEach(item => {
        const rubrica = item.rubrica || categoryMap.get(item.categoria_id)?.rubrica || 'N/A';
        if (item.tipo === 'receita') {
          registraReceita(item.categoria_id, rubrica);
          coluna.receitas.set(item.categoria_id, (coluna.receitas.get(item.categoria_id) || 0) + item.valor);
          coluna.totals.receitas += item.valor;
        } else if (item.tipo === 'despesa') {
          registraDespesa(item.categoria_id, rubrica, item.fornecedor || '');
          const key = chaveDespesa(item.categoria_id, item.fornecedor);
          coluna.despesas.set(key, (coluna.despesas.get(key) || 0) + item.valor);
          coluna.totals.despesas += item.valor;
        }
      });
      coluna.totals.resultado = coluna.totals.receitas - coluna.totals.despesas;
      colunasPrevisto.set(previsao.id, coluna);
    });

    // --- Realizado, pelo leilão de cada cenário ---
    const colunasRealizado = new Map<string, Coluna>();
    if (mostrarRealizado) {
      const leiloesDosCenarios = new Set(selectedPrevisoes.map(p => p.leilao_id).filter(Boolean));
      const porLeilao = new Map<string, Coluna>();

      linhasRealizadas.forEach(l => {
        if (!l.leilao_id || !leiloesDosCenarios.has(l.leilao_id)) return;
        if (l.status === 'rejeitado') return;
        if (!incluirPendentes && l.status !== 'aprovado') return;

        const rubrica = categoryMap.get(l.categoria_id)?.rubrica || 'SEM RUBRICA';
        const valor = Number(l.valor) || 0;
        if (!porLeilao.has(l.leilao_id)) porLeilao.set(l.leilao_id, colunaVazia());
        const coluna = porLeilao.get(l.leilao_id)!;

        if (l.tipo === 'receita') {
          registraReceita(l.categoria_id, rubrica);
          coluna.receitas.set(l.categoria_id, (coluna.receitas.get(l.categoria_id) || 0) + valor);
          coluna.totals.receitas += valor;
        } else {
          registraDespesa(l.categoria_id, rubrica, l.fornecedor || '');
          const key = chaveDespesa(l.categoria_id, l.fornecedor);
          coluna.despesas.set(key, (coluna.despesas.get(key) || 0) + valor);
          coluna.totals.despesas += valor;
        }
      });

      porLeilao.forEach(coluna => {
        coluna.totals.resultado = coluna.totals.receitas - coluna.totals.despesas;
      });
      selectedPrevisoes.forEach(p => {
        colunasRealizado.set(p.id, porLeilao.get(p.leilao_id) || colunaVazia());
      });
    }

    const receitaRows = Array.from(receitaRowsMap.values()).sort((a, b) => a.rubrica.localeCompare(b.rubrica));
    const despesaRows = Array.from(despesaRowsMap.values()).sort((a, b) => {
      if (a.rubrica !== b.rubrica) return a.rubrica.localeCompare(b.rubrica);
      return a.fornecedor.localeCompare(b.fornecedor);
    });

    return { selectedPrevisoes, receitaRows, despesaRows, colunasPrevisto, colunasRealizado };
  }, [selectedPrevisaoIds, previsoes, categoryMap, linhasRealizadas, mostrarRealizado, incluirPendentes]);

  const selectOptions = useMemo(() => {
    return [...previsoes]
      .map(p => ({ id: p.id, nome: p.nome_cenario, data: p.data_criacao }))
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [previsoes]);

  const previsto = (previsaoId: string) => processedData.colunasPrevisto.get(previsaoId);
  const realizado = (previsaoId: string) => processedData.colunasRealizado.get(previsaoId);

  const handleExportXlsx = () => {
    const { selectedPrevisoes, receitaRows, despesaRows } = processedData;
    if (selectedPrevisoes.length === 0) return;

    const headers = ['Rubrica', 'Fornecedor'];
    selectedPrevisoes.forEach(p => {
      headers.push(`${p.nome_cenario} (previsto)`);
      if (mostrarRealizado) headers.push(`${leilaoMap.get(p.leilao_id) || p.nome_cenario} (realizado)`);
    });

    const rows: (string | number)[][] = [];
    const empilha = (rotulo: string, fornecedor: string, leitura: (c: Coluna | undefined) => number) => {
      const r: (string | number)[] = [rotulo, fornecedor];
      selectedPrevisoes.forEach(p => {
        r.push(leitura(previsto(p.id)) / 100);
        if (mostrarRealizado) r.push(leitura(realizado(p.id)) / 100);
      });
      rows.push(r);
    };

    receitaRows.forEach(row => empilha(row.rubrica, '', c => c?.receitas.get(row.catId) || 0));
    empilha('TOTAL RECEITAS', '', c => c?.totals.receitas || 0);
    rows.push([]);

    despesaRows.forEach(row => {
      const key = chaveDespesa(row.catId, row.fornecedor);
      empilha(row.rubrica, row.fornecedor && row.fornecedor !== 'N/A' ? row.fornecedor : '', c => c?.despesas.get(key) || 0);
    });
    empilha('TOTAL DESPESAS', '', c => c?.totals.despesas || 0);
    rows.push([]);
    empilha('RESULTADO', '', c => c?.totals.resultado || 0);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Comparativo');
    XLSX.writeFile(wb, `comparativo_cenarios_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const celula = (valor: number, cor: string) => (
    <span className={valor > 0 ? cor : 'text-slate-300'}>{valor > 0 ? formatCurrency(valor) : '-'}</span>
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-800">Comparativo de Cenários de Leilão</h2>
          <div className="flex items-center gap-2 no-print">
            <button onClick={handleExportXlsx} disabled={selectedPrevisaoIds.size === 0} className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 shadow-sm transition-colors disabled:opacity-50">
              <Download size={18} /> Exportar Excel
            </button>
            <button onClick={() => window.print()} className="flex items-center gap-2 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 shadow-sm transition-colors">
              <Printer size={18} /> Imprimir
            </button>
          </div>
        </div>
        <p className="text-slate-500 text-sm">Analise os resultados financeiros de múltiplos cenários lado a lado — e o que cada leilão gastou de verdade.</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 sticky top-0 z-20 space-y-3">
        <div>
          <label className="text-sm font-medium text-slate-500 mb-2 block">Selecione os cenários para comparar</label>
          <MultiSelectFilter
            options={selectOptions}
            selectedIds={selectedPrevisaoIds}
            onSelectionChange={setSelectedPrevisaoIds}
            label="Cenário"
            className="w-full max-w-2xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm no-print">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="h-4 w-4 rounded" checked={mostrarRealizado} onChange={e => setMostrarRealizado(e.target.checked)} />
            <span className="font-semibold text-slate-700">Mostrar realizado do leilão</span>
          </label>
          <label className={`flex items-center gap-2 cursor-pointer ${mostrarRealizado ? '' : 'opacity-40 pointer-events-none'}`}>
            <input type="checkbox" className="h-4 w-4 rounded" checked={incluirPendentes} onChange={e => setIncluirPendentes(e.target.checked)} />
            <span className="text-slate-600">Incluir lançamentos pendentes</span>
          </label>
        </div>
        {mostrarRealizado && (
          <p className="text-xs text-slate-500">
            O realizado soma os lançamentos do leilão do cenário, <strong>inclusive as despesas repartidas dentro de um
            lançamento</strong> — cada fatia conta no seu próprio leilão. Rejeitados ficam de fora
            {incluirPendentes ? '; pendentes entram.' : '; só entram os aprovados.'}
          </p>
        )}
      </div>

      {selectedPrevisaoIds.size === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-100 shadow-sm">
          <BarChart3 size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-4 text-lg font-semibold text-slate-700">Nenhum Cenário Selecionado</h3>
          <p className="mt-1 text-slate-500">Escolha um ou mais cenários no seletor acima para iniciar a comparação.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-x-auto">
          <table className="w-full text-sm min-w-[1000px]">
            <thead className="bg-slate-50 text-slate-500 font-medium">
              <tr>
                <th className="sticky left-0 bg-slate-100 z-10 px-4 py-3 text-left w-60 shadow-md">Rubrica</th>
                <th className="sticky left-60 bg-slate-100 z-10 px-4 py-3 text-left w-48 shadow-md">Fornecedor</th>
                {processedData.selectedPrevisoes.map(previsao => (
                  <React.Fragment key={previsao.id}>
                    <th className="px-4 py-3 text-right min-w-[140px]">
                      {previsao.nome_cenario}
                      <div className="text-[11px] font-normal text-slate-400 uppercase tracking-wide">Previsto</div>
                    </th>
                    {mostrarRealizado && (
                      <th className="px-4 py-3 text-right min-w-[140px] bg-slate-100/70">
                        <span className="truncate block max-w-[180px] ml-auto">{leilaoMap.get(previsao.leilao_id) || '—'}</span>
                        <div className="text-[11px] font-normal text-slate-400 uppercase tracking-wide">Realizado</div>
                      </th>
                    )}
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {processedData.receitaRows.map(row => (
                <tr key={row.catId} className="hover:bg-sky-50/50">
                  <td className="sticky left-0 bg-white hover:bg-sky-50/50 px-4 py-2 font-medium text-slate-800">{row.rubrica}</td>
                  <td className="sticky left-60 bg-white hover:bg-sky-50/50 px-4 py-2"></td>
                  {processedData.selectedPrevisoes.map(previsao => (
                    <React.Fragment key={previsao.id}>
                      <td className="px-4 py-2 text-right">{celula(previsto(previsao.id)?.receitas.get(row.catId) || 0, 'text-green-700')}</td>
                      {mostrarRealizado && (
                        <td className="px-4 py-2 text-right bg-slate-50/60">{celula(realizado(previsao.id)?.receitas.get(row.catId) || 0, 'text-green-800 font-semibold')}</td>
                      )}
                    </React.Fragment>
                  ))}
                </tr>
              ))}
              <tr className="bg-slate-100 font-medium">
                <td colSpan={2} className="sticky left-0 bg-slate-100 px-4 py-2 text-slate-800">TOTAL RECEITAS</td>
                {processedData.selectedPrevisoes.map(previsao => (
                  <React.Fragment key={previsao.id}>
                    <td className="px-4 py-2 text-right font-bold text-green-800">{formatCurrency(previsto(previsao.id)?.totals.receitas || 0)}</td>
                    {mostrarRealizado && (
                      <td className="px-4 py-2 text-right font-bold text-green-900 bg-slate-200/70">{formatCurrency(realizado(previsao.id)?.totals.receitas || 0)}</td>
                    )}
                  </React.Fragment>
                ))}
              </tr>

              {processedData.despesaRows.map(row => {
                const key = chaveDespesa(row.catId, row.fornecedor);
                return (
                  <tr key={key} className="hover:bg-sky-50/50">
                    <td className="sticky left-0 bg-white hover:bg-sky-50/50 px-4 py-2 text-slate-600">{row.rubrica}</td>
                    <td className="sticky left-60 bg-white hover:bg-sky-50/50 px-4 py-2 text-slate-500">{row.fornecedor && row.fornecedor !== 'N/A' ? row.fornecedor : ''}</td>
                    {processedData.selectedPrevisoes.map(previsao => (
                      <React.Fragment key={previsao.id}>
                        <td className="px-4 py-2 text-right">{celula(previsto(previsao.id)?.despesas.get(key) || 0, 'text-red-700')}</td>
                        {mostrarRealizado && (
                          <td className="px-4 py-2 text-right bg-slate-50/60">{celula(realizado(previsao.id)?.despesas.get(key) || 0, 'text-red-800 font-semibold')}</td>
                        )}
                      </React.Fragment>
                    ))}
                  </tr>
                );
              })}
              <tr className="bg-slate-100 font-medium">
                <td colSpan={2} className="sticky left-0 bg-slate-100 px-4 py-2 text-slate-800">TOTAL DESPESAS</td>
                {processedData.selectedPrevisoes.map(previsao => (
                  <React.Fragment key={previsao.id}>
                    <td className="px-4 py-2 text-right font-bold text-red-800">{formatCurrency(previsto(previsao.id)?.totals.despesas || 0)}</td>
                    {mostrarRealizado && (
                      <td className="px-4 py-2 text-right font-bold text-red-900 bg-slate-200/70">{formatCurrency(realizado(previsao.id)?.totals.despesas || 0)}</td>
                    )}
                  </React.Fragment>
                ))}
              </tr>
            </tbody>
            <tfoot>
              <tr className="bg-slate-800 text-white font-black text-base">
                <td colSpan={2} className="sticky left-0 bg-slate-800 px-4 py-4">RESULTADO DO CENÁRIO</td>
                {processedData.selectedPrevisoes.map(previsao => {
                  const totalPrevisto = previsto(previsao.id)?.totals.resultado || 0;
                  const totalRealizado = realizado(previsao.id)?.totals.resultado || 0;
                  return (
                    <React.Fragment key={previsao.id}>
                      <td className={`px-4 py-4 text-right ${totalPrevisto >= 0 ? 'text-green-300' : 'text-red-300'}`}>{formatCurrency(totalPrevisto)}</td>
                      {mostrarRealizado && (
                        <td className={`px-4 py-4 text-right bg-slate-900 ${totalRealizado >= 0 ? 'text-green-300' : 'text-red-300'}`}>{formatCurrency(totalRealizado)}</td>
                      )}
                    </React.Fragment>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};

export default AuctionComparison;
