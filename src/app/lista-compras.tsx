// Lista de compras (desde Gastos): lo que hay que comprar, compartible por WhatsApp. Abajo recomienda los
// materiales pendientes de la etapa elegida (por defecto la actual) para agregarlos con un toque.
// Los materiales se marcan con `en_lista`; lo que no está en la lista de materiales va en `compras_extra`.
// Tocar un producto lo edita; mantenerlo apretado y arrastrarlo lo cambia de lugar (`orden_compras`).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useAviso } from '@/componentes/Aviso';
import { BotonTactil, Tactil } from '@/componentes/BotonTactil';
import { Casilla } from '@/componentes/Casilla';
import { Dialogo } from '@/componentes/Dialogo';
import { Campo, Selector } from '@/componentes/formulario';
import { ListaOrdenable } from '@/componentes/ListaOrdenable';
import { Tarjeta } from '@/componentes/Tarjeta';
import { aUSD, totalMaterial } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { formatoMoneda, nuevoId, numeroATexto, parsearNumero, textoONull } from '@/datos/formato';
import type { BaseDatos, CompraExtra, MaterialLista } from '@/datos/tipos';
import { colores, espacio, radios, sombra, tam, texto } from '@/tema';

const cantidadTexto = (m: MaterialLista) => (m.cantidad !== null ? `${numeroATexto(m.cantidad)} ${m.unidad ?? ''}`.trim() : null);

// Material pendiente de comprar (ni comprado ni "ya disponible").
const pendiente = (m: MaterialLista) => !m.comprado && !m.disponible;

function Titulo({ children, derecha }: { children: string; derecha?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio(3), paddingHorizontal: espacio(1) }}>
      <Text style={[texto.etiqueta, { flex: 1 }]}>{children}</Text>
      {derecha && <Text style={texto.etiqueta}>{derecha}</Text>}
    </View>
  );
}

type Item = MaterialLista | CompraExtra;
const esMaterial = (x: Item): x is MaterialLista => 'etapa_id' in x;
const nombreItem = (x: Item) => (esMaterial(x) ? x.nombre : x.texto);

