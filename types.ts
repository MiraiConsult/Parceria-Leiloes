import { TipoPagamento } from './utils/pagamento';
import { Json } from "./types/supabase";

export type Role = 'admin' | 'colaborador';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  unidade_id?: string;
  permissions?: string[];
}

export interface Unidade {
  id: string;
  nome: string;
}

export interface Fornecedor {
  id: string;
  nome: string;
  cnpj?: string;
}

export interface LeilaoCategoria {
  id: string;
  nome: string;
}

export interface Banco {
  id: string;
  nome: string;
  codigo: string;
  saldo_inicial: number; // in cents
  saldo_inicial_data?: string; // ISO date string (YYYY-MM-DD) - date of the initial balance
}

// New Interface for "Centro" (Column B of PDF)
export interface CentroCusto {
  id: string;
  nome: string;
}

export interface Categoria {
  id: string;
  codigo: string;
  rubrica: string;
  centro: string; // Refers to CentroCusto.nome (keeping string for easier display, or could be ID)
  classificacao: 'RECEITA' | 'CUSTO_VARIAVEL' | 'DESPESA_FIXA' | 'NAO_OPERACIONAL'; // Behavioral mapping for DRE
}

export interface Leilao {
  id: string;
  nome: string;
  data: string;
  categoria_id: string;
  unidade_id: string;
  receita_evento?: number | null;
  comissao_prevista?: number | null;
}

export interface Lancamento {
  id: string;
  data_pagamento: string;
  data_competencia: string;
  descricao: string;
  valor: number;
  tipo: 'receita' | 'despesa';
  status: 'pendente' | 'aprovado' | 'rejeitado';
  motivo_rejeicao?: string;
  conciliado: boolean;
  categoria_id: string;
  banco_id: string;
  leilao_id?: string;
  fornecedor: string;
  fornecedor_id?: string;
  unidade_id?: string;
  created_by?: string;
  created_at?: string;
  approved_by?: string;
  sort_order?: number | null;
  split_revenue?: Json | null;
  // Origem no extrato, preenchida pela importação de OFX. Guardar o FITID
  // impede reimportar a mesma transação; guardar o memo faz a próxima
  // importação aprender a rubrica com esta.
  ofx_fitid?: string | null;
  ofx_memo?: string | null;
  // Rastro da importação: de qual arquivo veio, quando subiu, se a rubrica
  // ainda precisa de conferência e por que ela foi escolhida.
  ofx_arquivo?: string | null;
  ofx_importado_em?: string | null;
  ofx_revisar?: boolean | null;
  ofx_motivo?: string | null;
  // Fila de classificação: enquanto preenchido, este lançamento espera que
  // essa pessoa diga a rubrica e o centro de custo.
  classificar_por?: string | null;
  classificado_em?: string | null;
  // Como pagar: boleto (só dígitos, 44/47/48), chave ou copia e cola do PIX,
  // ou os dados da conta para transferência. Quem cadastra tem a cobrança na
  // mão; quem paga, não. Sem tipo o banco recusa o código.
  pagamento_tipo?: TipoPagamento | null;
  pagamento_codigo?: string | null;
  // Excluir não apaga a linha: carimba a lixeira. Toda leitura normal filtra
  // `apagado_em is null` — quem esquecer disso soma de novo o que foi excluído.
  apagado_em?: string | null;
  apagado_por?: string | null;
}

export interface PrevisaoItem {
  id: string;
  categoria_id: string;
  rubrica: string; // Custom description or override
  valor: number;
  tipo: 'receita' | 'despesa';
  fornecedor: string; // Free text field now
}

export interface Previsao {
  id: string;
  nome_cenario: string; // Name of the simulation scenario
  leilao_id: string;
  data_criacao: string;
  itens: PrevisaoItem[];
}

export interface UnvalidatedTransaction {
  id: string; // A temporary client-side ID for React keys
  rowData: Record<string, unknown>; // The original row from XLSX
  errors: string[];
}

export interface TransactionFilters {
  filter: string;
  statusFilter: 'all' | 'pendente' | 'aprovado' | 'rejeitado';
  startDate: string;
  endDate: string;
  leilaoFilter: Set<string>;
  unidadeFilter: Set<string>;
  rubricaFilter: Set<string>;
  // De onde veio o lançamento, e qual importação o trouxe ('all' ou a data
  // do lote). `paraConferir` deixa só o que subiu de extrato e ninguém
  // aprovou ainda.
  origemFilter: 'all' | 'extrato' | 'manual';
  loteFilter: string;
  paraConferir: boolean;
  // Fila de classificação: só o que está esperando rubrica e centro de custo.
  naFila: boolean;
  currentPage: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}