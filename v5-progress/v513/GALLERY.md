# V5.13 — настоящие Full HD кадры и проверяемый финальный результат

**Все изображения — реальные Three.js/WebGL2 app captures.** 4 исходных V5.12 PNG +4 итоговых V5.13 PNG, каждый неизменный оригинал 1920×1080. LOW FAST software Chromium; две приблизительные source GPS/heading позы, две технические, игровые камеры XYZ/yaw/pitch/FOV совпадают. Полные JPEG 3840×1144: обе нативные панели и подписи. Также 2 независимых исходных V5.12 FHD кадра и 1 специальный normal AA FHD той же 5.13. Источниковые фото здесь не публикуются, 11 originals — изображения приложения, не 11 новых реальных фото. [Аудит](audits/camera-comparison.json) · [SHA256SUMS](SHA256SUMS) · [Итоговый отчёт](README.md).

## Северная Рудаки: исходная GPS/heading камера

[Исходный Mapillary source ID](https://www.mapillary.com/app/?pKey=1059565250062575) (приблизительная, не калиброванная реальная камера).

[V5.12 исходный PNG](screenshots/before/v513-1059565250062575.png) · [V5.13 исходный PNG](screenshots/after/v513-1059565250062575.png) · [полный JPEG](comparison/v513-1059565250062575-full.jpg)

![V5.12 слева, V5.13 справа](comparison/v513-1059565250062575-full.jpg)

## Северная Рудаки: второй source-based вид

[Исходный Mapillary source ID](https://www.mapillary.com/app/?pKey=1948961739121927) (приблизительная, не калиброванная реальная камера).

[V5.12 исходный PNG](screenshots/before/v513-1948961739121927.png) · [V5.13 исходный PNG](screenshots/after/v513-1948961739121927.png) · [полный JPEG](comparison/v513-1948961739121927-full.jpg)

![V5.12 слева, V5.13 справа](comparison/v513-1948961739121927-full.jpg)

## Близкий технический вид травы, кроны и тротуара

[V5.12 исходный PNG](screenshots/before/v513-verge-close.png) · [V5.13 исходный PNG](screenshots/after/v513-verge-close.png) · [полный JPEG](comparison/v513-verge-close-full.jpg)

![V5.12 слева, V5.13 справа](comparison/v513-verge-close-full.jpg)

## Технический вид полосы сверху

[V5.12 исходный PNG](screenshots/before/v513-corridor-upper.png) · [V5.13 исходный PNG](screenshots/after/v513-corridor-upper.png) · [полный JPEG](comparison/v513-corridor-upper-full.jpg)

![V5.12 слева, V5.13 справа](comparison/v513-corridor-upper-full.jpg)

## Один дополнительный AA тест V5.13

На той же exact camera 1059565250062575 сравнили FAST и отдельный normal-AA кадр. Тонкие провода визуально более непрерывны при AA, геометрия и счётчики неизменны (176/407890/11). Специально проверена одна камера (не полный 4-кадровый AA прогон); не измерение FPS. [FAST исходный PNG](screenshots/after/v513-1059565250062575.png) · [обычный AA исходный PNG](screenshots/aa/v513-1059565250062575.png) · [аудит](audits/aa-runtime-audit.json).

![App-only crop FAST vs AA](comparison/aa-wire-crop.jpg)

## Два независимых исходных V5.12 кадра

Не исправления V5.13. Из 25 новых подробных source observations два получили фактические app-pairs, остальные 23 source-only. [Очищенный source registry](audits/independent-source-review.json) · [runtime audit](audits/independent-runtime-review.json).

- [PNG 1699373844579757](screenshots/independent-v512/v513-independent-1699373844579757.png) · [реальный source ID](https://www.mapillary.com/app/?pKey=1699373844579757)
- [PNG 976990324790699](screenshots/independent-v512/v513-independent-976990324790699.png) · [реальный source ID](https://www.mapillary.com/app/?pKey=976990324790699)

[Контактный лист](comparison/independent-v512-contact.jpg)

![Два реальных кадра V5.12](comparison/independent-v512-contact.jpg)