// Editar un producto de la lista: nombre y (si es un material) cantidad; el resto, en el formulario del material.
function EditarProducto({ item, onCerrar, onGuardar }: { item: Item | null; onCerrar: () => void; onGuardar: (nombre: string, cantidad: number | null, unidad: string | null) => void }) {
  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);
  // Al abrir con otro producto se cargan sus datos.
  if (item && abierto !== item.id) {
    setAbierto(item.id);
    setNombre(nombreItem(item));
    setCantidad(esMaterial(item) ? numeroATexto(item.cantidad) : '');
    setUnidad(esMaterial(item) ? (item.unidad ?? '') : '');
  }
  const material = item && esMaterial(item) ? item : null;
  const cerrar = () => {
    setAbierto(null);
    onCerrar();
  };
  return (
    <Modal visible={item !== null} transparent animationType="fade" onRequestClose={cerrar}>
      <Pressable onPress={cerrar} style={{ flex: 1, backgroundColor: colores.velo, justifyContent: 'center', padding: espacio(6) }}>
        <Pressable onPress={() => {}}>
          <View style={{ backgroundColor: colores.tarjeta, borderRadius: radios.tarjeta + 4, padding: espacio(5), gap: espacio(4), ...sombra }}>
            <Text style={[texto.subtitulo, { fontSize: tam(19) }]}>Editar producto</Text>
            <Campo etiqueta="Nombre" valor={nombre} onCambio={setNombre} />
            {material && (
              <View style={{ flexDirection: 'row', gap: espacio(3) }}>
                <View style={{ flex: 1 }}>
                  <Campo etiqueta="Cantidad" valor={cantidad} onCambio={setCantidad} teclado="decimal-pad" placeholder="Opcional" />
                </View>
                <View style={{ flex: 1 }}>
                  <Campo etiqueta="Unidad" valor={unidad} onCambio={setUnidad} placeholder="Ej: bolsa" />
                </View>
              </View>
            )}
            <BotonTactil
              titulo="Guardar"
              icono="checkmark"
              deshabilitado={!nombre.trim()}
              onPress={() => {
                onGuardar(nombre.trim(), parsearNumero(cantidad), textoONull(unidad));
                setAbierto(null);
              }}
            />
            {material && (
              <Tactil
                onPress={() => {
                  cerrar();
                  router.push({ pathname: '/material', params: { id: material.id } });
                }}
                estilo={{ alignItems: 'center', paddingVertical: espacio(1) }}
              >
                <Text style={{ fontSize: tam(15), fontWeight: '600', color: colores.acento }}>Cambiar precio, etapa y más</Text>
              </Tactil>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function PantallaListaCompras() {
  const { datos, guardar } = useDatos();
  const avisar = useAviso();
  const [nuevo, setNuevo] = useState('');
  const [comprando, setComprando] = useState<Item | null>(null);
  const [editando, setEditando] = useState<Item | null>(null);
  // Se recomienda la etapa actual o, si ahí no falta nada, la siguiente que tenga cosas por comprar.
  const desdeActual = datos ? datos.etapas.slice(Math.max(0, datos.etapas.findIndex((e) => e.id === datos.etapa_actual_id))) : [];
  const etapaInicial = desdeActual.find((e) => datos?.materiales.some((m) => m.etapa_id === e.id && pendiente(m) && !m.en_lista)) ?? desdeActual[0];
  const [etapaId, setEtapaId] = useState<string | null>(etapaInicial?.id ?? null);
  if (!datos) return null;

  const tipos = datos.tipos_cambio;
  const nombreEtapa = (id: string) => datos.etapas.find((e) => e.id === id)?.nombre ?? '';
  const posEtapa = new Map(datos.etapas.map((e, i) => [e.id, i]));
  const enLista = datos.materiales.filter((m) => m.en_lista && pendiente(m)).sort((a, b) => (posEtapa.get(a.etapa_id) ?? 0) - (posEtapa.get(b.etapa_id) ?? 0));
  const extras = datos.compras_extra;
  const cantidadItems = enLista.length + extras.length;
  // Orden elegido a mano (lo que no está en orden_compras, al final en su orden de siempre).
  const posicion = new Map(datos.orden_compras.map((id, i) => [id, i]));
  const items: Item[] = [...enLista, ...extras]
    .map((x, i) => ({ x, i }))
    .sort((a, b) => (posicion.get(a.x.id) ?? 1e6 + a.i) - (posicion.get(b.x.id) ?? 1e6 + b.i))
    .map(({ x }) => x);
  const sugeridos = datos.materiales.filter((m) => m.etapa_id === etapaId && pendiente(m) && !m.en_lista);
  const etapaElegida = datos.etapas.find((e) => e.id === etapaId);
  const esActual = etapaId === datos.etapa_actual_id;

  // Estimado de lo que hay en la lista, en dólares (solo materiales con precio).
  const estimadoUSD = enLista.reduce((s, m) => s + (m.precio_unitario === null ? 0 : (aUSD(totalMaterial(m), m.moneda, tipos) ?? 0)), 0);

  function cambiar(mutar: (d: BaseDatos) => BaseDatos, mensaje: string, aviso?: string) {
    guardar(mutar, mensaje)
      .then(() => aviso && avisar(aviso))
      .catch((e: unknown) => avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó'));
  }

  function agregarMateriales(ids: string[]) {
    const set = new Set(ids);
    cambiar((d) => ({ ...d, materiales: d.materiales.map((m) => (set.has(m.id) ? { ...m, en_lista: true } : m)) }), `Lista de compras: agregar ${ids.length}`, ids.length > 1 ? `${ids.length} cosas agregadas` : undefined);
  }

  function quitarMaterial(m: MaterialLista) {
    cambiar((d) => ({ ...d, materiales: d.materiales.map((x) => (x.id === m.id ? { ...x, en_lista: false } : x)) }), `Lista de compras: quitar ${m.nombre}`);
  }

  function agregarExtra() {
    const textoNuevo = nuevo.trim();
    if (!textoNuevo) return;
    const item: CompraExtra = { id: nuevoId(), texto: textoNuevo };
    setNuevo('');
    cambiar((d) => ({ ...d, compras_extra: [...d.compras_extra, item] }), `Lista de compras: agregar ${textoNuevo}`);
  }

  function quitarExtra(item: CompraExtra) {
    cambiar((d) => ({ ...d, compras_extra: d.compras_extra.filter((x) => x.id !== item.id) }), `Lista de compras: quitar ${item.texto}`);
  }

  function ordenar(ids: string[]) {
    cambiar((d) => ({ ...d, orden_compras: ids }), 'Lista de compras: cambiar el orden');
  }

  function editar(item: Item, nombre: string, cantidad: number | null, unidad: string | null) {
    setEditando(null);
    if (esMaterial(item)) {
      cambiar((d) => ({ ...d, materiales: d.materiales.map((m) => (m.id === item.id ? { ...m, nombre, cantidad, unidad } : m)) }), `Editar material: ${nombre}`, 'Guardado');
    } else {
      cambiar((d) => ({ ...d, compras_extra: d.compras_extra.map((x) => (x.id === item.id ? { ...x, texto: nombre } : x)) }), `Lista de compras: ${nombre}`, 'Guardado');
    }
  }

  // "Ya lo compré": se carga lo que se pagó (el gasto lo saca de la lista) o solo se tacha.
  function comprado(cargarGasto: boolean) {
    const item = comprando;
    setComprando(null);
    if (!item) return;
    if (esMaterial(item)) {
      if (cargarGasto) return router.push({ pathname: '/gasto', params: { material: item.id } });
      cambiar((d) => ({ ...d, materiales: d.materiales.map((x) => (x.id === item.id ? { ...x, comprado: true, en_lista: false } : x)) }), `Comprado: ${item.nombre}`, 'Marcado como comprado');
    } else {
      quitarExtra(item);
      if (cargarGasto) router.push({ pathname: '/gasto', params: { nombre: item.texto } });
    }
  }

  async function compartir() {
    const lineas = items.map((x) => (esMaterial(x) ? `• ${x.nombre}${cantidadTexto(x) ? ` (${cantidadTexto(x)})` : ''}` : `• ${x.texto}`));
    const mensaje = `🛒 Lista de compras – Casita Aurora\n\n${lineas.join('\n')}`;
    try {
      if (typeof navigator.share === 'function') await navigator.share({ text: mensaje });
      else {
        await navigator.clipboard.writeText(mensaje);
        avisar('Lista copiada');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) avisar('No se pudo compartir');
    }
  }

  const filaBorde = (i: number) => (i > 0 ? { borderTopWidth: 1, borderColor: colores.borde } : null);

  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <Stack.Screen
        options={{
          headerRight: () =>
            cantidadItems > 0 ? (
              <Tactil onPress={() => void compartir()} estilo={{ padding: espacio(2), marginRight: espacio(2) }}>
                <Ionicons name="share-outline" size={22} color={colores.texto} accessibilityLabel="Compartir lista" />
              </Tactil>
            ) : null,
        }}
      />
      <ScrollView contentContainerStyle={{ padding: espacio(4), paddingBottom: espacio(10), gap: espacio(4) }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: espacio(2) }}>
          <Titulo derecha={cantidadItems ? String(cantidadItems) : undefined}>Para comprar</Titulo>
          <Tarjeta estilo={{ paddingVertical: espacio(1) }}>
            {cantidadItems === 0 && (
              <View style={{ alignItems: 'center', paddingVertical: espacio(6), gap: espacio(2) }}>
                <Ionicons name="cart-outline" size={40} color={colores.textoTenue} />
                <Text style={[texto.secundario, { textAlign: 'center' }]}>La lista está vacía.{'\n'}Agregá cosas de las sugerencias de abajo.</Text>
              </View>
            )}
            <ListaOrdenable
              items={items}
              clave={(x) => x.id}
              onOrdenar={ordenar}
              render={(item, i, arrastrando) => {
                const m = esMaterial(item) ? item : null;
                return (
                  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3) }, arrastrando ? { paddingHorizontal: espacio(2) } : filaBorde(i)]}>
                    <Casilla marcada={false} onPress={() => setComprando(item)} etiqueta={`Ya lo compré: ${nombreItem(item)}`} />
                    <Tactil onPress={() => setEditando(item)} estiloContenedor={{ flex: 1, minWidth: 0 }}>
                      <Text style={texto.cuerpo}>{nombreItem(item)}</Text>
                      {m && (
                        <Text style={[texto.secundario, { fontSize: tam(13) }]} numberOfLines={1}>
                          {[cantidadTexto(m), m.precio_unitario !== null ? `≈ ${formatoMoneda(totalMaterial(m), m.moneda)}` : null, nombreEtapa(m.etapa_id)].filter(Boolean).join(' · ')}
                        </Text>
                      )}
                    </Tactil>
                    {arrastrando ? (
                      <Ionicons name="reorder-three" size={26} color={colores.textoSecundario} style={{ padding: espacio(1) }} />
                    ) : (
                      <Tactil onPress={() => (m ? quitarMaterial(m) : quitarExtra(item as CompraExtra))} estilo={{ padding: espacio(2) }}>
                        <Ionicons name="close" size={22} color={colores.textoTenue} accessibilityLabel="Sacar de la lista" />
                      </Tactil>
                    )}
                  </View>
                );
              }}
            />
            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), paddingVertical: espacio(2) }, filaBorde(cantidadItems)]}>
              <TextInput
                value={nuevo}
                onChangeText={setNuevo}
                onSubmitEditing={agregarExtra}
                placeholder="Agregar otra cosa (ej: clavos)"
                placeholderTextColor={colores.textoTenue}
                returnKeyType="done"
                style={[texto.cuerpo, { flex: 1, paddingVertical: espacio(2), outlineStyle: 'none' } as object]}
              />
              <Tactil onPress={agregarExtra} deshabilitado={!nuevo.trim()} estilo={{ padding: espacio(1) }}>
                <Ionicons name="add-circle" size={30} color={colores.acento} accessibilityLabel="Agregar" />
              </Tactil>
            </View>
          </Tarjeta>
          {cantidadItems > 1 && (
            <Text style={[texto.secundario, { fontSize: tam(13), paddingHorizontal: espacio(1) }]}>Tocá un producto para editarlo. Mantenelo apretado y arrastralo para cambiarlo de lugar.</Text>
          )}
          {estimadoUSD > 0 && (
            <Text style={[texto.secundario, { fontSize: tam(13), paddingHorizontal: espacio(1) }]}>Estimado de los materiales: ≈ {formatoMoneda(estimadoUSD, 'USD')}</Text>
          )}
          {cantidadItems > 0 && <BotonTactil titulo="Mandar la lista por WhatsApp" icono="share-outline" variante="secundario" onPress={() => void compartir()} />}
        </View>

        <View style={{ gap: espacio(2) }}>
          <Titulo>Te recomiendo comprar</Titulo>
          <Tarjeta estilo={{ gap: espacio(3) }}>
            <Selector
              etiqueta="Materiales que faltan de la etapa"
              opciones={datos.etapas.map((e, i) => `${i + 1}. ${e.nombre}${e.id === datos.etapa_actual_id ? ' (en curso)' : ''}`)}
              valor={etapaElegida ? `${(posEtapa.get(etapaElegida.id) ?? 0) + 1}. ${etapaElegida.nombre}${esActual ? ' (en curso)' : ''}` : null}
              onCambio={(v) => setEtapaId(datos.etapas.find((_, i) => v?.startsWith(`${i + 1}. `))?.id ?? etapaId)}
              textoVacio="Elegí una etapa"
            />
            {etapaElegida && sugeridos.length === 0 && (
              <Text style={[texto.secundario, { textAlign: 'center', paddingVertical: espacio(2) }]}>
                {datos.materiales.some((m) => m.etapa_id === etapaId && pendiente(m)) ? 'Ya está todo en la lista 👍' : 'No falta comprar nada de esta etapa 🎉'}
              </Text>
            )}
            {sugeridos.map((m, i) => (
              <Tactil key={m.id} onPress={() => agregarMateriales([m.id])} estilo={[{ flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingTop: espacio(3) }, filaBorde(i)]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={texto.cuerpo}>{m.nombre}</Text>
                  <Text style={[texto.secundario, { fontSize: tam(13) }]} numberOfLines={1}>
                    {[m.grupo, cantidadTexto(m), m.precio_unitario !== null ? `≈ ${formatoMoneda(totalMaterial(m), m.moneda)}` : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(1), backgroundColor: colores.acentoSuave, borderRadius: radios.chip, paddingVertical: espacio(1.5), paddingHorizontal: espacio(3) }}>
                  <Ionicons name="add" size={18} color={colores.acento} />
                  <Text style={{ fontSize: tam(14), fontWeight: '600', color: colores.acento }}>Agregar</Text>
                </View>
              </Tactil>
            ))}
            {sugeridos.length > 1 && (
              <BotonTactil titulo={`Agregar las ${sugeridos.length} a la lista`} icono="cart-outline" variante="acento" onPress={() => agregarMateriales(sugeridos.map((m) => m.id))} />
            )}
          </Tarjeta>
        </View>
      </ScrollView>

      <EditarProducto item={editando} onCerrar={() => setEditando(null)} onGuardar={(n, c, u) => editando && editar(editando, n, c, u)} />

      <Dialogo
        visible={comprando !== null}
        titulo={`¿Compraste ${comprando ? (esMaterial(comprando) ? comprando.nombre : comprando.texto) : ''}?`}
        mensaje="Si cargás lo que pagaste, queda anotado en Gastos y sale de la lista."
        onCerrar={() => setComprando(null)}
        opciones={[
          { texto: 'Sí, cargar lo que pagué', variante: 'primario', onPress: () => comprado(true) },
          { texto: 'Solo tacharlo', variante: 'secundario', onPress: () => comprado(false) },
          { texto: 'Cancelar', variante: 'secundario', onPress: () => setComprando(null) },
        ]}
      />
    </View>
  );
}
