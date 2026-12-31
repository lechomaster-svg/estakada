# Ranking server

Cloudflare Worker with a D1 database that keeps the shared ranking of the game "Estakada: 5 lat".

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lechomaster-svg/estakada/tree/main/ranking)

- `GET /wyniki` returns the best results, `POST /zapisz` saves one, `POST /usun` removes one of the player's own.
- `/admin` is the owner's panel. It needs the secret `ADMIN_KEY` (at least 12 characters).
- Years and money are recounted on the server from the player's moves. Whether the flyover really stood is checked in every viewer's browser.
- Stored: nick, result, moves, time and a hash of a random key kept in the player's browser. IP addresses are not stored.

Author: Marcin Lechowicz
