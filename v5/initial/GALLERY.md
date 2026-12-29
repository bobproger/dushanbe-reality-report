# V5 initial — промежуточная сборка (20 фактических кадров)

[Основной отчёт V5/V5.1](../README.md) · [Итоговые кадры и текущий статус](../GALLERY.md) · [Независимая QA](QA.md) · [Реестр кадров](capture-index.json)

**Не итоговая визуальная приёмка.** Двадцать разных реальных WebGL2 кадров build `6e36d9e53180514800a92b17caf7353382532b822a243d782405db85b41fa092`; оригиналы PNG 1920×1080, публичные JPEG quality 95 / 4:4:4 / без изменения разрешения. Сохраняются как этап и доказательство выявленных дефектов.

[![20 настоящих кадров промежуточной версии](contact-sheet.jpg)](contact-sheet.jpg)

**13 точных сравнений V4 → initial V5:** [6 пар](comparison/initial-v4-v5-part-01.jpg) · [6 пар](comparison/initial-v4-v5-part-02.jpg) · [1 пара](comparison/initial-v4-v5-part-03.jpg). Все пары: совпали абсолютные XYZ, yaw, pitch, FOV; V4 — ранее опубликованный настоящий JPEG, V5 — исходный PNG текущего на тот момент приложения. Листы уменьшены только для удобного сопоставления.

**Известный дефект initial V5:** подвешенное мостовое полотно без правдоподобного нижнего объёма и пересечение конструкций выявлены на [подъезде к путепроводу](screenshots/v5-photo-underpass-1114098834.jpg) и [съезде](screenshots/v5-photo-bridge-ramp-1111961594.jpg). На опере выявлены проблемные участки фасада. Эти кадры не скрыты и не смешиваются с исправленной V5.1.

## 13 точных ракурсов V4→V5

- **Same V4 absolute camera: landmark-palace-east**: [JPEG Full HD](screenshots/v5-match-landmark-palace-east.jpg) · [ракурс V4](../../v4/screenshots/landmark-palace-east.jpg) · 38.57628°N, 68.78040°E
- **Same V4 absolute camera: landmark-museum-lake**: [JPEG Full HD](screenshots/v5-match-landmark-museum-lake.jpg) · [ракурс V4](../../v4/screenshots/landmark-museum-lake.jpg) · 38.58018°N, 68.78003°E
- **Same V4 absolute camera: landmark-opera-street**: [JPEG Full HD](screenshots/v5-match-landmark-opera-street.jpg) · [ракурс V4](../../v4/screenshots/landmark-opera-street.jpg) · 38.56808°N, 68.79419°E
- **Same V4 absolute camera: landmark-antiquities-approach**: [JPEG Full HD](screenshots/v5-match-landmark-antiquities-approach.jpg) · [ракурс V4](../../v4/screenshots/landmark-antiquities-approach.jpg) · 38.56608°N, 68.79087°E
- **Same V4 absolute camera: match-01-panorama-000**: [JPEG Full HD](screenshots/v5-match-match-01-panorama-000.jpg) · [ракурс V4](../../v4/screenshots/match-01-panorama-000.jpg) · 38.57340°N, 68.78620°E
- **Same V4 absolute camera: match-16-district-06**: [JPEG Full HD](screenshots/v5-match-match-16-district-06.jpg) · [ракурс V4](../../v4/screenshots/match-16-district-06.jpg) · 38.56743°N, 68.79379°E
- **Same V4 absolute camera: match-26-street-r2c1**: [JPEG Full HD](screenshots/v5-match-match-26-street-r2c1.jpg) · [ракурс V4](../../v4/screenshots/match-26-street-r2c1.jpg) · 38.57811°N, 68.77640°E
- **Same V4 absolute camera: photo-KV07-1111961806**: [JPEG Full HD](screenshots/v5-match-photo-KV07-1111961806.jpg) · [ракурс V4](../../v4/screenshots/photo-KV07-1111961806.jpg) · 38.57752°N, 68.77612°E
- **Same V4 absolute camera: photo-KV08-1111961910**: [JPEG Full HD](screenshots/v5-match-photo-KV08-1111961910.jpg) · [ракурс V4](../../v4/screenshots/photo-KV08-1111961910.jpg) · 38.57401°N, 68.77423°E
- **Same V4 absolute camera: photo-KV03-1107667850**: [JPEG Full HD](screenshots/v5-match-photo-KV03-1107667850.jpg) · [ракурс V4](../../v4/screenshots/photo-KV03-1107667850.jpg) · 38.58098°N, 68.78406°E
- **Same V4 absolute camera: photo-KV11-1108973838**: [JPEG Full HD](screenshots/v5-match-photo-KV11-1108973838.jpg) · [ракурс V4](../../v4/screenshots/photo-KV11-1108973838.jpg) · 38.57806°N, 68.79153°E
- **Same V4 absolute camera: photo-KV14-1111990154**: [JPEG Full HD](screenshots/v5-match-photo-KV14-1111990154.jpg) · [ракурс V4](../../v4/screenshots/photo-KV14-1111990154.jpg) · 38.57247°N, 68.79583°E
- **Same V4 absolute camera: photo-KV16-1111989946**: [JPEG Full HD](screenshots/v5-match-photo-KV16-1111989946.jpg) · [ракурс V4](../../v4/screenshots/photo-KV16-1111989946.jpg) · 38.56794°N, 68.79449°E

## Архитектурный контроль

- **National Museum elevated south view (repeat known V4 supplemental pose recipe)**: [JPEG Full HD](screenshots/v5-museum-elevated-south.jpg) · 38.58086°N, 68.77910°E

## Камеры, привязанные к публичным фото (фото не вложены)

- **Hafiz Sherozi: separate 1.68 m camera on same mapped street, width-sensitive comparison**: [JPEG Full HD](screenshots/v5-photo-hafiz-1111961806.jpg) · 38.57752°N, 68.77612°E
- **Hafiz Sherozi: separate 1.68 m camera on same mapped street, width-sensitive comparison**: [JPEG Full HD](screenshots/v5-photo-hafiz-1111961910.jpg) · 38.57398°N, 68.77431°E
- **Rudaki station / 2026 Mapillary camera**: [JPEG Full HD](screenshots/v5-photo-mapillary-4584253471823640.jpg) · 38.57493°N, 68.78672°E
- **Northwest Khvaydullaev facing south to grade-separated overpass**: [JPEG Full HD](screenshots/v5-photo-underpass-1114098834.jpg) · 38.58397°N, 68.77461°E
- **NW raised bridge ramp northbound; inspect rail and grade**: [JPEG Full HD](screenshots/v5-photo-bridge-ramp-1111961594.jpg) · 38.58308°N, 68.77471°E
- **Foteh Niyozi diverse actual shopfronts / shaded street**: [JPEG Full HD](screenshots/v5-photo-foteh-1116927578.jpg) · 38.58104°N, 68.78536°E
