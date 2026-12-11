# Casita Aurora

App personal (Expo + React Native + TypeScript) para controlar los gastos y el avance de la construcción de una casa. Reemplaza un Excel de control de gastos: las categorías, presupuestos, listas de valores y estructura de datos salen de ahí. **No inventar categorías ni campos nuevos sin pedirlo.**

## Arquitectura

- **Solo web**, instalada en el iPhone con Safari → "Agregar a inicio". Se publica en **GitHub Pages** (`https://IGY2007.github.io/casita-aurora/`) con el workflow `.github/workflows/publicar.yml` en cada push a `main`.
- **Datos**: un único `datos.json` en el repositorio **privado** `IGY2007/casita-aurora-datos`. La app lo lee y escribe con la API de contenidos de GitHub, usando un token fine-grained que el usuario pega una vez en la app (queda en `localStorage`). Cada cambio es un commit, así que el historial del repo es el respaldo.
- **Este repositorio es público**: nunca commitear datos personales (ni la lista de materiales con precios). `datos-privados/` está en `.gitignore`; ahí está `migrar_v2.py`, que cargó la lista inicial en el repo privado.
- Guardar requiere internet. Sin conexión se muestra la última copia guardada en `localStorage`.
- Expo SDK 57 + Expo Router, `web.output: "static"` y `experiments.baseUrl: "/casita-aurora"`. Ver también @AGENTS.md (reglas generales de Expo).

## Pantallas (6 tabs en `src/app/(tabs)/`, en este orden: Inicio, Horas, Gastos, Tareas, Etapas, Envíos)

La app la usa también el papá (poco técnico, usa lentes): priorizar botones grandes, textos cortos y formularios con lo mínimo a la vista. Si se cambia el orden de las tabs o la altura de la barra, actualizar `src/componentes/Tour.tsx`.

**Letra y colores** (`/ajustes`, botón "Aa" en Inicio): tamaño de letra (Normal/Grande/Muy grande) y tema (Automático/Claro/Oscuro), por celular en las preferencias. `src/tema.ts` los lee una vez al abrir la app y al cambiarlos la app se recarga. Por eso: **todo `fontSize`/`lineHeight` va con `tam(n)`** y los colores salen de `colores` (hay tokens para fondos invertidos: `sobreTexto`, `sobreAcento`, `destacado`/`sobreDestacado*` para las tarjetas oscuras, `velo`). Nada de `#FFFFFF` a mano. Listas largas (ej. etapas) en formularios: `Selector` de `formulario.tsx`, no chips; con `destacada` se marca "EN CURSO" la etapa actual (`ChipEnCurso`).

