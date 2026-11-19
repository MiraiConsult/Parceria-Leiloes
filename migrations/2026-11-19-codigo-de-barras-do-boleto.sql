-- Código de barras do boleto no lançamento de conta a pagar/receber.
--
-- Rodar no SQL Editor do Supabase (projeto lyllmxolrvvytibofqmp).
-- É aditivo: coluna nova, nula para tudo que já existe.
--
-- Quem cadastra a conta (a Marília) tem o boleto na mão; quem paga (a Lívia)
-- não. Guardar a linha digitável no próprio lançamento tira o boleto do
-- WhatsApp e do e-mail: na hora de pagar, o número está no lançamento.
--
-- Guardamos só dígitos, sem ponto nem espaço, porque é assim que o
-- internet banking aceita colar. Os três tamanhos válidos:
--   44 dígitos - código de barras (o que o leitor lê)
--   47 dígitos - linha digitável de boleto bancário
--   48 dígitos - linha digitável de arrecadação/convênio (água, luz, tributo)

alter table public.lancamentos
  add column if not exists codigo_barras text;

alter table public.lancamentos
  drop constraint if exists lancamentos_codigo_barras_digitos;

alter table public.lancamentos
  add constraint lancamentos_codigo_barras_digitos
  check (codigo_barras is null or codigo_barras ~ '^[0-9]{44}$|^[0-9]{47}$|^[0-9]{48}$');

comment on column public.lancamentos.codigo_barras is
  'Linha digitável ou código de barras do boleto, só dígitos (44, 47 ou 48). Preenchido por quem cadastra a conta; serve para quem paga copiar sem procurar o boleto.';

-- Mesmo boleto cadastrado duas vezes é pagamento em dobro: o índice deixa
-- a conferência barata.
create index if not exists lancamentos_codigo_barras_idx
  on public.lancamentos (codigo_barras)
  where codigo_barras is not null;
