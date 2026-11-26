import React, { useState, useEffect, useMemo } from 'react';
import { Lancamento, User, Banco, Categoria, Leilao, Unidade } from '../types';
import { formatCurrency, parseDate } from '../utils/format';
import { X, Loader, Plus, Save, Trash2, Copy, Check } from 'lucide-react';
import { supabase } from '../supabaseClient';
import SearchableSelect from './SearchableSelect';
import {
  TipoPagamento, TIPOS_PAGAMENTO, TIPO_PADRAO, DICA_POR_TIPO, ehTipoPagamento,
  limparEntrada, problemaDoPagamento, rotuloDoPagamento, formatarParaTela,
} from '../utils/pagamento';

type Installment = {
  id: string;
  vencimento: string;
  competencia: string;
  valor: number; // in cents
  pagamento_codigo?: string; // cada parcela tem a sua cobrança
};

type SplitItem = {
  id: string;
  categoria_id: string;
  valor: number; // in cents
  leilao_id?: string | null;
  fornecedor?: string;
};

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Partial<Lancamento> | null;
  setTransactions: React.Dispatch<React.SetStateAction<Lancamento[]>>;
  user: User;
  bancos: Banco[];
  categories: Categoria[];
  leiloes: Leilao[];
  unidades: Unidade[];
}

