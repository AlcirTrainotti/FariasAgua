-- 0013_photos_and_storage.sql
-- Foto de produto e foto de perfil do funcionário + buckets de storage.
--
-- Nota de arquitetura: docs/architecture/architecture-overview.md define anexos em
-- storage PRIVADO com URL temporária como padrão geral. Para fotos de produto e de
-- perfil (baixo risco, sem dado sensível), usamos bucket PÚBLICO por simplicidade —
-- evita gerenciar expiração de URL assinada para uma imagem que não é confidencial.
-- Documentos operacionais futuros (comprovante de entrega, nota fiscal anexada etc.)
-- devem seguir o padrão privado original, não este.

alter table products add column if not exists photo_url text;
alter table employees add column if not exists photo_url text;

insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Fotos de produto: leitura pública, escrita só back-office (mesma regra de products_write).
create policy "products_photos_read" on storage.objects
  for select using (bucket_id = 'products');

create policy "products_photos_write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'products' and is_back_office());

create policy "products_photos_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'products' and is_back_office())
  with check (bucket_id = 'products' and is_back_office());

create policy "products_photos_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'products' and is_back_office());

-- Avatares: leitura pública, cada usuário só escreve dentro da própria pasta
-- ({auth.uid()}/arquivo.ext) — padrão recomendado do Supabase Storage.
create policy "avatars_read" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "avatars_write_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Autoatendimento: usuário só pode alterar a PRÓPRIA foto e telefone, nunca papel,
-- CPF, base ou status — evita escalonar privilégio via update direto na tabela
-- employees (que é restrita a back-office). Ver RPC em vez de política de UPDATE
-- direta na tabela por causa disso.
create or replace function update_own_profile(p_photo_url text, p_phone text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update employees
  set photo_url = coalesce(p_photo_url, photo_url),
      phone = coalesce(p_phone, phone)
  where id = current_employee_id();

  if not found then
    raise exception 'RESOURCE_NOT_FOUND: funcionário do usuário atual não encontrado.';
  end if;
end;
$$;

grant execute on function update_own_profile(text, text) to authenticated;
