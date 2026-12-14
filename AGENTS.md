# Project architecture

- Link donor records to the authenticated user UUID and enforce ownership in Supabase RLS; never infer ownership from a submitted email because anonymous entries are unverified.
- Keep donor-submitted giving reports separate from staff field reports so donors cannot access operational staff data.
- Use account-scoped query keys and filtered INSERT/UPDATE subscriptions in the donor dashboard to isolate cached and live records.