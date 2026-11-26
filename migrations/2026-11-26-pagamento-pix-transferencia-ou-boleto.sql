-- 26/11/2026 — o campo de pagamento deixa de ser só código de barras.
-- Agora cada lançamento diz COMO pagar: boleto (44/47/48 dígitos),
-- chave PIX / copia e cola, ou os dados de uma transferência.
-- Guia de FGTS e cobrança por QR Code não cabiam no campo antigo.
-- Já aplicado em produção (lyllmxolrvvytibofqmp) em 26/11/2026.

alter table public.lancamentos rename column codigo_barras to pagamento_codigo;

alter table public.lancamentos add column if not exists pagamento_tipo text;

-- Tudo que já estava cadastrado era boleto.
update public.lancamentos
   set pagamento_tipo = 'boleto'
 where pagamento_codigo is not null and pagamento_tipo is null;

alter table public.lancamentos drop constraint if exists lancamentos_codigo_barras_digitos;

alter table public.lancamentos add constraint lancamentos_pagamento_tipo_valido
  check (pagamento_tipo is null or pagamento_tipo in ('boleto','pix','transferencia'));

-- Boleto continua só dígito e com tamanho de boleto; PIX e transferência são texto livre.
alter table public.lancamentos add constraint lancamentos_pagamento_coerente
  check (pagamento_codigo is null
    or (pagamento_tipo = 'boleto' and pagamento_codigo ~ '^[0-9]{44}$|^[0-9]{47}$|^[0-9]{48}$')
    or (pagamento_tipo in ('pix','transferencia') and char_length(pagamento_codigo) between 1 and 1000));

alter index if exists lancamentos_codigo_barras_idx rename to lancamentos_pagamento_codigo_idx;
