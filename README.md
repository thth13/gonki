# gonki

«Ночной отрыв» — аркадная 3D-гонка в браузере. WebGL2, без зависимостей и сборки.

8 трасс, 8 машин, карьера, кубки, тюнинг, дрифт, драг, погони и заезд вдвоём на одном экране.

## Запуск на своём компьютере

```bash
node server.js
```

Затем откройте http://localhost:8792.

## Деплой на Vercel

Это статический сайт, настройки уже лежат в `vercel.json`. Импортируйте репозиторий на https://vercel.com/new и нажмите Deploy, ничего не меняя.

## Управление

| Клавиша | Действие |
|---|---|
| WASD или стрелки | газ, тормоз, руль |
| Пробел | занос |
| Shift | нитро |
| F | импульс |
| C | камера |
| H | гудок |
| R | вернуться на трассу |

Поддерживаются геймпад и сенсорный экран.

## Авторы ресурсов

- Модель машины: [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets), Unity Fan и Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), изменена.
- Визг шин: audible-edge, [OpenGameArt](https://opengameart.org), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), обрезан и зациклен.
- Мотор: domasx2, OpenGameArt, CC0.
- Набор машинных звуков: GGBotNet, OpenGameArt, CC0.
