# WarEra API

The trainer reads everything from the public WarEra API. This page lists the routes it uses and how they behave. WarEra does not publish a changelog for the API, so treat it as a snapshot from game version 0.28.6.

## Requests

Every route is a tRPC query:

```
GET https://api2.warera.io/trpc/<procedure>?input=<URL-encoded JSON>
```

A successful response is `{"result": {"data": ...}}`. Errors come back as `{"error": {"message": ...}}` with an HTTP error status.

An API key, created in the game's settings, goes in the `x-api-key` header. Public routes ignore an invalid key and answer as if there were none.

## Rate limits

| | Requests per minute |
| --- | --- |
| Without a key | 100 |
| With a key | 500 |

The window is 60 seconds, and the `ratelimit-limit`, `ratelimit-remaining` and `ratelimit-reset` headers report it. Over the limit the API answers `429` with `Retry-After`.

The app keeps two request queues, one for anonymous requests and one for keyed ones, each with a minimum spacing and a per-minute budget shared between browser tabs. A `429` pauses the queue for the `Retry-After` period. See `src/api/warera/requestScheduler.ts`.

## Routes the app uses

| Procedure | Input | Used for |
| --- | --- | --- |
| `search.searchAnything` | `{searchText}` | Finding a player by name. |
| `user.getUserById` | `{userId}` | Level, skills, money, missions, daily rewards. The server also uses it to check wealth snapshots. |
| `company.getCompanies` | `{userId, perPage, cursor}` | The player's company ids. Paged: `perPage` up to 100, follow `nextCursor`. |
| `company.getById` | `{companyId}` | Type, automation level, production, region, disabled state. |
| `region.getById` | `{regionId}` | Region owner, which decides the home-region bonus and the income tax. |
| `country.getCountryById`, `country.getAllCountries` | `{countryId}`, none | Taxes, strategic resources, names and flags. |
| `gameConfig.getGameConfig` | none | Unlock levels, item recipes, energy and skill tables. |
| `gameConfig.getDates` | none | Server time and reset times. |
| `itemTrading.getPrices` | none | Market prices. |
| `tradingOrder.getTopOrders` | `{itemCode, limit}` | Order book for the market calculators. |
| `gameStat.getPpMoneyValue` | none | What one production point is worth in money. |
| `managerOffer.getWageStats` | `{}` | Wages offered to managers. |
| `employee.getCompanyRoster` | `{companyId}` | Employees of one company. **Needs a key.** |

`employee.getCompanyRoster` answers `401 API token required` without a key. With any valid key it returns the roster of any company, but the app only asks for the player's own companies.

## Routes a key cannot use

These answer `403 API tokens cannot access this endpoint` with a key and `401` without one. They only work from a logged-in game session, so the app does not use them:

- `user.getMe`
- `milestone.getUserMilestones`
- `mission.getUserMissions`
- `itemOffer.getItemOffers`

## Field notes

`skills.<name>.value` includes mastery points. `strategic` is the bonus from strategic resources held by the player's country or alliance, and `total` is `value + strategic`, so use `total` for anything that affects output.

`user.missions` records, for each period, when the mission set was generated and when its reward was claimed. A set counts as claimed for the current day, week (from Monday, UTC) or month when it was generated in that period and claimed after that.

A player who owns more companies than the Companies skill allows has the extra ones disabled. They do not produce, and their employees do not work, train, age or get paid.

In a roster, `estimate.production` and `estimate.wage` are hourly and include every bonus. The workforce warnings come from `retireInDays`, `happinessBreakdown.quitChance` and `toolItem.state / maxState`.

Employees pay the income tax of the country that holds the company's region, not that of the owner. It costs them `tax² / 60` happiness, rounded to two decimals.