1. **Inicio** (`index.tsx`): botones "Aa" (letra y colores), "?" (guía) y ↻ arriba; accesos grandes (Fichar jornada, Cargar compra, Sacar fotos, Tareas), "Lo próximo", frase motivacional del día (`src/datos/frases.ts`), presupuesto total, cuánto se gastó (materiales + mano de obra), saldo (enviado − pagado: las changas sin pagar cuentan en el gasto pero no se descuentan del saldo), dinero enviado, **fotos de la obra** (`/fotos` galería por etapa —la actual primero— o por mes, con el selector "Las fotos nuevas se guardan en" que arranca en la etapa actual; `/foto?id=&vista=&etapa=` es un visor a pantalla completa que pasa de foto deslizando, en el orden de `gruposGaleria` de `src/datos/fotos.ts`, con panel para editar/borrar), acceso a **Resumen de obra** (`/resumen-obra`: estadísticas de todo y exportación a PDF/HTML/CSV con `src/datos/resumenObra.ts` y `exportar.ts`), tipos de cambio, "Ver la guía de la app" (botón "?" arriba también) e "Invitar a otra persona". Equivale a la hoja "Resumen".
2. **Horas** (`horas.tsx`): jornadas de trabajo, propias (sin costo) y changas (hoja "Horas de trabajo"). Cada jornada tiene etapa (por defecto la etapa actual), modalidad (por horas, día completo o medio día con el precio de `datos.jornal`, editable en `/jornal`) y estado de pago. Arriba, `TarjetaFichaje`: fichar entrada/salida con descansos en el mismo reloj (no cuentan como horas); los fichajes viven en `datos.fichajes` y al terminar abren `/hora?fichaje=...` con las horas calculadas. Debajo, `TarjetaPorPagar`: changas pendientes por persona con "Marcar pagado". `/hora` arranca con tres opciones grandes: Día completo / Medio día (precio del jornal, 8 o 4 horas solas; horario, tipo y costo distinto en "Más opciones") o "Por horas u otro precio" (para un contratado: tipo, horas, horario, tarifa que calcula el costo, moneda). Julius es por defecto "Propio (sin costo)". Los montos en otra moneda muestran su equivalente en pesos (`textoEnPesos`), también en "Por pagar" al marcar pagado. La persona elegida se recuerda por celular (`leerPreferencias().persona`). Al guardar una jornada **nueva de Papá** pregunta "¿Julius también trabajó esta jornada?": si se acepta, guarda en el mismo commit una copia para Julius (Propio, costo 0, pagado).
3. **Gastos** (`gastos.tsx`): compras de materiales (hoja "Materiales"). Los montos se cargan normalmente en ARS. El formulario muestra solo qué, cuánto, moneda, etapa y fecha; el resto va en "Más detalles" (si hay cantidad y no se escribe el precio unitario, se guarda monto ÷ cantidad). Arriba a la derecha, **Lista de compras** (`/lista-compras`): materiales con `en_lista` + `compras_extra` (texto libre), compartible por WhatsApp; recomienda los materiales pendientes de la etapa actual (o la siguiente con algo pendiente, o la que se elija). Tildar algo ofrece cargar el gasto (`/gasto?material=` o `/gasto?nombre=`); comprar un material lo saca de la lista. Tocar un producto abre "Editar producto" (nombre, cantidad, unidad; el resto en `/material`). Mantenerlo apretado y arrastrar lo cambia de lugar (`src/componentes/ListaOrdenable.tsx`, eventos táctiles nativos); el orden se guarda en `datos.orden_compras` (ids de materiales y de compras extra).
4. **Tareas** (`tareas.tsx`): todos los pasos hasta terminar la casa (`datos.tareas`, con etapa opcional y prioridad Alta/Media/Baja). El orden es **paso a paso** (`src/datos/tareas.ts`): por etapa y, dentro de la etapa, el orden del arreglo `datos.tareas` (orden de procedimiento). "Ordenar" muestra flechitas para moverlas dentro de su etapa (`moverTarea`); una tarea nueva o con prioridad cambiada entra antes de las de menor prioridad de su etapa (`ubicarTarea`). Arriba "Lo próximo" (la primera pendiente); vistas "Paso a paso" (numerada) o "Por prioridad"; las hechas se ocultan. Se editan en `/tarea`.
5. **Etapas** (`etapas.tsx`): lista de materiales por etapa. Etapas ordenables (sin fechas), con subtotal, % del total, acumulado, imprevistos (% editable), avance comprado vs. pendiente, tareas hechas y la **etapa actual** (`datos.etapa_actual_id`, marcada "En curso"; es la etapa por defecto de jornadas y gastos nuevos). Tocar una etapa abre `/etapa?id=...` con "Marcar como etapa actual" y tres solapas (Materiales con grupos plegables y filtro "Faltan comprar", Tareas, Fotos y trabajo): el checklist de tareas (al terminar todas las de la etapa actual propone pasar a la siguiente), el trabajo hecho en la etapa, sus materiales agrupados y el casillero de comprado: al marcarlo pregunta si se añade a gastos y abre `/gasto?material=...` precargado (el monto pagado se escribe a mano, nunca cantidad × precio).
6. **Envíos** (`transferencias.tsx`): dinero enviado a Papá/Mamá: cuánto salió, cuánto llegó y para qué (hoja "Transferencias").

**Guía (tour)**: `src/componentes/Tour.tsx` (`TourProvider` en el layout raíz, `useTour().empezar`). Recorre las tabs con una tarjeta y un círculo que marca la tab o el botón flotante. Sale sola la primera vez en cada celular (`tourVisto` en las preferencias de `almacenamientoLocal.ts`).

**Acceso para otra persona**: `/invitar` comprueba un token nuevo creado para esa persona y arma un mensaje (link de la app + código `CASITA-…`, ver `src/datos/acceso.ts`) para mandar por WhatsApp. `PantallaConexion` acepta ese código pegado (aunque venga dentro del mensaje entero); usuario/repo/token a mano quedan en "Más opciones". El código contiene el token: nunca loguearlo ni commitearlo.

**Fotos**: `src/datos/fotos.ts` achica cada imagen (JPEG de 1600 px) y la sube como archivo al repo privado (`fotos/AAAA-MM/<id>.jpg`, con `subirArchivo`/`descargarArchivo`/`borrarArchivo` de `github.ts`); `datos.fotos` guarda fecha, etapa, descripción y ruta. Las imágenes se descargan con el token (no son públicas) y se cachean en memoria. Componentes en `src/componentes/fotos.tsx` (`ImagenFoto`, `HileraFotos`, `useSubirFotos`).

**Gastos y etapas están conectados**: un material comprado y vinculado a un gasto (`gasto_id`) cuenta en la etapa lo pagado realmente (convertido a USD) en vez del estimado; los gastos de una etapa que no están vinculados a ningún material aparecen en el grupo plegable "Compras fuera de la lista" y también suman. En el formulario de gasto, "Material de la lista" permite vincular/desvincular. El subtotal de etapa es "proyectado" (pagado + estimado de lo pendiente + otros gastos) y se compara con el estimado original de la lista.

Etapas y materiales son 100% editables desde la app: **no hardcodear etapas, materiales ni precios**. Los gastos usan el nombre de la etapa como `categoria` (o "Otros"); al renombrar una etapa se actualizan sus gastos.

## Código

