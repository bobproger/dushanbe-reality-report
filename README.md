# Automotive Reality

Две модели для автомобильного симулятора в масштабе 1∶1. Скачайте GLB по ссылкам под изображениями. Все текстуры для этих файлов встроены.

## Mercedes-Benz E 200 Kompressor · W211

![Рендер чёрного Mercedes-Benz E-Class W211](vehicles/mercedes-w211/renders/01_hero2.jpg)

**[Скачать Mercedes W211 · GLB HIGH, 9,8 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/models/mercedes-w211_HIGH.glb)** · [Все ракурсы](vehicles/mercedes-w211/renders)

Рестайлинг, ориентир 2008 года. Чёрный кузов, салон Elegance, задний привод. 108 064 треугольника.

## GAC Aion S Plus · JURA

![Рендер электромобиля такси JURA из Душанбе](vehicles/gac-aion-s-plus/renders/01_hero2.jpg)

**[Скачать Aion S Plus JURA · GLB HIGH, 8,6 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/models/gac-aion-s-plus_HIGH.glb)** · [Все ракурсы](vehicles/gac-aion-s-plus/renders)

Душанбе, электромобиль с передним приводом. Раскраска восстановлена по фотографиям одного такси. 93 042 треугольника.

## Импорт

В Blender выберите «Файл → Импорт → glTF 2.0». Координаты GLB заданы в метрах, вверх +Y, вперёд +Z. Начало координат находится на дороге между осями. В иерархии Vehicle_Root отдельно управляются двери, капот, багажник, поворот, подвеска и вращение колёс.

Это визуальные прототипы по фотографиям и опубликованным размерам. Точное совпадение поверхностей с оригиналами, комплектация Aion, некоторые детали салонов и днища, ход петель и параметры физики требуют проверки. Физика и логика приборов не реализованы. Иллюстрации получены из 3D-моделей в Blender. Обозначения марок принадлежат их владельцам.

[Контрольные суммы SHA-256](SHA256SUMS.txt)

## Файлы для интеграции

| Машина | Максимальное качество GLB | Исходник для Blender | FBX | Все игровые версии |
| --- | --- | --- | --- | --- |
| W211 | [ULTRA](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/models/mercedes-w211_ULTRA.glb) | [MASTER](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/source/mercedes-w211_MASTER.blend) | [FBX](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/models/mercedes-w211_ULTRA.fbx) | [GLB](vehicles/mercedes-w211/models) |
| Aion JURA | [ULTRA](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/models/gac-aion-s-plus_ULTRA.glb) | [MASTER](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/source/gac-aion-s-plus_MASTER.blend) | [FBX](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/models/gac-aion-s-plus_ULTRA.fbx) | [GLB](vehicles/gac-aion-s-plus/models) |

[Технические источники и референсы](sources.json). Студийное освещение для Blender использует [Studio Small 09](https://polyhaven.com/a/studio_small_09) из Poly Haven, CC0. Исходные фотографии третьих лиц в публикацию не входят.
