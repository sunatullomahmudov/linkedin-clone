# ТЗ — LinkedIn Clone

Манбаъ — [ТЗ-и аслӣ](https://claude.ai/artifact/9jNT6Azqe3F5hyNNGJKMVX#dd705a02-ec22). Се нафар, ду рӯз. Ҳамаи талаботи ҳатмӣ аз қисми 3-и ТЗ барои демо. API, рӯйдодҳо ва моделҳоро аз қисми 4 гиред.

## Дизайн

Ҳар се Dev саҳифаҳои худро аз рӯйи як макет месозанд. Пеш аз push саҳифаи худро бо макет муқоиса кунед. [Макети LinkedIn Clone дар Stitch](https://stitch.google.com/projects/1881415910110618843)

## Сохтор

- [frontend/app](frontend/app) — саҳифаҳо ва layout. API client ва socket client-ро дар `frontend/lib/` ҳангоми вазифаи аввал созед.
- [backend/src](backend/src) — сервери Express. `routes/`, `controllers/`, `middleware/`, `utils/` бо PR-и аввале, ки ба онҳо эҳтиёҷ дорад, сохта мешаванд.
- `backend/data/` — JSON-и локалӣ. Seed-и сохтаро барои Git дар скрипт ё файлҳои алоҳида нигоҳ доред. JWT secret ва uploads локалӣ мемонанд.
- API аз `/api` сар мешавад. Ғайр аз register/login ва health, route-ҳои хусусӣ JWT талаб мекунанд. API `passwordHash` намедиҳад. Намунае аз error body — `{"message":"..."}`.

## Қисми умумӣ

Аввал сохтор, layout/header, Auth + role, JSON helper, Upload, Socket.IO + JWT, `createNotification()` ва seed. Дар kickoff муайян кунед, ки app token/user-ро бо Context ё Zustand идора мекунад ва кӣ Upload-ро мегирад. Барои JSON амали read → update → write-ро барои ҳар файл навбатӣ кунед. Барои CV дастрасиро ба соҳиби отклик ва рекрутери вакансия маҳдуд кунед.

## Модулҳо ва қабул

| Кӣ | Чӣ месозад | Чӣ хел месанҷем |
|---|---|---|
| [Dev 1](dev1.md) | Auth, Profile, Network, Follow, Search | Login пас аз reload, profile edit пас аз reload, ду аккаунт request/accept, ҷустуҷӯ дар чор таб |
| [Dev 2](dev2.md) | Feed, Notifications | Пост пас аз reload, амалҳои пост ва badge-и огоҳӣ дар ҳисоби қабулкунанда |
| [Dev 3](dev3.md) | Companies, Jobs, Messaging | Recruiter вакансия месозад, user як бор apply мекунад, статус иваз мешавад, чат дар ду сессия кор мекунад |

Рӯзи 1 аввал auth ва як амали коркунанда дар ҳар модул. Рӯзи 2 ҳамаи талаботи боқимонда, санҷиши умумӣ, responsive аз 375px, skeleton, toast ва dark mode. Seed-и демо — камаш 8 user (2 recruiter), 3 company, 15 post ва 10 job. Дар охир README бо дастури запуск, аккаунтҳои тестӣ ва саҳми ҳар кас, Postman ё рӯйхати endpoints/events, ва демои 8–10 дақиқа. Бонусҳо баъди ҳамаи талаботи ҳатмӣ.

