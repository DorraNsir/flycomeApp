# Development guide

## First setup

1. Install Node.js 24.11 or later, pnpm 12, Docker and Git. Do not install PostgreSQL.

   ```bash
   nvm install && nvm use      # optional, uses .nvmrc
   npm install -g pnpm@12
   docker compose version      # must be v2 or later, with Docker running
   ```

2. Clone and install.

   ```bash
   git clone <repository-url>
   cd flycome
   pnpm install
   ```

3. Create the two environment files. The defaults work as they are.

   ```bash
   cp .env.example .env
   cp apps/mobile/.env.example apps/mobile/.env.local
   ```

4. Start PostgreSQL and apply the migrations.

   ```bash
   pnpm db:up
   pnpm db:deploy
   ```

5. Start the apps.

   ```bash
   pnpm dev
   ```

6. Check them.
   - Web: <http://localhost:3000>
   - API: <http://localhost:3001/health> returns `{"status":"ok","database":"up"}`
   - Mobile: run `pnpm dev:mobile`, then scan the QR code with Expo Go

## Every day

```bash
git pull
pnpm install      # when pnpm-lock.yaml changed
pnpm db:up
pnpm db:deploy    # when there are new migrations
pnpm dev          # or dev:web, dev:api, dev:mobile
```

In `pnpm dev`, use the arrow keys to switch between app logs. To use Expo's keyboard shortcuts
(`a` for Android, `i` for iOS), run `pnpm --filter mobile dev` in its own terminal.

Before opening a pull request, run what CI runs:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm build
```

## Environment variables

Root `.env`:

| Variable              | Used by     | Meaning                                                     |
| --------------------- | ----------- | ----------------------------------------------------------- |
| `POSTGRES_DB`         | Docker      | Database name                                               |
| `POSTGRES_USER`       | Docker      | Database user                                               |
| `POSTGRES_PASSWORD`   | Docker      | Local password                                              |
| `POSTGRES_PORT`       | Docker      | Port on your machine, 5432 by default                       |
| `DATABASE_URL`        | API, Prisma | Connection URL. Must match the `POSTGRES_*` values          |
| `API_PORT`            | API         | Port of the API                                             |
| `CORS_ORIGIN`         | API         | Browser origins allowed to call the API, comma separated    |
| `NEXT_PUBLIC_API_URL` | Web         | API URL used by the browser. Public, embedded at build time |

`apps/mobile/.env.local`:

| Variable              | Meaning                                                     |
| --------------------- | ----------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL` | API URL used by the app. Public, embedded in the app bundle |

When you add a variable, add it to the matching `.env.example` and to this table. If it is an API
variable that CI or production sets in the environment, also add it to `globalPassThroughEnv` in
`turbo.json`, otherwise Turborepo hides it from the app.

### Mobile API URL

On a phone or an emulator, `localhost` is the device itself, not your computer.

| Where the app runs | `EXPO_PUBLIC_API_URL`       |
| ------------------ | --------------------------- |
| iOS simulator      | `http://localhost:3001`     |
| Android emulator   | `http://10.0.2.2:3001`      |
| Physical device    | `http://<your LAN IP>:3001` |

Find your LAN IP with `hostname -I` (Linux), `ipconfig getifaddr en0` (macOS) or `ipconfig` (Windows).
The phone must be on the same network, and your firewall must allow ports 3001 and 8081. Restart Expo
after changing the file.

## Accounts

A repairer signs up in the mobile app and cannot log in before a super admin approves the account. Create a
super admin from the terminal:

```bash
pnpm admin:create SA-01 <first name> <last name>   # prints the password, once
```

Add a shop (`tunis`, `sousse`, `sfax`, `nabeul` or `gabes`) to create the admin of that shop instead. This
account only sees the requests and orders of its shop, not the repairers' accounts or their credit:

```bash
pnpm admin:create NAB-01 <first name> <last name> nabeul
```

