# Поверхности

В каждой папке лежат четыре текстуры и метаданные материала. «Porphyry» — служебное имя розового гранита в сцене. Петрографический анализ на месте не проводился. Покрытие выбрано по визуальным признакам на фотографиях.

| Файл | Данные | Чтение |
|---|---|---|
| BaseColor | Цвет без света сцены | sRGB |
| NormalGL | Касательная нормаль, +Y | Non-Color |
| ORM | R — окклюзия, G — шероховатость, B — металличность | Non-Color |
| Height | Высота для микрорельефа и физического смещения | Non-Color |

Для смещения используется формула `(h - 0.5) * displacement_m`, где `h` нормирована в диапазон от 0 до 1. Масштаб развёртки, размер карты, параметры высоты и контрольные суммы хранятся в `map.json`. В мастер-материалах высота подключена к узлам Bump и Displacement. Геометрическое проявление displacement в Cycles зависит от плотности вершин. На крупных плоских панелях часть рельефа передаётся через нормали.

## Источники и модификации

Все использованные здесь исходные образцы предоставлены по CC0. Колеровка, шероховатость, плотность микрорельефа, загрязнения и компоновка каналов настроены для этой модели. Это аналоги материалов. Конкретные пятна, поры и микротрещины на площади по открытым общим планам не измеряются.

- [ambientCG](https://ambientcg.com/) — [Granite006A](https://ambientcg.com/view?id=Granite006A) 8192², [Granite002A](https://ambientcg.com/view?id=Granite002A), [Granite005B](https://ambientcg.com/view?id=Granite005B) и [Granite001A](https://ambientcg.com/view?id=Granite001A) 4096². Использованы фотограмметрические исходники камня.
- [Concrete Floor 03](https://polyhaven.com/a/concrete_floor_03), Matterfield и Rob Tuytel. Зерно и износ мощения.
- [Smooth Concrete Floor](https://polyhaven.com/a/smooth_concrete_floor), Dimitrios Savva. Только нейтральная вариация яркости для патинирования. Золото и бронза построены вычислительно, их карты не являются сканами металла.
- [Grass Ground](https://polyhaven.com/a/grass_ground) и [Leafy Grass](https://polyhaven.com/a/leafy_grass), Charlotte Baglioni. Газон и почва.
- [Tree Bark 03](https://polyhaven.com/a/tree_bark_03), Rob Tuytel. Кора.
- [Лицензия Poly Haven](https://polyhaven.com/license) и [условия ambientCG](https://docs.ambientcg.com/license/).