- `src/datos/tipos.ts`: estructura de `datos.json` (`BaseDatos` v7: etapas, etapa_actual_id, materiales (con `en_lista`), tareas, fotos, imprevistos_porcentaje, gastos, horas_trabajo, transferencias, tipos_cambio, cotizacion, jornal, fichajes, compras_extra, orden_compras) y listas de valores permitidos (hoja "Config").
- `src/datos/cotizaciones.ts` + `src/componentes/useCotizacionDiaria.ts`: si `cotizacion.automatica`, una vez por día al abrir la app trae el dólar (dolarapi.com, blue/oficial/MEP, precio de venta) y cruza EUR y NOK con open.er-api.com. Se configura en `/tipos-cambio`.
- `src/datos/migracion.ts`: `normalizarDatos` lleva cualquier versión (v1 o campos faltantes) al formato actual; se aplica al leer de GitHub y de la copia local. Si cambia el esquema, subir `version` y agregar la conversión acá.
- `src/datos/github.ts`: leer y escribir `datos.json` (base64 UTF-8, `sha` para evitar pisar cambios).
- `src/datos/almacenamientoLocal.ts`: configuración de GitHub y copia offline en `localStorage`.
- `src/datos/DatosProvider.tsx`: contexto `useDatos()`. Para modificar datos, usar siempre `guardar(mutar, mensaje)`: aplica el cambio al instante (optimista), relee la última versión de GitHub, vuelve a aplicar `mutar` y hace el commit; si falla, revierte. Por eso `mutar` tiene que ser una función pura que funcione sobre cualquier versión.
- `src/datos/formato.ts`: fechas, números en formato argentino (punto = miles, coma = decimales), `formatoMoneda` e IDs.
- `src/datos/calculos.ts`: `calcularLista` (por etapa: `ValorMaterial` con estimado/real, otros gastos, subtotal proyectado en USD sin los "ya disponible", estimado original, ahorro en lo comprado, %, acumulado, imprevistos, comprado/pendiente), `calcularResumen` (presupuesto = total general de la lista) y conversión con `tipos_cambio`.
- `src/app/etapa.tsx` (detalle), `etapa-editar.tsx`, `material.tsx` (precio por unidad o total: el total se divide por la cantidad y se guarda el unitario), `tarea.tsx`, `imprevistos.tsx`: lista de materiales y tareas.
- `src/app/gasto.tsx`, `hora.tsx`, `transferencia.tsx`, `tipos-cambio.tsx`, `jornal.tsx`: formularios modales (`?id=` para editar). Usan `src/componentes/formulario.tsx` (Formulario, Seccion, Campo, Opciones, Acciones, `MasOpciones` para esconder lo opcional), `CampoFecha.tsx` y `useGuardado.ts` (guarda, muestra el aviso y vuelve).
- `src/componentes/Lista.tsx`: listas de las tabs agrupadas por mes, con botón flotante "+" con texto (`etiquetaBoton`, ej. "Cargar compra"); tocar una fila abre su formulario.

## Diseño

- Todo color, radio, sombra y estilo de texto sale de `src/tema.ts` (claro con negro como el logo u oscuro, acento verde-aurora `#2BB39A`). No hardcodear colores nuevos; tamaños de letra con `tam()`.
- Componentes base en `src/componentes/`: `Tarjeta` (con animación de entrada), `BotonTactil`/`Tactil` (escala al tocar), `BotonFlotante`, `BarraProgreso`, `FilaRegistro`, `Encabezado`, `Aviso` (`useAviso()`), `iconos.ts` (ícono por categoría, Ionicons).
- `Dialogo` (modal con opciones; Alert/confirm no andan en web), `Casilla` (checkbox con rebote), `AnimacionInicio` (logo al abrir la app, mínimo 1,7 s y hasta que cargan los datos).
- Animaciones con `Animated` de React Native y `useNativeDriver: false` (es web).
- Las pantallas de tabs no usan header: dibujan su propio `Encabezado` respetando `useSafeAreaInsets()`.
- `src/app/+html.tsx` y `public/`: ícono y manifest para la pantalla de inicio del iPhone. `BASE` en `+html.tsx` debe coincidir con `baseUrl`.

Monedas: ARS, USD, EUR, NOK. Fechas en texto ISO `AAAA-MM-DD`. Cada material guarda su precio estimado con su propia `moneda` (los nuevos en ARS por defecto); los totales de etapas y el presupuesto se muestran en USD convirtiendo con `tipos_cambio` (`aUSD`, `totalMaterialUSD`). Si falta un tipo de cambio, ese material no suma y se avisa (`incompleto`). Los IDs son UUID (`crypto.randomUUID()`).

## Convenciones

- TypeScript estricto (`strict` + `noUncheckedIndexedAccess`). Nada de `any`.
- Solo componentes funcionales y hooks.
- Comentarios, nombres de variables, funciones y UI en español.
- Rutas solo en `src/app/`; el resto del código va fuera (`src/datos/`, `src/componentes/`). Importar con el alias `@/` (= `src/`).
- Antes de dar algo por terminado: `npm run typecheck` y `npx expo export --platform web`.

## Comandos

```bash
npx expo start --web             # desarrollo en el navegador
npm run typecheck                # chequeo de tipos
npx expo export --platform web   # compilación a dist/ (lo mismo que hace el workflow)
```
