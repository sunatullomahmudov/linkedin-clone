# Dev 2 — Feed ва Notifications

[ТЗ](TZ.md) · [Дастури даста](TEAM.md) · [Запуск](README.md#запуск)

- [Feed](frontend/app/feed/page.tsx) ва [Post API](backend/src/routes/posts.js) барои эҷод, таҳрир ва нест кардани пост, боркунии акс, reaction, comment, reply ва repost. Фақат муаллиф посташро таҳрир ё нест мекунад.
- [Saved](frontend/app/saved/page.tsx) bookmark-ҳои аккаунти воридшударо нишон медиҳад. [Hashtag](frontend/app/hashtag/%5Btag%5D/page.tsx) постҳоро аз рӯйи тег мегирад. Feed филтри connections/follows ва 10 пост дар як саҳифа дорад.
- [Notifications](frontend/app/notifications/page.tsx), [Notifications API](backend/src/routes/notifications.js) ва [createNotification](backend/src/utils/createNotification.js) огоҳиҳоро сабт мекунанд. Badge бо `notification:new` нав мешавад. Огоҳиро яктоӣ ё ҳамаро якҷоя ҳамчун хондашуда қайд кардан мумкин аст.
- [Connections](backend/src/controllers/connections.js), [Follow](backend/src/controllers/follows.js), [Endorsement](backend/src/controllers/profileDetails.js) ва [Applications](backend/src/services/career.js) ҳамон helper-ро истифода мебаранд.
- [Search](frontend/components/search/searchResults.ts) ва [Activity](frontend/components/profile/ProfileActivity.tsx) ба саҳифаи пост мебаранд.

## Санҷиш

Дар Git Bash, аз решаи repo, барои demo аввал аккаунтҳо ва Jobs, баъд постҳоро соз:

```bash
cd backend
npm run seed:dev3
npm run seed:dev2
```

Бо як аккаунт пост эҷод кун. Бо аккаунти дуюм reaction, comment, reply, repost ва bookmark-ро бисанҷ. Аккаунти аввал бояд notification гирад. Баъди refresh постҳо ва read status-ро боз бин. Саҳифаи дуюми Feed бо 15 пости demo кор мекунад.

Дар comment ё reply `@` ва номи шахсро навис. Аз пешниҳодҳо профили дурустро интихоб кун ва comment-ро фирист. Дар аккаунти қабулкунанда badge бояд бе refresh зиёд шавад ва огоҳӣ дар таби Mentions пайдо шавад. Пахш кардани огоҳӣ постро мекушояд.
