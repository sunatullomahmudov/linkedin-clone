# Dev 2 — Feed ва Notifications

[ТЗ](TZ.md) · [Git ва запуск](README.md#git-барои-се-нафар)

1. **Feed — `feature/feed`.** Дар [frontend/app](frontend/app) `feed/page.tsx`, дар [backend/src](backend/src) `routes/posts.js` ва `controllers/posts.js` соз. Аввал пост навис, дар лента бин ва баъди reload санҷ. Автор метавонад edit/delete кунад. Ба Dev 1 формати рӯйхати постҳои корбарро барои Activity деҳ. PR → review → merge.
2. **Амалҳои пост — `feature/post-actions`.** Ба [frontend/app](frontend/app) `saved/page.tsx` ва `hashtag/[tag]/page.tsx` илова кун. Картинкаи файлӣ, reactions, comments + як сатҳи reply, repost, bookmark, hashtag ва pagination аз 10 пост. Филтри connections/follows-ро бо Dev 1 пайваст кун.
3. **Notifications — `feature/notifications`.** Дар [backend/src](backend/src) `utils/createNotification.js` ва `routes/notifications.js`, дар [frontend/app](frontend/app) `notifications/page.tsx` соз. Имзои helper-ро барвақт бо ҳама мувофиқа кун. Сохтан, `notification:new`, badge, read/read-all ва гузаштан ба объекти дуруст. Reaction/comment, request/accept, follow, repost, endorsement ва ду рӯйдоди откликро санҷ.
4. Push ва PR барои ҳар қисми санҷидашуда. Файли нав сохтӣ, дар ҳамин дастур ба он ссылкаи мустақим мон.

