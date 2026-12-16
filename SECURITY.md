# Security policy

## Reporting a vulnerability

Report privately through GitHub: on the repository page, open **Security → Report a vulnerability**. Please do not open a public issue for a vulnerability.

Describe what happens, how to reproduce it, and what an attacker could gain. Do not include anyone's real WarEra API key.

You will get an acknowledgement within seven days. Confirmed issues are fixed in the next release, with credit in the changelog unless you prefer otherwise.

## In scope

- Anything that sends a player's WarEra API key anywhere other than the WarEra API.
- Script injection through player names, company names or other text that comes from the WarEra API.
- Bypassing the server's input checks: storing wealth snapshots that WarEra does not confirm, writing outside the data directory, or exhausting it.
- The image proxy fetching from hosts other than the allowed WarEra image hosts.
- Reading `/api/profile-views` without the admin token.
- A backup import that writes keys or values the app does not accept.

## Out of scope

- Data that is already public in the WarEra API.
- Rate limits or availability of the WarEra API itself.
- Problems that come from a self-hosted copy's own configuration, such as a reverse proxy that forwards client-supplied `X-Forwarded-For` headers.

## Supported versions

The latest release receives security fixes.
