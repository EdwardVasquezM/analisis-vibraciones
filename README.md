# Análisis de vibraciones

Aplicación web educativa para calcular la respuesta temporal de un sistema lineal de **un grado de libertad** con masa, amortiguamiento viscoso y rigidez. Forma parte del portafolio público de ingeniería estructural.

## Uso

1. Descarga o clona el repositorio y abre `index.html` en un navegador.
2. Ingresa las propiedades del sistema, condiciones iniciales, carga y parámetros de tiempo.
3. Pulsa **Calcular Respuesta**.
4. Consulta desplazamiento, velocidad y métricas; exporta los resultados con **Descargar CSV** o **Descargar Gráfico**.

No requiere compilación ni instalación de paquetes. Chart.js y la fuente Outfit se cargan desde servicios externos, por lo que la visualización completa necesita conexión a Internet.

## Modelo implementado

`m x'' + c x' + k x = F0 sin(ω t)`

El código integra el sistema mediante Runge–Kutta de cuarto orden con paso fijo. Calcula `ωn = sqrt(k/m)`, `Tn = 2π/ωn` y `ζ = c/(2 sqrt(k m))`.

| Entrada | Unidad |
|---|---|
| Masa m | kg |
| Rigidez k | N/m |
| Amortiguamiento c | N·s/m |
| Posición inicial | mm |
| Velocidad inicial | mm/s |
| Amplitud de fuerza F0 | N |
| Frecuencia angular de fuerza ω | rad/s |
| Tiempo total y paso | s |

El cálculo interno utiliza metros y segundos. Gráficos y CSV presentan desplazamiento en mm y velocidad en mm/s. La frecuencia introducida es angular, no Hz.

## Estructura

- `index.html`: formulario e interfaz.
- `script.js`: integración, métricas, gráficos y exportación.
- `style.css`: presentación visual.
- [Organización y revisión](docs/ORGANIZACION.md): hallazgos y mejoras pendientes.

## Límites conocidos

La revisión del código detectó validaciones únicamente para masa y paso de tiempo positivos. No existe una comprobación completa de entradas finitas, rigidez, amortiguamiento, duración, estabilidad numérica o número máximo de pasos. Introducir datos inválidos o una cantidad excesiva de pasos puede producir resultados inválidos o bloquear la página.

Usar masa y rigidez positivas, amortiguamiento no negativo, tiempos positivos y entradas finitas. El integrador usa `ceil(tMax/dt)`, por lo que el último instante puede superar la duración solicitada. Reducir el paso y comparar resultados antes de interpretar máximos.

Este modelo no representa por sí solo una estructura de múltiples grados de libertad, excitación sísmica de base, no linealidad, daño ni una comprobación normativa.

## Cómo verificar los resultados

Como prueba manual propuesta, usar m = 10 kg, k = 1000 N/m, c = 0, F0 = 0, x0 = 50 mm y v0 = 0. La referencia analítica es `x(t) = 50 cos(10t) mm`, `v(t) = -500 sin(10t) mm/s`, con ωn = 10 rad/s y Tn ≈ 0,628319 s.

Comparar el CSV con esa referencia usando pasos de 0,01 y 0,005 s, registrar el error máximo y comprobar su reducción. Esta prueba está documentada como procedimiento pendiente; no se ha ejecutado en esta revisión organizativa.

## Autoría y reutilización

Proyecto de Edward Vásquez Morales. No se encontró un archivo de licencia; confirmar las condiciones antes de redistribuir el código.
