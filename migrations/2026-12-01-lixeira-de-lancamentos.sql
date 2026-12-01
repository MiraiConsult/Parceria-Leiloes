-- 01/12/2026 — excluir lançamento deixa de apagar a linha.
-- A Lívia apagou o lançamento certo de um par duplicado (Canal Campeiro,
-- R$ 9.792,50, o que tinha a divisão) e não havia como recuperar: o banco
-- não guardava histórico de exclusão. Agora a exclusão só carimba.
-- Já aplicado em produção (lyllmxolrvvytibofqmp) em 01/12/2026.
--
-- Regra para quem for mexer: TODA leitura de lançamento filtra
-- `apagado_em is null`. Esquecer disso faz o que está na lixeira voltar
-- para o DRE, o fluxo e a conciliação.

alter table public.lancamentos add column if not exists apagado_em timestamptz;
alter table public.lancamentos add column if not exists apagado_por uuid references public.users(id);

create index if not exists lancamentos_vivos_idx
  on public.lancamentos (created_at, id) where apagado_em is null;

create index if not exists lancamentos_apagados_idx
  on public.lancamentos (apagado_em desc) where apagado_em is not null;
