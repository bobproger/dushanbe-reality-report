# V5.11 — аттестованные изображения приложения

Исходные реальные фотографии города не перепубликуются. Ниже только app captures; листы FHD сохраняют обе нативные панели 1920×1080. [Отчёт](README.md), [SHA-256 материалов](SHA256SUMS).

## Финальная угловая архитектура — V5.10 → V5.11

**Оба ракурса полного финального build** (не пилот). Те же XYZ и yaw/pitch/FOV в каждой паре, игровая переориентация на башню при приблизительных исходных GPS. Это не калиброванная камера исходной фотографии. Две пары / четыре уникальных original PNG; [позы и хеши](audits/corner-final-pose-hash-verification.json), [6 old/pilot/final кадров и проверка материала](audits/corner-material-runtime.json). Источники [1447150020430507](https://www.mapillary.com/app/?pKey=1447150020430507), [26139224735755178](https://www.mapillary.com/app/?pKey=26139224735755178).

[Открыть полный JPEG 3840×2312](comparison/corner-final-fullhd.jpg)

![Финальные реальные кадры башни V5.10 слева, V5.11 справа](comparison/corner-final-fullhd.jpg)

## Листва — изолированный пилот, не окончательный совместный build

Два строгих native FHD before/after A/B на одинаковой камере, 4 уникальных исходных PNG. Слева старый белый блеск, справа новый локальный материал. [Аудит и точные хеши/ROI](audits/foliage-isolated-render.json).

[Raw GPS приложение (приблизительная source pose)](comparison/foliage-photo-pilot.jpg), [Mapillary референс 1625083775416780](https://www.mapillary.com/app/?pKey=1625083775416780).

![Листва actual GPS pose](comparison/foliage-photo-pilot.jpg)

[Техническая камера с 36 м сдвигом, не фото GPS](comparison/foliage-lod-pilot.jpg)

![Листва LOD контроль](comparison/foliage-lod-pilot.jpg)

## Эксперимент по пакетированию terrain (LOW, не FHD)

У каждой сохранённой пары before/after **абсолютно те же байты исходного PNG** 544×306 и пиксели. Поэтому публикуем по одному самостоятельному оригинальному proof PNG для четырёх сохранённых пар, а не фиктивно разные кадры. Пятая проверка return-south учтена в [runtime-аудите](audits/terrain-isolated-performance.json).

### Южный hotspot 1054→903 calls

[Исходный PNG 544×306, одинаковый before/after](comparison/terrain-south-identical.png)

![Южный hotspot 1054→903 calls](comparison/terrain-south-identical.png)

### Восточный hotspot 945→822 calls

[Исходный PNG 544×306, одинаковый before/after](comparison/terrain-east-identical.png)

![Восточный hotspot 945→822 calls](comparison/terrain-east-identical.png)

### Крупный план покрытия 329→275 calls

[Исходный PNG 544×306, одинаковый before/after](comparison/terrain-paving-identical.png)

![Крупный план покрытия 329→275 calls](comparison/terrain-paving-identical.png)

### Крупный план асфальта 599→506 calls

[Исходный PNG 544×306, одинаковый before/after](comparison/terrain-asphalt-identical.png)

![Крупный план асфальта 599→506 calls](comparison/terrain-asphalt-identical.png)

## 7 самостоятельных диагностических кадров — исключительно V5.10

7 принятых native FHD из 20 запланированных, съёмка остановлена намеренно (exit130), полный сеанс не завершён. 20 исходных наблюдений, остальные 13 source-only без app visual pair. Монтаж уменьшен до 400×225 на панель. [Реестр](audits/independent-v510-review.json).

[Контактный лист](comparison/independent-v510-baseline.jpg)

![7 настоящих кадров V5.10](comparison/independent-v510-baseline.jpg)
