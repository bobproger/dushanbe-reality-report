# Automotive Reality

**[Скачать обе машины · HIGH · ZIP · 10,4 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/downloads/automotive-reality-HIGH.zip)**

Два самостоятельных GLB с текстурами и четыре рендера в одном архиве. Для просмотра фотографий нажмите на изображение.

## Mercedes-Benz E 200 Kompressor · W211

Рестайлинг 2008 года, Elegance. Чёрный кузов и задний привод.

| | |
| --- | --- |
| [![Передние три четверти](vehicles/mercedes-w211/renders/01_hero2.jpg)](vehicles/mercedes-w211/renders/01_hero2.jpg)<br>Передние три четверти | [![Задние три четверти](vehicles/mercedes-w211/renders/02_tail.jpg)](vehicles/mercedes-w211/renders/02_tail.jpg)<br>Задние три четверти |

**[GLB ULTRA · 24,6 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/models/mercedes-w211_ULTRA.glb) · [GLB HIGH · 9,8 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/models/mercedes-w211_HIGH.glb) · [BLEND · 49,8 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/source/mercedes-w211_MASTER.blend) · [FBX · 21,7 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/mercedes-w211/models/mercedes-w211_ULTRA.fbx)**

[Все ракурсы](vehicles/mercedes-w211/) · [Параметры](vehicles/mercedes-w211/technical.json) · [Мобильные версии](vehicles/mercedes-w211/mobile) · [Коллайдеры](vehicles/mercedes-w211/collision)

## GAC Aion S Plus · JURA

Электротакси Душанбе с передним приводом. Раскраска воспроизведена по фотографиям одного автомобиля. Год указан продавцом, версия Luxury предположительна.

| | |
| --- | --- |
| [![Передние три четверти](vehicles/gac-aion-s-plus/renders/01_hero2.jpg)](vehicles/gac-aion-s-plus/renders/01_hero2.jpg)<br>Передние три четверти | [![Задние три четверти](vehicles/gac-aion-s-plus/renders/02_tail.jpg)](vehicles/gac-aion-s-plus/renders/02_tail.jpg)<br>Задние три четверти |

**[GLB ULTRA · 21,9 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/models/gac-aion-s-plus_ULTRA.glb) · [GLB HIGH · 8,6 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/models/gac-aion-s-plus_HIGH.glb) · [BLEND · 46,3 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/source/gac-aion-s-plus_MASTER.blend) · [FBX · 19,3 МБ](https://raw.githubusercontent.com/bobproger/dushanbe-reality-report/automotive-reality/vehicles/gac-aion-s-plus/models/gac-aion-s-plus_ULTRA.fbx)**

[Все ракурсы](vehicles/gac-aion-s-plus/) · [Параметры](vehicles/gac-aion-s-plus/technical.json) · [Мобильные версии](vehicles/gac-aion-s-plus/mobile) · [Коллайдеры](vehicles/gac-aion-s-plus/collision)

## Импорт в симулятор

В Blender выберите «Файл → Импорт → glTF 2.0». В GLB единица равна метру, вверх +Y, вперёд +Z, влево по автомобилю +X. Начало координат находится на дороге между осями. В иерархии `Vehicle_Root` раздельно управляются двери, капот, багажник, подвеска, поворот и вращение колёс.

Для обычного импорта выбирайте GLB с текстурами PNG. Варианты из каталогов `mobile` требуют декодеров Meshopt и Basis Universal. Исходники BLEND созданы в Blender 4.5 LTS.

Обе машины — визуальные прототипы. Точность поверхностей, внутренняя механика, отделка салонов, крепления и физические параметры требуют дополнительной проверки. Физика и логика приборов не реализованы.

[Источники](docs/sources.json) · [Контрольные суммы SHA-256](SHA256SUMS.txt)

Студийное окружение в BLEND — [Studio Small 09](https://polyhaven.com/a/studio_small_09), Poly Haven, CC0. Изображения машин получены из созданных 3D-моделей. Фотографии третьих лиц не включены. Обозначения марок принадлежат их владельцам.
