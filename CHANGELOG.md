# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## 1.1.0 - 2026-12-16

Updated for WarEra 0.28.6.

### Added

- Employees panel, for players who add a WarEra API key: who is working, production against wages for each company, and warnings for broken or worn tools, employees about to quit or retire, employees idle in disabled companies, and open slots.
- A warning on Sada when an employee needs attention.
- Disabled companies: the trainer explains why they stopped and puts them first in the fix list.
- Mastery: the level forecast goes up to level 70 and shows the mastery points earned after level 50.
- Skill bonuses from strategic resources are counted in self-work and management.
- Tips for a player's first week: welcome gifts from older players and the money paid for finishing the in-game guides.
- Mission set rewards in the daily checklist.

### Changed

- Income tax is the tax of the country that holds the company's region, and its happiness cost follows the new formula. The employees card lists it per country.
- Recruiting costs energy and hiring is free; the energy card and the lessons say so.
- The level forecast spreads weekly and monthly mission XP over the period instead of adding it on the day, and fills in what was already claimed today from the profile.
- Companies are loaded page by page, so players with many companies see all of them.
- The guide's "What's new" section covers the 0.28 changes.
- Requests with an API key stay within WarEra's limit of 500 a minute.

### Removed

- Leadership, which the game merged into Management.
- Personal milestones and missions, which WarEra no longer serves to API keys. The public milestone summary stays.
- Prestige, replaced by mastery in the game.

### Fixed

- The header counts the company limit with the right Serbian plural.

## 1.0.0 - 2026-10-26

First release for WarEra 0.27: self-work, employees, manager pay, home regions, the iron and steel start and a company plan built from a simulation of a new account.