It runs the compiled API, so run `pnpm dev` or `pnpm build` first. Running it again for the same identifier
gives a new password and logs that account out.

Admins log in with the same form as the repairers and get a separate space. For the super admin, sign-ups are grouped by
Flycom shop, and the app checks for new ones every 15 seconds while it is open. There are no push
notifications yet: they need a development build, not Expo Go. Approving an account shows its identifier and
password once, with a button that prepares the WhatsApp message.

The super admin also sets the credit limit of each repairer, records payments and offers Pro months. The debt comes
from the orders paid "Sur mon compte" and from the amount typed in as "Dette avant l'application". `Repairer.debt` must only be
changed by `CreditService`, together with a credit entry.

## Catalogue

The products come from a CSV file, which can be edited in Excel or LibreOffice (separator `;`, UTF-8).
[demo.csv](../apps/api/catalog/demo.csv) holds sample products: its prices, stock and compatibilities are
invented.

```bash
pnpm catalog:import catalog/demo.csv   # path from apps/api, or a full path
```

| Column                                       | Content                                                                           |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| `reference`                                  | Unique. Identifies the product from one import to the next                        |
| `type`                                       | `ecran`, `batterie`, `charge`, `camera`, `son`, `vitre`, `bouton` or `accessoire` |
| `nom`                                        | Required for accessories                                                          |
| `qualite`, `chassis`, `couleur`              | Optional. `chassis` is `oui`, `non` or empty                                      |
| `prix`                                       | In dinars: `45` or `45,500`                                                       |
| `modeles`                                    | Every model that takes the part: `Samsung Galaxy A03 \| Samsung Galaxy A03s`      |
| `marque`, `famille`, `connectique`           | Filters of the accessories                                                        |
| `tunis`, `sousse`, `sfax`, `nabeul`, `gabes` | Quantity in each shop. Empty means 0                                              |

The file is the whole catalogue: a product that is no longer in it is hidden, and the stock is replaced. If a
line is wrong, nothing is imported and the mistakes are listed.

## Cart and orders

1. The repairer adds products to the cart. Each line is a request to their Flycom shop.
2. The shop answers in the "Demandes" tab. A confirmed line is reserved for 2 hours (`RESERVATION_HOURS`),
   then the repairer has to ask again. Changing the quantity also asks again.
3. Ordering takes the confirmed lines only. It lowers the stock of the shop, never below 0, and adds the total to
   the debt when it is paid on account, within the credit limit. The next catalogue import replaces the stock.
4. The shop validates the order in the "Commandes" tab.

Order numbers are shared by all shops and can have gaps. Couriers, delivery tracking, cancellation and loyalty
points do not exist yet.

## Adding dependencies

```bash
pnpm --filter api add <package>          # one app
pnpm --filter web add -D <package>
pnpm --filter mobile exec expo install <package>   # picks the version that fits the Expo SDK
```

- Always commit `pnpm-lock.yaml`.
- A version used by several packages belongs in the `catalog` of `pnpm-workspace.yaml`.
- pnpm blocks install scripts by default. If a package needs one, review it and add it to `allowBuilds`
  in `pnpm-workspace.yaml`.

## Troubleshooting

**`pnpm db:up` says the port is already allocated or in use.** Something else uses port 5432, often a
PostgreSQL installed on your machine. In `.env`, set another port in **both** places, then run
`pnpm db:up` again:

```dotenv
POSTGRES_PORT=5434
DATABASE_URL=postgresql://flycome:flycome_local@localhost:5434/flycome?schema=public
```

**`password authentication failed`.** Either `DATABASE_URL` points to a different PostgreSQL (check the
port), or you changed `POSTGRES_PASSWORD` after the volume was created. Those variables only apply to a
new volume.

**`/health` returns 503.** PostgreSQL is not reachable. Run `pnpm db:up`.

**Types from Prisma are missing or outdated.** Run `pnpm db:generate`.

**The mobile app cannot reach the API.** See [Mobile API URL](#mobile-api-url).
