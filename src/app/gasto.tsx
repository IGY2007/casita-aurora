// Formulario de gasto: nuevo (sin id), edición (/gasto?id=...) o desde la lista de materiales
// (/gasto?material=...), con los datos del material precargados y el gasto vinculado a él.
// /gasto?nombre=... precarga solo el nombre (desde la lista de compras).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { CampoFecha } from '@/componentes/CampoFecha';
import { Acciones, Campo, Formulario, MasOpciones, Opciones, Seccion, Selector } from '@/componentes/formulario';
import { Tarjeta } from '@/componentes/Tarjeta';
import { useGuardado } from '@/componentes/useGuardado';
import { totalMaterial, totalMaterialUSD } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { esFechaValida, formatoMoneda, hoyISO, nuevoId, numeroATexto, parsearNumero, simboloMoneda, textoONull } from '@/datos/formato';
import { CATEGORIA_OTROS, ESTADOS_GASTO, MONEDAS, UNIDADES_SUGERIDAS, type EstadoGasto, type Gasto, type Moneda } from '@/datos/tipos';
import { colores, espacio, tam, texto } from '@/tema';

export default function FormularioGasto() {
  const params = useLocalSearchParams<{ id?: string; material?: string; nombre?: string }>();
  const { datos } = useDatos();
  const existente = datos?.gastos.find((g) => g.id === params.id);
  // Material de la lista desde el que se carga este gasto (solo al crear).
  const desdeLista = existente ? undefined : datos?.materiales.find((m) => m.id === params.material);
  const etapaDeLista = datos?.etapas.find((e) => e.id === desdeLista?.etapa_id);
  const estimadoUSD = desdeLista && desdeLista.moneda !== 'USD' ? totalMaterialUSD(desdeLista, datos?.tipos_cambio ?? []) : null;
  // Categorías = etapas de la lista + "Otros"; si el gasto tiene una etapa que ya no existe, se conserva.
  const categorias = [...new Set([...(datos?.etapas ?? []).map((e) => e.nombre), CATEGORIA_OTROS, ...(existente ? [existente.categoria] : [])])];

  const [fecha, setFecha] = useState(existente?.fecha ?? hoyISO());
  // Un gasto nuevo va por defecto a la etapa en la que se está trabajando.
  const etapaActual = datos?.etapas.find((e) => e.id === datos.etapa_actual_id);
  const [categoria, setCategoria] = useState<string | null>(existente?.categoria ?? etapaDeLista?.nombre ?? etapaActual?.nombre ?? null);
  const [material, setMaterial] = useState(existente?.material ?? desdeLista?.nombre ?? params.nombre ?? '');
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? desdeLista?.grupo ?? '');
  const [cantidad, setCantidad] = useState(numeroATexto(existente?.cantidad ?? desdeLista?.cantidad ?? null));
  const [unidad, setUnidad] = useState(existente?.unidad ?? desdeLista?.unidad ?? '');
  // El monto pagado se escribe a mano: nunca se calcula como cantidad × precio unitario.
  const [monto, setMonto] = useState(numeroATexto(existente?.monto ?? null));
  const [precioUnitario, setPrecioUnitario] = useState(numeroATexto(existente?.precio_unitario ?? null));
  const [moneda, setMoneda] = useState<Moneda | null>(existente?.moneda ?? 'ARS');
  const [proveedor, setProveedor] = useState(existente?.proveedor ?? '');
  const [estado, setEstado] = useState<EstadoGasto | null>(existente?.estado ?? (desdeLista ? 'Comprado' : null));
  const [notas, setNotas] = useState(existente?.notas ?? desdeLista?.observaciones ?? '');
  // Material de la lista al que corresponde este gasto: en la etapa cuenta lo pagado en vez del estimado.
  const vinculadoAntes = existente ? datos?.materiales.find((m) => m.gasto_id === existente.id) : undefined;
  const [materialId, setMaterialId] = useState<string | null>(vinculadoAntes?.id ?? desdeLista?.id ?? null);
  const { guardando, error, setError, ejecutar } = useGuardado('/gastos');
  // Los detalles opcionales arrancan abiertos si el gasto ya tiene alguno (o viene de la lista).
  const conDetalles = Boolean(
    desdeLista ||
      vinculadoAntes ||
      (existente?.cantidad ?? null) !== null ||
      existente?.proveedor ||
      existente?.precio_unitario ||
      existente?.estado ||
      existente?.descripcion ||
      existente?.notas,
  );

  // Materiales de la etapa elegida que se pueden vincular: los "a comprar" sin otro gasto ya vinculado.
  const idsGastos = new Set((datos?.gastos ?? []).map((g) => g.id));
  const etapaElegida = datos?.etapas.find((e) => e.nombre === categoria);
  const vinculables = (datos?.materiales ?? []).filter(
    (m) =>
      m.etapa_id === etapaElegida?.id &&
      !m.disponible &&
      (m.gasto_id === null || !idsGastos.has(m.gasto_id) || m.gasto_id === existente?.id),
  );
  // Si se cambia de etapa, el material elegido de otra etapa deja de valer.
  const materialVinculado = vinculables.find((m) => m.id === materialId) ?? null;
  // Etiqueta única por material (puede haber nombres repetidos en distintos grupos).
  const etiquetaMaterial = (m: (typeof vinculables)[number]) =>
    vinculables.filter((x) => x.nombre === m.nombre).length > 1 && m.grupo ? `${m.nombre} (${m.grupo})` : m.nombre;

  const cantidadNum = parsearNumero(cantidad);
  const montoNum = parsearNumero(monto);
  const unitarioCalculado = cantidadNum && cantidadNum > 0 && montoNum !== null ? Math.round((montoNum / cantidadNum) * 100) / 100 : null;

  function guardar() {
    if (!esFechaValida(fecha)) return setError('Elegí una fecha válida.');
    if (!categoria) return setError('Elegí la etapa.');
    if (!material.trim()) return setError('Escribí qué material compraste.');
    if (montoNum === null) return setError('Escribí el monto pagado (por ejemplo 248.000).');
    if (!moneda) return setError('Elegí la moneda.');
    if (precioUnitario.trim() && parsearNumero(precioUnitario) === null) return setError('El precio unitario no es un número válido.');

    const gasto: Gasto = {
      id: existente?.id ?? nuevoId(),
      fecha,
      categoria,
      material: material.trim(),
      descripcion: textoONull(descripcion),
      cantidad: parsearNumero(cantidad),
      unidad: textoONull(unidad),
      monto: montoNum,
      moneda,
      // Si no se escribió el precio unitario, sale de dividir lo pagado por la cantidad.
      precio_unitario: parsearNumero(precioUnitario) ?? unitarioCalculado,
      proveedor: textoONull(proveedor),
      estado,
      notas: textoONull(notas),
    };
    void ejecutar(
      (d) => ({
        ...d,
        gastos: existente ? d.gastos.map((g) => (g.id === gasto.id ? gasto : g)) : [...d.gastos, gasto],
        // El material elegido queda comprado y vinculado (no se vuelve a preguntar); si antes estaba
        // vinculado otro material a este gasto, vuelve a pendiente.
        materiales: d.materiales.map((m) => {
          if (m.id === materialVinculado?.id) return { ...m, comprado: true, gasto_id: gasto.id, en_lista: false };
          if (m.gasto_id === gasto.id) return { ...m, comprado: false, gasto_id: null };
          return m;
        }),
      }),
      `${existente ? 'Editar' : 'Nuevo'} gasto: ${gasto.material}`,
      existente ? 'Gasto actualizado' : 'Gasto guardado',
    );
  }

  function eliminar() {
    if (!existente) return;
    void ejecutar(
      (d) => ({
        ...d,
        gastos: d.gastos.filter((g) => g.id !== existente.id),
        // El material sigue comprado, pero vuelve a contar su precio estimado.
        materiales: d.materiales.map((m) => (m.gasto_id === existente.id ? { ...m, gasto_id: null } : m)),
      }),
      `Eliminar gasto: ${existente.material}`,
      'Gasto eliminado',
    );
  }

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} onEliminar={existente ? eliminar : undefined} />}>
      <Stack.Screen options={{ title: existente ? 'Editar gasto' : 'Nuevo gasto' }} />
      {desdeLista && (
        <Tarjeta estilo={{ flexDirection: 'row', gap: espacio(3), alignItems: 'center', backgroundColor: colores.acentoSuave }}>
          <Ionicons name="list-outline" size={22} color={colores.acento} />
          <View style={{ flex: 1 }}>
            <Text style={[texto.cuerpo, { fontWeight: '600' }]}>Desde la lista de materiales</Text>
            <Text style={[texto.secundario, { fontSize: tam(13) }]}>
              {desdeLista.precio_unitario !== null
                ? `Precio estimado: ${formatoMoneda(totalMaterial(desdeLista), desdeLista.moneda)}${
                    estimadoUSD !== null ? ` (≈ ${formatoMoneda(estimadoUSD, 'USD')})` : ''
                  }, solo de referencia. Escribí lo que pagaste realmente, en la moneda que pagaste.`
                : 'Escribí lo que pagaste realmente, en la moneda que pagaste.'}
            </Text>
          </View>
        </Tarjeta>
      )}
      <Seccion titulo="¿Qué compraste?">
        <Campo etiqueta="Material" valor={material} onCambio={setMaterial} placeholder="Ej: Hormigón H21" />
        <Campo etiqueta="¿Cuánto pagaste?" valor={monto} onCambio={setMonto} teclado="decimal-pad" placeholder="0" prefijo={simboloMoneda(moneda)} />
        <Opciones etiqueta="Moneda" opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
        <Selector etiqueta="Etapa" opciones={categorias} valor={categoria} onCambio={setCategoria} textoVacio="Elegí la etapa" destacada={etapaActual?.nombre} />
        <CampoFecha etiqueta="Fecha" valor={fecha} onCambio={setFecha} />
        <MasOpciones inicialAbierto={conDetalles}>
          {vinculables.length > 0 && (
            <View style={{ gap: espacio(2) }}>
              <Selector
                etiqueta="Material de la lista"
                opciones={vinculables.map(etiquetaMaterial)}
                valor={materialVinculado ? etiquetaMaterial(materialVinculado) : null}
                onCambio={(e) => setMaterialId(vinculables.find((m) => etiquetaMaterial(m) === e)?.id ?? null)}
                opcional
                textoVacio="No está en la lista"
                textoNinguna="No está en la lista"
              />
              <Text style={[texto.secundario, { fontSize: tam(12) }]}>
                {materialVinculado
                  ? `En la etapa, ${materialVinculado.nombre} va a contar lo que pagaste en lugar del precio estimado.`
                  : 'Si corresponde a un material de la lista, elegilo. Si no, el gasto igual suma en la etapa como "otro gasto".'}
              </Text>
            </View>
          )}
          <Campo etiqueta="Cantidad" valor={cantidad} onCambio={setCantidad} teclado="decimal-pad" placeholder="Opcional" />
          <Campo etiqueta="Unidad" valor={unidad} onCambio={setUnidad} placeholder="Opcional" />
          <Opciones
            opciones={UNIDADES_SUGERIDAS}
            valor={(UNIDADES_SUGERIDAS as readonly string[]).includes(unidad) ? (unidad as (typeof UNIDADES_SUGERIDAS)[number]) : null}
            onCambio={(u) => setUnidad(u ?? '')}
            opcional
          />
          <Campo
            etiqueta="Precio unitario"
            valor={precioUnitario}
            onCambio={setPrecioUnitario}
            teclado="decimal-pad"
            placeholder={unitarioCalculado !== null ? `${numeroATexto(unitarioCalculado)} (se calcula solo)` : 'Opcional'}
            prefijo={simboloMoneda(moneda)}
          />
          <Campo etiqueta="Proveedor" valor={proveedor} onCambio={setProveedor} placeholder="Opcional" />
          <Opciones etiqueta="Estado" opciones={ESTADOS_GASTO} valor={estado} onCambio={setEstado} opcional />
          <Campo etiqueta="Descripción" valor={descripcion} onCambio={setDescripcion} placeholder="Opcional" />
          <Campo etiqueta="Notas" valor={notas} onCambio={setNotas} placeholder="Opcional" multilinea />
        </MasOpciones>
      </Seccion>
    </Formulario>
  );
}
