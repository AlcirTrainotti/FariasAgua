-- 0021_journey_queue_rpc.sql
-- Fila de jornada (RF-JOR-001), parte 2/2 — roda DEPOIS de 0020_journey_queue.sql
-- já ter sido aplicado (e commitado) separadamente, porque aqui o valor 'fila' do
-- enum journey_status é efetivamente usado (predicado de índice e corpo de função).
--
-- Back-office pode criar uma jornada para um entregador sem veículo ainda ('fila').
-- Quando ele abre a jornada de verdade, assume essa jornada em fila e só então
-- escolhe o veículo — não cria uma segunda linha. Só é permitido colocar em fila se
-- não houver jornada aberta/em retorno/em fila anterior para o entregador
-- (RN-003 estendida).

drop index if exists journeys_one_open_per_driver;
create unique index journeys_one_open_per_driver
  on journeys (driver_employee_id)
  where status in ('aberta', 'em_retorno', 'fila');

-- p_driver_employee_id: entregador que vai assumir a jornada ao abri-la.
create or replace function queue_journey_for_driver(p_driver_employee_id uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_driver employees%rowtype;
  v_journey_id uuid;
begin
  if not is_back_office() then
    raise exception 'UNAUTHORIZED_OPERATION: apenas gestor/admin colocam jornada na fila.';
  end if;

  select * into v_driver from employees where id = p_driver_employee_id;
  if v_driver.id is null or v_driver.role <> 'entregador' or not v_driver.active then
    raise exception 'VALIDATION_ERROR: entregador inválido ou inativo.';
  end if;
  if v_driver.base_id is null then
    raise exception 'VALIDATION_ERROR: entregador sem base cadastrada.';
  end if;

  if exists (
    select 1 from journeys
    where driver_employee_id = p_driver_employee_id and status in ('aberta','em_retorno','fila')
  ) then
    raise exception 'DRIVER_ALREADY_IN_JOURNEY: entregador já tem uma jornada aberta, em retorno ou na fila (RN-003).';
  end if;

  insert into journeys (vehicle_id, driver_employee_id, base_id, status, odometer_start, opened_by)
  values (null, p_driver_employee_id, v_driver.base_id, 'fila', null, auth.uid())
  returning id into v_journey_id;

  return v_journey_id;
end;
$$;

grant execute on function queue_journey_for_driver(uuid) to authenticated;

-- ── open_journey: agora assume uma jornada 'fila' existente do entregador (se
-- houver) em vez de sempre criar uma nova, e atribui os pedidos pendentes dele
-- (RF-DIS-001, 0019_order_driver_queue.sql) à jornada recém-aberta.
create or replace function open_journey(p_vehicle_id uuid, p_odometer_start numeric)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_employee_id uuid := current_employee_id();
  v_vehicle_base_id uuid;
  v_status vehicle_status;
  v_active boolean;
  v_journey_id uuid;
  v_queued_id uuid;
begin
  if current_role_name() <> 'entregador' then
    raise exception 'UNAUTHORIZED_OPERATION: apenas entregadores abrem jornada.';
  end if;
  if v_employee_id is null then
    raise exception 'UNAUTHORIZED_OPERATION: usuário sem funcionário vinculado.';
  end if;

  select base_id, status, active into v_vehicle_base_id, v_status, v_active
  from vehicles where id = p_vehicle_id for update;

  if v_vehicle_base_id is null then
    raise exception 'RESOURCE_NOT_FOUND: veículo não encontrado.';
  end if;
  if not v_active or v_status <> 'disponivel' then
    raise exception 'VEHICLE_NOT_AVAILABLE: veículo bloqueado, em manutenção ou já em rota.';
  end if;
  if exists (select 1 from journeys where driver_employee_id = v_employee_id and status in ('aberta','em_retorno')) then
    raise exception 'DRIVER_ALREADY_IN_JOURNEY: já existe uma jornada aberta para este entregador.';
  end if;

  select id into v_queued_id from journeys
  where driver_employee_id = v_employee_id and status = 'fila'
  for update;

  if v_queued_id is not null then
    update journeys
    set vehicle_id = p_vehicle_id, status = 'aberta', odometer_start = p_odometer_start, started_at = now()
    where id = v_queued_id;
    v_journey_id := v_queued_id;
  else
    insert into journeys (vehicle_id, driver_employee_id, base_id, status, odometer_start, opened_by)
    values (p_vehicle_id, v_employee_id, v_vehicle_base_id, 'aberta', p_odometer_start, auth.uid())
    returning id into v_journey_id;
  end if;

  update vehicles set status = 'em_rota' where id = p_vehicle_id;

  -- RF-DIS-001: pedidos que estavam na fila deste entregador entram na jornada agora aberta.
  update orders
  set status = 'atribuido', assigned_journey_id = v_journey_id
  where preferred_driver_employee_id = v_employee_id and status = 'pendente';

  return v_journey_id;
end;
$$;

grant execute on function open_journey(uuid, numeric) to authenticated;
