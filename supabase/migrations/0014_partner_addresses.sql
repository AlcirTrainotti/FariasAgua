-- 0014_partner_addresses.sql
-- Endereço simples (texto único) em fornecedores e clientes.
--
-- Nota: RF-CLI-001 já prevê múltiplos endereços por cliente (tabela
-- customer_addresses, 0003_catalog_and_partners.sql) para uso futuro em
-- distribuição/entrega. Este campo é o endereço principal exibido no cadastro
-- rápido de Parceiros (mesmo padrão do endereço único de bases.address) —
-- não substitui customer_addresses, que segue disponível para o cenário de
-- múltiplos pontos de entrega.

alter table suppliers add column if not exists address text;
alter table customers add column if not exists address text;
