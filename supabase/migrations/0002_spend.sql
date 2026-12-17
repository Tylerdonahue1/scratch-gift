-- Budget guard. Counts live reserved + committed cents. Parallel callers serialize on an advisory lock.

create or replace function reserve_spend(
  p_id uuid,
  p_provider text,
  p_model text,
  p_job_id uuid,
  p_est_cents integer,
  p_cap_cents integer,
  p_per_job_cap integer,
  p_mode text
) returns table(ok boolean, reason text, ledger_id uuid, total_cents integer)
language plpgsql
as $$
declare
  spent integer;
begin
  perform pg_advisory_xact_lock(hashtext('scratch-gift-spend-' || p_provider));
  if p_est_cents > p_per_job_cap then
    return query select false, 'per_job_cap'::text, null::uuid, 0;
    return;
  end if;
  select coalesce(sum(
    case
      when status = 'committed' then coalesce(actual_cents, est_cents)
      when status = 'reserved' then est_cents
      else 0
    end
  ), 0)
    into spent
  from spend_ledger
  where provider = p_provider
    and mode = 'live';
  if spent + p_est_cents > p_cap_cents then
    return query select false, 'cap'::text, null::uuid, spent;
    return;
  end if;
  insert into spend_ledger (id, provider, model, job_id, est_cents, actual_cents, status, mode)
  values (p_id, p_provider, p_model, p_job_id, p_est_cents, null, 'reserved', p_mode);
  return query select true, 'reserved'::text, p_id, spent + p_est_cents;
end;
$$;
