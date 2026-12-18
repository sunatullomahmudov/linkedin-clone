# Дастури даста

## То куҷо расидем

- Сохтори Next.js + Express ва дастури запуск тайёранд. [README](README.md) · [ТЗ](TZ.md)
- Login, Register, JWT ва `GET /api/auth/me` дар `main` ҳастанд. Пас аз refresh корбар барқарор мешавад. [Login](frontend/app/login/page.tsx) · [Register](frontend/app/register/page.tsx) · [Auth routes](backend/src/routes/auth.js) · [Auth service](backend/src/services/auth.js)
- Ҳанӯз мондааст: муҳофизати саҳифаҳои хусусӣ, middleware барои role-и recruiter, Upload, Socket.IO, огоҳиҳо ва модулҳои поён.

## Ҳар кас аз куҷо сар кунад

| Кӣ | Branch | Кори аввал ва қадамҳои баъдӣ |
|---|---|---|
| **Sunatullo (Dev 1)** | `sunatullo` | Аз [auth middleware](backend/src/middleware/auth.js) сар кун. Auth-и боқимондаро тамом кун, баъд Profile → Network + Follow → Search. Қабули connection-ро барвақт ба `main` дарор, то Amrullo чатро санҷад. [Қадамҳо ва файлҳо](dev1.md) |
| **Daler (Dev 2)** | `daler` | Аз [frontend/app](frontend/app) ва [backend/src](backend/src) сар кун. `feed/page.tsx`, `routes/posts.js` ва `controllers/posts.js` соз. Аввал эҷоди пост ва пайдо шудани онро пас аз refresh нишон деҳ. Баъд амалҳои пост ва Notifications. Формати `createNotification()`-ро бо ҳама пешакӣ мувофиқа кун. [Қадамҳо ва файлҳо](dev2.md) |
| **Amrullo (Dev 3)** | `amrullo` | Аз [server.js](backend/src/server.js) сар кун. `backend/src/socket.js` ва `frontend/lib/socket.ts` соз. Аввал пайвасти Socket.IO бо JWT-ро санҷ. Баъд Companies, Jobs, Apply ва Messaging. Барои фиристодани паём connection-и қабулшуда лозим аст. [Қадамҳо ва файлҳо](dev3.md) |

Номи branch-ҳои `feature/…` дар дастурҳои Dev номи задачаҳоро мефаҳмонад. Барои кори ҳаррӯза branch-и шахсии ҷадвалро истифода бар. Агар ба файли умумӣ даст расондан лозим шавад, аввал бо касе, ки ҳамон файлро кор мекунад, мувофиқа кун.

## Git дар Git Bash

Агар repo ҳоло дар компютерат набошад:

```bash
git clone https://github.com/sunatullomahmudov/linkedin-clone.git
cd linkedin-clone
```

Мисол барои Daler. Sunatullo ва Amrullo ба ҷойи `daler` номи branch-и худашонро мегузоранд.

```bash
git fetch origin
git switch daler
git pull --ff-only
```

Пеш аз гирифтани тағйироти нав аз `main`, кори ҷориатро commit кун. Баъд:

```bash
git fetch origin
git merge origin/main
```

Агар conflict барояд, файлро бо ҳамкоре, ки ба ҳамон қисм даст расондааст, ҳал кун. Пас аз санҷиш `git status` бин, файлҳои ҳамин вазифаро бо `git add` интихоб кун, commit кун ва `git push` зан.

## Қоидаҳои PR

- Пеш аз push қисми тағйирдодаро санҷ. Барои frontend дар браузер санҷ ва lint/build гузарон. Барои backend запрос ва ҷавоби API-ро санҷ. Агар санҷиш хато диҳад, ислоҳ кун ва аз нав санҷ. Натиҷаро дар PR навис.

- Ҳар кас ба branch-и худаш push мекунад. Ба `main` тавассути PR гузаронед. Барои ҳар PR як ҳамкор бояд review кунад.
- Барои PR **base** = `main`, **compare** = branch-и худат. Як қисми санҷидашударо барвақт фирист. То тамом шудани тамоми модул интизор нашав.
- Дар PR бинавис: чӣ сохтӣ, чӣ хел санҷидӣ, чӣ натиҷа гирифтӣ. Муаллиф бояд роҳи «клик → API → иҷозат → JSON → UI»-ро фаҳмонад.
- Пеш аз push `git status` бин. `.env`, `node_modules`, JSON-и локалии `backend/data` ва uploads-ро ба commit нагир.
- Агар дар branch-и шахсиат аллакай тағйироти PR-и кушода бошад, кори навро пас аз merge-и он сар кун, то вазифаҳо дар як PR омехта нашаванд.
