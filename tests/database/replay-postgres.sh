#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
shopt -s nullglob
migrations=(supabase/migrations/*.sql)
suites=(supabase/tests/*.sql)
if (( ${#migrations[@]} == 0 || ${#suites[@]} == 0 )); then
  echo "This check requires the integrated migrations and SQL suites." >&2
  exit 1
fi

container=$(docker run --detach --rm --network none \
  -e POSTGRES_HOST_AUTH_METHOD=trust \
  postgres:17.12-bookworm -c wal_level=logical)
trap 'docker stop "$container" >/dev/null' EXIT
for ((attempt = 0; attempt < 60; attempt++)); do
  # Use TCP inside the container. Its temporary initialization server is socket-only.
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then
    break
  fi
  sleep 1
done

for sql in tests/database/supabase-role-fixture.sql "${migrations[@]}" supabase/seed.sql "${suites[@]}"; do
  echo "Running $sql"
  docker exec -i "$container" psql -X -q -v ON_ERROR_STOP=1 -U postgres < "$sql"
done

echo "Checking concurrent checkout retries"
results=$(mktemp -d)
trap 'docker stop "$container" >/dev/null; rm -r -- "$results"' EXIT
run_checkout() {
  docker exec -i "$container" psql -X -qAt -v ON_ERROR_STOP=1 -U postgres \
    < tests/database/retry-order.sql
}
run_checkout > "$results/first" &
first_pid=$!
run_checkout > "$results/retry" &
retry_pid=$!
wait "$first_pid"
wait "$retry_pid"
test -s "$results/first"
diff -u "$results/first" "$results/retry"

docker exec -i "$container" psql -X -q -v ON_ERROR_STOP=1 -U postgres <<'SQL'
do $$
begin
  if (select count(*) from public.orders where customer_name = 'QA Concurrent Guest') <> 1
     or (select usage_count from public.promo_codes where code = 'DEMO10') <> 1 then
    raise exception 'Concurrent retry must place one order and consume one redemption';
  end if;
  if (select count(*) from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename in ('orders', 'order_items')) <> 2 then
    raise exception 'Missing order tables in the Realtime publication';
  end if;
end
$$;
SQL
