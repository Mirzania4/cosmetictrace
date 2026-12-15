# CosmeticTrace

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4cce95ee-698f-45f4-b2ed-ee2ebb167cfd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
npm install
npm run dev
```

## Supabase Authentication

The app uses Supabase email/password authentication. Configure these values in
`.env.local` (or `.env`) using the URL and publishable/anon key from the
intended Supabase project. Use the same values for the `VITE_` and server
variables:

```env
SUPABASE_URL=<your Supabase project URL>
SUPABASE_PUBLISHABLE_KEY=<your Supabase publishable key>
VITE_SUPABASE_URL=<the same Supabase project URL>
VITE_SUPABASE_PUBLISHABLE_KEY=<the same Supabase publishable key>
```

Do not put a service-role key or other secret in a `VITE_` variable. Restart
the dev server after changing environment variables.

Apply the SQL migrations in `drizzle/migrations` to the connected Supabase
project. New signups receive the `produsen` role. To grant the admin role,
apply the SQL migration first, then run this as a trusted database administrator
for the intended existing account:

```sql
begin;
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('<admin-email>')
);
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where lower(email) = lower('<admin-email>')
on conflict (user_id, role) do nothing;
commit;
```

### OAuth providers

- **Google:** In Supabase Dashboard → Authentication → Sign In / Providers,
  enable Google and configure its OAuth client ID and client secret. Add the
  Supabase callback URL shown by that provider to the allowed redirect URIs in
  Google Cloud. Add the local app URLs (for example
  `http://localhost:8080/dashboard` and `http://localhost:8081/dashboard`)
  and the deployed app URL to Supabase Authentication → URL Configuration →
  Redirect URLs. Keep the Google client secret in Supabase, never in frontend
  environment variables.
- **Lovable:** The Lovable OAuth broker (`/~oauth/initiate`) is provided by
  Lovable preview, not by a locally cloned app. Use the Lovable button from a
  Lovable preview; local development shows an explanatory message instead of
  navigating to a nonexistent endpoint.

### Local Demo Mode

For a local practicum demonstration, add this to `.env.local`:

```env
VITE_DEMO_MODE=true
```

Restart `npm run dev`, then choose Admin or Produsen on the start page. Demo
Mode is enabled only by this flag in Vite development mode; production builds
continue to use Supabase Authentication even if the variable is set. Demo roles
are not authenticated or authorized users. Demo products, batches, approvals,
knowledge entries, and blockchain entries are simulated data kept in browser
storage and never sent to Supabase or a blockchain. Use **Pindah peran** to
switch roles and **Keluar Demo** to return to the role picker.

To return to normal Supabase login locally, remove the variable or set
`VITE_DEMO_MODE=false` in `.env.local` and restart the development server.
