-- 0001_extensions_and_enums.sql
-- Extensões e tipos enumerados usados em todo o schema do Farias Água.
-- Ref: docs/architecture/architecture-overview.md, docs/business-rules/business-rules-catalog.md

create extension if not exists "pgcrypto";

do $$ begin
  create type user_role as enum (
    'administrador',
    'gestor_operacional',
    'atendente_vendedor',
    'estoquista',
    'entregador',
    'financeiro',
    'auditor'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type location_kind as enum ('base', 'veiculo');
exception when duplicate_object then null; end $$;

do $$ begin
  create type movement_type as enum ('entrada', 'saida', 'transferencia', 'ajuste', 'estorno');
exception when duplicate_object then null; end $$;

do $$ begin
  create type journey_status as enum ('aberta', 'em_retorno', 'fechada', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('pendente', 'atribuido', 'em_rota', 'concluido', 'cancelado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type delivery_status as enum ('pendente', 'concluida', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('dinheiro', 'pix', 'cartao', 'fiado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type closing_status as enum ('pendente', 'aprovado', 'rejeitado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type occurrence_status as enum ('aberta', 'em_andamento', 'encerrada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type container_class as enum ('util', 'nao_util');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vehicle_status as enum ('disponivel', 'em_rota', 'manutencao', 'bloqueado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type purchase_status as enum ('rascunho', 'confirmada', 'recebida', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type load_status as enum ('rascunho', 'confirmado', 'cancelado');
exception when duplicate_object then null; end $$;
