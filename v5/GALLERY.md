# V5.1 — галерея актуальной исправленной сборки

[Отчёт V5/V5.1](README.md) · [Реестр источников](REFERENCES.md) · [Независимая QA](final/QA.md) · [Аудит кадров](final/validation/capture-audit.json) · [Реестр SHA](final/capture-index.json)

**10 разных реальных кадров WebGL2, 1920 × 1080**, один frontend fingerprint `4fdfae3b3192f55adfe098ef0caa2287606105ef045e9cb7ef3d199d726891ec`. Публичные JPEG были перекодированы из проверенных PNG (95, 4:4:4, без изменения размера). На этих снимках показаны фактические исправления, не фотография города и не гарантия полного фотореализма.

[![10 кадров V5.1](final/contact-sheet.jpg)](final/contact-sheet.jpg)

**6 абсолютно совпадающих камер V5→V5.1:** [мост, съезд и опера](final/comparison/v5-v51-match-01.jpg), [три остальные пары](final/comparison/v5-v51-match-02.jpg). [Промежуточные 20 кадров V5 и 13 точных сравнений V4→V5](initial/GALLERY.md) сохранены отдельно для сравнения и честной истории дефектов.

Особые случаи: старый кадр съезда теперь ниже исправленного полотна — это диагностическая одинаковая камера, не согласованный фото-ракурс. Raw GPS ЦУМа внутри контура здания — диагностический кадр. Альтернативные уличные позы Рудаки (смещение около 14 м) и ЦУМа рассчитаны по дороге, не выдаются за измеренную камеру. Юго-западное здание приблизительно реконструировано; мелкие краевые артефакты оперы не полностью устранены.

## 6 точных сравнений с V5 initial

- **Exact V5 baseline camera: Northwest Khvaydullaev facing south to grade-separated overpass** — [кадр Full HD](final/screenshots/v51-photo-underpass-1114098834.jpg) · [тот же ракурс V5](initial/screenshots/v5-photo-underpass-1114098834.jpg) · 38.58397° N, 68.77461° E
- **Exact V5 baseline camera: NW raised bridge ramp northbound; inspect rail and grade** — [кадр Full HD](final/screenshots/v51-photo-bridge-ramp-1111961594.jpg) · [тот же ракурс V5](initial/screenshots/v5-photo-bridge-ramp-1111961594.jpg) · 38.58308° N, 68.77471° E
- **Exact V5 baseline camera: Same V4 absolute camera: landmark-opera-street** — [кадр Full HD](final/screenshots/v51-match-landmark-opera-street.jpg) · [тот же ракурс V5](initial/screenshots/v5-match-landmark-opera-street.jpg) · 38.56808° N, 68.79419° E
- **Exact V5 baseline camera: Rudaki station / 2026 Mapillary camera** — [кадр Full HD](final/screenshots/v51-photo-mapillary-4584253471823640.jpg) · [тот же ракурс V5](initial/screenshots/v5-photo-mapillary-4584253471823640.jpg) · 38.57493° N, 68.78672° E
- **Exact V5 baseline camera: Foteh Niyozi diverse actual shopfronts / shaded street** — [кадр Full HD](final/screenshots/v51-photo-foteh-1116927578.jpg) · [тот же ракурс V5](initial/screenshots/v5-photo-foteh-1116927578.jpg) · 38.58104° N, 68.78536° E
- **Exact V5 baseline camera: National Museum elevated south view (repeat known V4 supplemental pose recipe)** — [кадр Full HD](final/screenshots/v51-museum-elevated-south.jpg) · [тот же ракурс V5](initial/screenshots/v5-museum-elevated-south.jpg) · 38.58086° N, 68.77910° E

## 2 приближённые позиции на дороге

- **Separate approximate street-aligned view: 2026 Rudaki station photo taken from car, use indicated east carriageway OSM671213668** — [кадр Full HD](final/screenshots/v51-rudaki-road-aligned.jpg) · 38.57493° N, 68.78656° E
- **ЦУМ, separate approximate Foteh roadway view** — [кадр Full HD](final/screenshots/v51-tsum-road-aligned.jpg) · 38.58104° N, 68.78526° E

## Диагностика сырой GPS

- **ЦУМ, raw 2026 provider GPS (diagnostic; known to fall inside mapped footprint)** — [кадр Full HD](final/screenshots/v51-tsum-raw-gps.jpg) · 38.58089° N, 68.78528° E

## Источник: ориентировочный ракурс

- **Probable OSM 947187422, actual source GPS, south edge 2024** — [кадр Full HD](final/screenshots/v51-sw-apartment-raw-gps.jpg) · 38.56419° N, 68.78502° E