const FormField: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={className}>
    <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">{label}</label>
    {children}
  </div>
);

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  transaction,
  setTransactions,
  user,
  bancos,
  categories,
  leiloes,
  unidades,
}) => {
  const [formData, setFormData] = useState<Partial<Lancamento>>(transaction || {});
  const [modalLoading, setModalLoading] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  // Tipo é do lançamento inteiro: as parcelas do mesmo carnê vêm todas do
  // mesmo jeito. Lançamento antigo sem tipo cai em boleto, que é o que era.
  const tipoPagamento: TipoPagamento = ehTipoPagamento(formData.pagamento_tipo) ? formData.pagamento_tipo : TIPO_PADRAO;
  
  // Installment State
  const [isInstallments, setIsInstallments] = useState(false);
  const [installmentsCount, setInstallmentsCount] = useState(2);
  const [competenceMode, setCompetenceMode] = useState<'fixed' | 'monthly'>('fixed');
  const [valueDistribution, setValueDistribution] = useState<'divide' | 'repeat'>('divide');
  const [installments, setInstallments] = useState<Installment[]>([]);
  
  // Split Revenue State
  const [isSplit, setIsSplit] = useState(false);
  const [splitItems, setSplitItems] = useState<SplitItem[]>([{ id: crypto.randomUUID(), categoria_id: '', valor: 0, leilao_id: null, fornecedor: '' }]);

  const isEditing = useMemo(() => !!transaction?.id, [transaction]);

  const sortedLeiloes = useMemo(() => {
    return [...leiloes].sort((a, b) => parseDate(b.data).getTime() - parseDate(a.data).getTime());
  }, [leiloes]);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const initialData = isEditing ? { ...transaction } : {
      descricao: '',
      valor: 0,
      status: 'pendente',
      data_pagamento: today,
      data_competencia: today,
      fornecedor: '',
      banco_id: '',
      categoria_id: '',
      tipo: 'despesa', // Default to despesa
      ...transaction,
    };
    setFormData(initialData);

    if (isEditing) {
      setIsInstallments(false);
      if (transaction?.split_revenue && transaction.split_revenue.length > 0) {
        setIsSplit(true);
        setSplitItems(transaction.split_revenue.map(item => ({
          id: crypto.randomUUID(),
          categoria_id: item.categoria_id,
          valor: item.valor,
          leilao_id: item.leilao_id ?? null,
          fornecedor: item.fornecedor ?? '',
        })));
      } else {
        setIsSplit(false);
        setSplitItems([{ id: crypto.randomUUID(), categoria_id: '', valor: 0, leilao_id: null, fornecedor: '' }]);
      }
    } else {
        // Reset state for new transactions
        setIsInstallments(false);
        setInstallmentsCount(2);
        setCompetenceMode('fixed');
        setValueDistribution('divide');
        setIsSplit(false);
        setSplitItems([{ id: crypto.randomUUID(), categoria_id: '', valor: 0, leilao_id: null, fornecedor: '' }]);
    }
  }, [transaction, isEditing, isOpen]);

  useEffect(() => {
    if (formData.leilao_id) {
      const selectedLeilao = leiloes.find(l => l.id === formData.leilao_id);
      if (selectedLeilao) {
        setFormData(prev => ({ ...prev, data_competencia: selectedLeilao.data }));
      }
    }
  }, [formData.leilao_id, leiloes]);
  
  // Recalculate installments preview
  useEffect(() => {
    if (!isInstallments || isEditing) {
      setInstallments([]);
      return;
    };

    const newInstallments: Installment[] = [];
    const totalValue = Math.round((formData.valor || 0) * 100);
    const baseVencimento = parseDate(formData.data_pagamento || '');
    const baseCompetencia = parseDate(formData.data_competencia || '');
    
    if (isNaN(baseVencimento.getTime()) || isNaN(baseCompetencia.getTime())) return;

    let valuePerItem = 0;
    if (installmentsCount > 0) {
      valuePerItem = valueDistribution === 'divide' ? Math.floor(totalValue / installmentsCount) : totalValue;
    }
    let remainder = valueDistribution === 'divide' ? totalValue - (valuePerItem * installmentsCount) : 0;

    for (let i = 0; i < installmentsCount; i++) {
      const vencimento = new Date(baseVencimento);
      vencimento.setMonth(vencimento.getMonth() + i);

      const competencia = new Date(baseCompetencia);
      if (competenceMode === 'monthly') {
        competencia.setMonth(competencia.getMonth() + i);
      }
      
      const currentItemValue = valuePerItem + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder--;

      newInstallments.push({
        id: crypto.randomUUID(),
        vencimento: vencimento.toISOString().split('T')[0],
        competencia: competencia.toISOString().split('T')[0],
        valor: currentItemValue,
      });
    }
    // Mexer no valor ou nas datas recalcula a prévia inteira; os códigos já
    // digitados têm de sobreviver a isso. A 1ª parcela herda o que tenha sido
    // digitado antes de marcar o parcelamento.
    setInstallments(prev => newInstallments.map((inst, i) => ({
      ...inst,
      pagamento_codigo: prev[i]?.pagamento_codigo ?? (i === 0 ? (formData.pagamento_codigo || '') : ''),
    })));
  }, [formData.valor, formData.data_pagamento, formData.data_competencia, formData.pagamento_codigo, installmentsCount, competenceMode, valueDistribution, isInstallments, isEditing]);
  
  const handleFormChange = (field: keyof Lancamento, value: unknown) => {
    setFormData(prev => {
      const newFormData = { ...prev, [field]: value };
      if (field === 'tipo') {
        // A rubrica continua válida nos dois tipos: rubricas de receita usadas em
        // despesa (devolução, estorno) entram como redutoras no DRE, e vice-versa.
        setSplitItems([{ id: crypto.randomUUID(), categoria_id: '', valor: 0, leilao_id: null, fornecedor: '' }]);
      }
      return newFormData;
    });
  };

  const handleInstallmentChange = (id: string, field: keyof Installment, value: unknown) => {
    setInstallments(prev => prev.map(inst => inst.id === id ? { ...inst, [field]: value } : inst));
  }
  
  const handleSplitItemChange = (id: string, field: keyof SplitItem, value: unknown) => {
    setSplitItems(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const addSplitItem = () => {
    setSplitItems(prev => [...prev, { id: crypto.randomUUID(), categoria_id: '', valor: 0, leilao_id: null, fornecedor: '' }]);
  };
  
  const removeSplitItem = (id: string) => {
    setSplitItems(prev => prev.filter(item => item.id !== id));
  };
  
  const totalDividido = useMemo(() => splitItems.reduce((acc, item) => acc + item.valor, 0), [splitItems]);
  const restanteADividir = useMemo(() => Math.round((formData.valor || 0) * 100) - totalDividido, [formData.valor, totalDividido]);
  
  // Todas as rubricas ficam disponíveis nos dois tipos, mas separadas em dois grupos:
  // as usuais para o tipo escolhido e as do tipo oposto (devolução, estorno, ressarcimento),
  // que entram com sinal invertido dentro do próprio bloco do DRE.
  const categoryGroups = useMemo(() => {
    const isUsual = (c: Categoria) => formData.tipo === 'receita'
      ? (c.classificacao === 'RECEITA' || c.classificacao === 'NAO_OPERACIONAL')
      : c.classificacao !== 'RECEITA';
    return {
      usuais: categories.filter(isUsual),
      ajustes: categories.filter(c => !isUsual(c)),
    };
  }, [categories, formData.tipo]);

  const renderCategoryOptions = () => (
    <>
      <option value="">Selecione a rubrica...</option>
      {categoryGroups.usuais.map(c => <option key={c.id} value={c.id}>{c.codigo} - {c.rubrica}</option>)}
      {categoryGroups.ajustes.length > 0 && (
        <optgroup label={formData.tipo === 'despesa' ? 'Ajustes / Estornos (rubricas de receita)' : 'Ajustes / Estornos (rubricas de despesa)'}>
          {categoryGroups.ajustes.map(c => <option key={c.id} value={c.id}>{c.codigo} - {c.rubrica}</option>)}
        </optgroup>
      )}
    </>
  );

  // Boleto é guardado só em dígito; PIX sem espaço; transferência como foi
  // escrito. A formatação é só para ler na tela.
  const codigoPagamento = useMemo(
    () => limparEntrada(tipoPagamento, formData.pagamento_codigo || ''),
    [tipoPagamento, formData.pagamento_codigo],
  );
  const problemaCodigo = useMemo(() => problemaDoPagamento(tipoPagamento, codigoPagamento), [tipoPagamento, codigoPagamento]);
  const dica = DICA_POR_TIPO[tipoPagamento];

  // Trocar o tipo não joga fora o que já foi digitado: só sai o que não serve
  // para o tipo novo (dígito a mais num boleto, espaço numa chave).
  const trocarTipoPagamento = (tipo: TipoPagamento) => {
    setFormData(prev => ({
      ...prev,
      pagamento_tipo: tipo,
      pagamento_codigo: limparEntrada(tipo, prev.pagamento_codigo || ''),
    }));
  };

  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(codigoPagamento);
      setCodigoCopiado(true);
      setTimeout(() => setCodigoCopiado(false), 2000);
    } catch {
      alert('Não foi possível copiar automaticamente. Selecione o número e copie à mão.');
    }
  };

  const handleSave = async () => {
    // --- Validation Start ---
    const requiredFields: (keyof Lancamento)[] = ['valor', 'data_pagamento', 'data_competencia', 'banco_id'];
    if (!isSplit) {
        requiredFields.push('categoria_id');
    }

    const missingFields = requiredFields.filter(field => {
      const value = formData[field];
      return value === null || value === undefined || value === '';
    });

    if (missingFields.length > 0) {
      alert(`Por favor, preencha os seguintes campos obrigatórios: ${missingFields.join(', ')}`);
      return;
    }

    if (isSplit) {
        if (restanteADividir !== 0) {
            alert('O valor total dividido por categoria/rubrica não corresponde ao valor total do lançamento.');
            return;
        }
        const missingSplitCategory = splitItems.some(item => !item.categoria_id || item.categoria_id === '');
        if (missingSplitCategory) {
            alert('Por favor, selecione uma rubrica para cada item da divisão.');
            return;
        }
    }
    // Só o boleto trava, porque formato errado o banco recusa. Em PIX e
    // transferência o aviso fica na tela e salvar é decisão de quem cadastrou.
    const parcelaTorta = isInstallments && tipoPagamento === 'boleto'
      ? installments.findIndex(i => i.pagamento_codigo && problemaDoPagamento('boleto', i.pagamento_codigo))
      : -1;
    if (parcelaTorta >= 0) {
      alert(`Parcela ${parcelaTorta + 1}: ${problemaDoPagamento('boleto', installments[parcelaTorta].pagamento_codigo || '')}\n\nConfira ou deixe em branco para cadastrar depois.`);
      return;
    }

    if (!isInstallments && tipoPagamento === 'boleto' && problemaCodigo) {
      alert(`${problemaCodigo}\n\nConfira, apague o campo ou troque o tipo de pagamento.`);
      return;
    }
    // --- Validation End ---

    setModalLoading(true);

    if (isEditing) {
        const dataToUpdate = {
            ...formData,
            valor: Math.round((formData.valor || 0) * 100),
            // Conciliado é prova de extrato, não consequência da aprovação:
            // editar a rubrica de um lançamento importado não pode desfazer o
            // que já bateu com o banco.
            conciliado: formData.status === 'aprovado' || !!transaction?.conciliado,
            // Quem abriu e salvou já conferiu a rubrica.
            ...(transaction?.ofx_revisar ? { ofx_revisar: false } : {}),
            // Classificou, sai da fila e segue pendente para quem aprova.
            ...(transaction?.classificar_por
              ? { classificar_por: null, classificado_em: new Date().toISOString() }
              : {}),
            categoria_id: isSplit && splitItems.length > 0 ? splitItems[0].categoria_id : formData.categoria_id,
            split_revenue: isSplit ? splitItems.map(i => ({ categoria_id: i.categoria_id, valor: Math.round(i.valor), leilao_id: i.leilao_id || null, fornecedor: i.fornecedor || '' })) : null,
            leilao_id: formData.leilao_id || null,
            unidade_id: formData.unidade_id || null,
            pagamento_tipo: codigoPagamento ? tipoPagamento : null,
            pagamento_codigo: codigoPagamento || null,
        };
        
        // Remove id and other fields that shouldn't be updated directly
        delete dataToUpdate.id;
        delete (dataToUpdate as Record<string, unknown>).created_at;
        delete (dataToUpdate as Record<string, unknown>).runningBalance;

        // Remove undefined properties before update
        Object.keys(dataToUpdate).forEach(key => {
            if ((dataToUpdate as Record<string, unknown>)[key] === undefined) {
                delete (dataToUpdate as Record<string, unknown>)[key];
            }
        });
        const { data, error } = await supabase
            .from('lancamentos')
            .update(dataToUpdate)
            .eq('id', formData.id!)
            .select()
            .single();

        if (error) {
            console.error(error);
            alert("Erro ao atualizar o lançamento.");
        } else {
            setTransactions(p => p.map(t => t.id === data.id ? data : t));
            onClose();
        }
    } else if (isInstallments && installments.length > 0) {
        const totalValue = Math.round((formData.valor || 0) * 100);
        const splitProportions = isSplit && totalValue > 0
            ? splitItems.map(item => ({
                categoria_id: item.categoria_id,
                leilao_id: item.leilao_id || null,
                fornecedor: item.fornecedor || '',
                proportion: item.valor / totalValue,
              }))
            : [];

        const lancamentosToInsert = installments.map((inst, index) => {
            let installmentSplitRevenue = null;
            if (isSplit) {
                installmentSplitRevenue = splitProportions.map(p => ({
                    categoria_id: p.categoria_id,
                    leilao_id: p.leilao_id,
                    fornecedor: p.fornecedor,
                    valor: Math.round(inst.valor * p.proportion),
                  }));
                
                const splitTotal = installmentSplitRevenue.reduce((acc, item) => acc + item.valor, 0);
                const remainder = inst.valor - splitTotal;
                if (remainder !== 0 && installmentSplitRevenue.length > 0) {
                    installmentSplitRevenue[installmentSplitRevenue.length - 1].valor += remainder;
                }
            }

            return {
                data_pagamento: inst.vencimento,
                data_competencia: inst.competencia,
                descricao: `${formData.descricao || ''} (${index + 1}/${installments.length})`.trim(),
                valor: inst.valor,
                tipo: formData.tipo,
                status: formData.status || 'pendente',
                conciliado: (formData.status || 'pendente') === 'aprovado',
                categoria_id: isSplit && splitItems.length > 0 ? splitItems[0].categoria_id : formData.categoria_id,
                banco_id: formData.banco_id,
                leilao_id: formData.leilao_id || undefined,
                fornecedor: formData.fornecedor,
                unidade_id: formData.unidade_id || user.unidade_id || undefined,
                created_by: user.id,
                split_revenue: installmentSplitRevenue,
                // Cada parcela tem o seu código; o que ficar em branco se
                // cadastra depois, abrindo a parcela.
                pagamento_tipo: inst.pagamento_codigo ? tipoPagamento : null,
                pagamento_codigo: inst.pagamento_codigo || null,
            };
        });

        const { data, error } = await supabase.from('lancamentos').insert(lancamentosToInsert).select();

        if (error) {
            console.error("Supabase Error:", JSON.stringify(error, null, 2));
            const friendlyMessage = `Erro ao salvar as parcelas.\n\nDetalhes: ${error.message}\nCódigo: ${error.code}`;
            alert(friendlyMessage);
        } else {
            setTransactions(p => [...p, ...data]);
            onClose();
        }

    } else {
        const dataToInsert = {
            data_pagamento: formData.data_pagamento,
            data_competencia: formData.data_competencia,
            descricao: formData.descricao || '',
            valor: Math.round((formData.valor || 0) * 100),
            tipo: formData.tipo,
            status: formData.status || 'pendente',
            conciliado: (formData.status || 'pendente') === 'aprovado',
            categoria_id: isSplit && splitItems.length > 0 ? splitItems[0].categoria_id : formData.categoria_id,
            banco_id: formData.banco_id,
            leilao_id: formData.leilao_id || undefined,
            fornecedor: formData.fornecedor,
            unidade_id: formData.unidade_id || user.unidade_id || undefined,
            created_by: user.id,
            split_revenue: isSplit ? splitItems.map(i => ({ categoria_id: i.categoria_id, valor: Math.round(i.valor), leilao_id: i.leilao_id || null, fornecedor: i.fornecedor || '' })) : null,
            pagamento_tipo: codigoPagamento ? tipoPagamento : null,
            pagamento_codigo: codigoPagamento || null,
        };

        // Remove null/undefined properties before insert
        Object.keys(dataToInsert).forEach(key => {
            if (dataToInsert[key as keyof typeof dataToInsert] === undefined) {
                delete dataToInsert[key as keyof typeof dataToInsert];
            }
        });

        const { data, error } = await supabase.from('lancamentos').insert(dataToInsert).select().single();
        if (error) {
            console.error("Supabase Error:", JSON.stringify(error, null, 2));
            const friendlyMessage = `Erro ao salvar o lançamento.\n\nDetalhes: ${error.message}\nCódigo: ${error.code}`;
            alert(friendlyMessage);
        }
        else { setTransactions(p => [...p, data]); onClose();}
    }

    setModalLoading(false);
  };
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-slate-100 flex justify-between items-center"><h3 className="font-bold text-lg text-slate-800">{isEditing ? 'Editar' : 'Novo'} Lançamento</h3><button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-full text-slate-500"><X size={20} /></button></div>

        {isEditing && transaction?.classificar_por && (
          <div className="mx-6 mt-4 text-sm bg-violet-50 border border-violet-200 text-violet-900 rounded-lg px-3 py-2">
            <strong>Esperando classificação.</strong> Escolha a rubrica — o centro de custo vem com ela. Ao salvar,
            esta despesa sai da fila e segue pendente para aprovação.
          </div>
        )}
        {isEditing && (transaction?.ofx_importado_em || transaction?.ofx_memo) && (
          <div className="mx-6 mt-4 text-sm bg-sky-50 border border-sky-200 text-sky-900 rounded-lg px-3 py-2">
            <strong>Veio do extrato.</strong>{' '}
            {transaction?.ofx_arquivo ? `${transaction.ofx_arquivo} · ` : ''}
            {transaction?.ofx_importado_em
              ? `importado em ${new Date(transaction.ofx_importado_em).toLocaleDateString('pt-BR')}`
              : 'importação anterior'}
            {transaction?.conciliado && ' · já conciliado com o banco'}
            {transaction?.status === 'pendente' && ' · falta aprovar'}
            {transaction?.ofx_memo && (
              <div className="text-xs text-sky-800/80 mt-0.5">Texto do banco: {transaction.ofx_memo}</div>
            )}
            {transaction?.ofx_revisar && (
              <div className="text-xs text-amber-900 bg-amber-100 border border-amber-200 rounded px-2 py-1 mt-1">
                A rubrica foi deduzida{transaction.ofx_motivo ? ` (${transaction.ofx_motivo})` : ''} — confira e reparta se precisar.
              </div>
            )}
          </div>
        )}
        
        <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 overflow-y-auto">
          {/* Tipo de Lançamento */}
          <div className="md:col-span-2">
            <FormField label="Tipo de Lançamento">
                <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-lg max-w-sm">
                    <button 
                        onClick={() => handleFormChange('tipo', 'despesa')}
                        className={`flex-1 text-center px-4 py-2 text-sm font-semibold rounded-md transition-all ${formData.tipo === 'despesa' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-600'}`}
                    >
                        Despesa
                    </button>
                    <button 
                        onClick={() => handleFormChange('tipo', 'receita')}
                        className={`flex-1 text-center px-4 py-2 text-sm font-semibold rounded-md transition-all ${formData.tipo === 'receita' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-600'}`}
                    >
                        Receita
                    </button>
                </div>
            </FormField>
          </div>

          {/* Coluna Esquerda */}
          <div className="space-y-4">
            <FormField label="Descrição"><input type="text" placeholder="Ex: Venda de Consultoria" className="w-full border border-slate-300 rounded-lg p-2" value={formData.descricao} onChange={e => handleFormChange('descricao', e.target.value)}/></FormField>
            <div className="grid grid-cols-2 gap-4">
                <FormField label="Valor (R$)"><input type="number" step="0.01" className={`w-full border border-slate-300 rounded-lg p-2 font-semibold ${formData.tipo === 'receita' ? 'text-green-700' : 'text-red-700'}`} value={formData.valor ?? ''} onChange={e => handleFormChange('valor', e.target.value === '' ? undefined : parseFloat(e.target.value))}/></FormField>
                <FormField label="Status"><select className="w-full border border-slate-300 rounded-lg p-2 bg-white" value={formData.status} onChange={e => handleFormChange('status', e.target.value)}><option value="pendente">Pendente</option><option value="aprovado">Aprovado</option><option value="rejeitado">Rejeitado</option></select></FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <FormField label="Vencimento"><input type="date" className="w-full border border-slate-300 rounded-lg p-2" value={formData.data_pagamento} onChange={e => handleFormChange('data_pagamento', e.target.value)}/></FormField>
                <FormField label="Competência"><input type="date" className="w-full border border-slate-300 rounded-lg p-2 disabled:bg-slate-100" value={formData.data_competencia} onChange={e => handleFormChange('data_competencia', e.target.value)} disabled={!!formData.leilao_id}/></FormField>
            </div>
            <FormField label="Cliente / Fornecedor (Opcional)">
                <input
                    type="text"
                    placeholder="Vincular a um cliente ou fornecedor..."
                    className="w-full border border-slate-300 rounded-lg p-2"
                    value={formData.fornecedor || ''}
                    onChange={e => handleFormChange('fornecedor', e.target.value)}
                />
            </FormField>
            {/* A cobrança chega na mão de quem cadastra a conta e falta para
                quem paga. Guardada aqui, na hora de pagar basta copiar. Nem
                toda conta tem código de barras — guia do FGTS e muita conta só
                vêm com chave PIX ou QR Code —, então o tipo é escolhido aqui e
                o campo muda com ele. Em parcelamento cada parcela tem a sua, e
                o campo passa para a prévia: um lugar só por vez, para não ter
                dúvida de onde o código foi. */}
            <div className="md:col-span-2">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-slate-500">Como pagar (Opcional)</span>
                    <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden bg-white">
                        {TIPOS_PAGAMENTO.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => trocarTipoPagamento(t.id)}
                                className={`px-3 py-1.5 text-xs font-semibold transition-colors border-r border-slate-200 last:border-r-0 ${
                                    tipoPagamento === t.id
                                        ? 'bg-sky-600 text-white'
                                        : 'bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {t.rotulo}
                            </button>
                        ))}
                    </div>
                </div>
                {isInstallments && !isEditing ? (
                <div className="text-xs bg-slate-50 border border-slate-200 text-slate-600 rounded-lg px-3 py-2">
                    Em lançamento parcelado, o código de cada parcela vai na coluna
                    <span className="font-semibold"> Como pagar</span> da prévia, aqui embaixo — todas como
                    <span className="font-semibold"> {TIPOS_PAGAMENTO.find(t => t.id === tipoPagamento)?.rotulo.toLowerCase()}</span>.
                    Pode deixar em branco e cadastrar depois, abrindo a parcela.
                </div>
                ) : (
                <>
                <div className="flex gap-2">
                    {tipoPagamento === 'transferencia' ? (
                    <textarea
                        rows={3}
                        placeholder={dica.placeholder}
                        className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                        value={codigoPagamento}
                        onChange={e => handleFormChange('pagamento_codigo', limparEntrada('transferencia', e.target.value))}
                    />
                    ) : (
                    <input
                        type="text"
                        inputMode={tipoPagamento === 'boleto' ? 'numeric' : 'text'}
                        placeholder={dica.placeholder}
                        className={`w-full border rounded-lg p-2 font-mono text-sm ${problemaCodigo ? 'border-amber-400 bg-amber-50' : 'border-slate-300'}`}
                        value={formatarParaTela(tipoPagamento, codigoPagamento)}
                        onChange={e => handleFormChange('pagamento_codigo', limparEntrada(tipoPagamento, e.target.value))}
                    />
                    )}
                    <button
                        type="button"
                        title="Copiar para pagar"
                        disabled={!codigoPagamento}
                        onClick={copiarCodigo}
                        className="px-3 border border-slate-300 rounded-lg bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 self-start py-2"
                    >
                        {codigoCopiado ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
                    </button>
                </div>
                {problemaCodigo ? (
                    <p className="text-xs text-amber-700 mt-1.5">{problemaCodigo}</p>
                ) : (
                    <p className="text-xs text-slate-500 mt-1.5">
                        {codigoPagamento
                            ? `${rotuloDoPagamento(tipoPagamento, codigoPagamento)} · quem for pagar copia daqui`
                            : dica.ajuda}
                    </p>
                )}
                </>
                )}
            </div>
             <FormField label="Conta / Banco">
                <select className="w-full border border-slate-300 rounded-lg p-2 bg-white" value={formData.banco_id} onChange={e => handleFormChange('banco_id', e.target.value)}><option value="">Selecionar conta...</option>{bancos.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</select>
            </FormField>
            <FormField label="Unidade">
                <select 
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white" 
                    value={formData.unidade_id || ''} 
                    onChange={e => handleFormChange('unidade_id', e.target.value)}
                >
                    <option value="">Selecionar unidade...</option>
                    {unidades.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                </select>
            </FormField>
            <FormField label="Vincular ao Leilão (Opcional)">
                <SearchableSelect
                    options={sortedLeiloes}
                    value={formData.leilao_id}
                    onChange={id => handleFormChange('leilao_id', id)}
                    placeholder="Nenhum"
                />
            </FormField>
          </div>

          {/* Coluna Direita */}
          <div className="space-y-4">
            {!isSplit && (
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/80">
                  <FormField label="Categorização">
                      <div className="flex gap-2">
                          <select className="w-full border border-slate-300 rounded-lg p-2 bg-white flex-1" value={formData.categoria_id} onChange={e => handleFormChange('categoria_id', e.target.value)}>{renderCategoryOptions()}</select>
                          <button className="p-2 border border-slate-300 rounded-lg bg-white hover:bg-slate-100"><Plus size={20}/></button>
                      </div>
                      {/* O centro de custo não se escolhe: ele vem da rubrica. Mostrar
                          aqui evita abrir o cadastro para conferir em qual centro caiu. */}
                      <p className="text-xs text-slate-500 mt-1.5">
                        Centro de custo:{' '}
                        <span className="font-semibold text-slate-700">
                          {categories.find(c => c.id === formData.categoria_id)?.centro || '—'}
                        </span>
                      </p>
                  </FormField>
              </div>
            )}

            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/80">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="h-4 w-4 rounded" checked={isSplit} onChange={e => {
                    setIsSplit(e.target.checked);
                    if (e.target.checked) {
                        handleFormChange('categoria_id', '');
                    }
                }}/> <span className="font-semibold text-slate-700">Dividir por Categoria/Rubrica</span></label>
                {isSplit && (
                    <div className="mt-4 space-y-2 animate-fade-in">
                        {splitItems.map((item, idx) => (
                            <div key={item.id} className="border border-slate-200 rounded-lg p-2 bg-white space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-500">Repartição {idx + 1}</span>
                                    <button onClick={() => removeSplitItem(item.id)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={14}/></button>
                                </div>
                                <div className="grid grid-cols-[1fr_120px] gap-2 items-center">
                                    <select className="w-full border border-slate-300 rounded-lg p-2 bg-white text-sm" value={item.categoria_id} onChange={e => handleSplitItemChange(item.id, 'categoria_id', e.target.value)}>{renderCategoryOptions()}</select>
                                    <input type="number" placeholder="R$" className={`w-full border border-slate-300 rounded-lg p-2 text-sm text-right font-semibold ${formData.tipo === 'receita' ? 'text-green-700' : 'text-red-700'}`} value={item.valor / 100} onChange={e => handleSplitItemChange(item.id, 'valor', Math.round(parseFloat(e.target.value)*100))}/>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <SearchableSelect
                                        options={sortedLeiloes}
                                        value={item.leilao_id}
                                        onChange={id => handleSplitItemChange(item.id, 'leilao_id', id)}
                                        placeholder="Leilão (opcional)"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Fornecedor (opcional)"
                                        className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                                        value={item.fornecedor || ''}
                                        onChange={e => handleSplitItemChange(item.id, 'fornecedor', e.target.value)}
                                    />
                                </div>
                            </div>
                        ))}
                        <button onClick={addSplitItem} className="text-sm font-medium text-brand-800 hover:text-brand-900 mt-2">+ Adicionar Divisão</button>
                        <div className="text-right text-xs mt-2 pt-2 border-t border-slate-200">
                            <p>Total do Lançamento: <span className="font-bold">{formatCurrency(formData.valor ? formData.valor*100 : 0)}</span></p>
                            <p>Total Dividido: <span className="font-bold">{formatCurrency(totalDividido)}</span></p>
                            <p className={`font-bold ${restanteADividir === 0 ? 'text-green-600' : 'text-red-600'}`}>Restante a dividir: {formatCurrency(restanteADividir)}</p>
                        </div>
                    </div>
                )}
            </div>
          </div>
          
          {/* Parcelamento - Full width */}
          {!isEditing && (
            <div className="md:col-span-2 space-y-4">
                 <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/80">
                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="h-4 w-4 rounded" checked={isInstallments} onChange={e => setIsInstallments(e.target.checked)}/> <span className="font-semibold text-slate-700">Parcelamento / Recorrência</span></label>
                    {isInstallments && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in">
                        <FormField label="Nº de Parcelas"><input type="number" min="2" className="w-full border border-slate-300 rounded-lg p-2" value={installmentsCount} onChange={e => setInstallmentsCount(parseInt(e.target.value))} /></FormField>
                        <FormField label="Competência"><select className="w-full border border-slate-300 rounded-lg p-2 bg-white" value={competenceMode} onChange={e => setCompetenceMode(e.target.value as 'fixed' | 'monthly')}><option value="fixed">Fixa</option><option value="monthly">Mensal</option></select></FormField>
                        <FormField label="Distribuição do Valor"><select className="w-full border border-slate-300 rounded-lg p-2 bg-white" value={valueDistribution} onChange={e => setValueDistribution(e.target.value as 'divide' | 'repeat')}><option value="divide">Dividir valor total</option><option value="repeat">Repetir valor</option></select></FormField>
                    </div>
                    )}
                 </div>
                 {isInstallments && installments.length > 0 && (
                     <div className="bg-sky-50/50 p-4 rounded-lg border border-sky-200/80 md:col-span-2">
                        <h4 className="font-semibold text-sky-800 text-sm mb-1">Prévia das Parcelas (Editável)</h4>
                        <p className="text-xs text-sky-800/80 mb-2">
                            Tem o código de todas as parcelas? Cole cada um na sua linha. Se a cobrança chega mês a mês, deixe
                            em branco — depois abra a parcela em Lançamentos e cole lá.
                        </p>
                        <div className="max-h-48 overflow-y-auto">
                        <table className="w-full text-sm">
                            <thead><tr className="text-left text-sky-700 font-medium">
                                <th className="p-1 w-8">#</th><th className="p-1">Vencimento</th><th className="p-1">Competência</th><th className="p-1 text-right">Valor</th><th className="p-1">Como pagar · {TIPOS_PAGAMENTO.find(t => t.id === tipoPagamento)?.curto} (opcional)</th>
                            </tr></thead>
                            <tbody>{installments.map((inst, i) => (
                                <tr key={inst.id}>
                                    <td className="p-1 text-slate-500">{i+1})</td>
                                    <td className="p-1"><input type="date" value={inst.vencimento} onChange={e => handleInstallmentChange(inst.id, 'vencimento', e.target.value)} className="w-full border border-slate-300 rounded p-1 bg-white" /></td>
                                    <td className="p-1"><input type="date" value={inst.competencia} onChange={e => handleInstallmentChange(inst.id, 'competencia', e.target.value)} className="w-full border border-slate-300 rounded p-1 bg-white" /></td>
                                    <td className="p-1"><input type="number" value={inst.valor/100} onChange={e => handleInstallmentChange(inst.id, 'valor', Math.round(parseFloat(e.target.value)*100))} className="w-full border border-slate-300 rounded p-1 bg-white text-right" /></td>
                                    <td className="p-1">
                                        <input
                                            type="text"
                                            inputMode={tipoPagamento === 'boleto' ? 'numeric' : 'text'}
                                            placeholder={dica.placeholder}
                                            title={problemaDoPagamento(tipoPagamento, inst.pagamento_codigo || '') || 'Como pagar esta parcela'}
                                            value={inst.pagamento_codigo || ''}
                                            onChange={e => handleInstallmentChange(inst.id, 'pagamento_codigo', limparEntrada(tipoPagamento, e.target.value))}
                                            className={`w-full border rounded p-1 bg-white font-mono text-xs min-w-[18rem] ${problemaDoPagamento(tipoPagamento, inst.pagamento_codigo || '') ? 'border-amber-400 bg-amber-50' : 'border-slate-300'}`}
                                        />
                                    </td>
                                </tr>
                            ))}</tbody>
                        </table>
                        </div>
                     </div>
                 )}
            </div>
          )}
        </div>
        
        <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/70">
          <button onClick={onClose} className="px-5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50">Cancelar</button>
          <button onClick={handleSave} disabled={modalLoading} className="px-5 py-2.5 bg-brand-800 text-white rounded-lg text-sm font-bold hover:bg-brand-900 disabled:bg-brand-700 disabled:opacity-70 flex items-center justify-center min-w-[140px]">
            {modalLoading ? <><Loader size={18} className="animate-spin"/> Salvando...</> : <><Save size={16}/> Salvar Lançamento</>}
          </button>
        </div>
      </div>
    </div>
  );
};