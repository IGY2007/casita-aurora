// Piezas comunes de los formularios: secciones en tarjetas, campos, chips y botones fijos abajo.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores, espacio, radios, sombra, tam, texto } from '@/tema';

import { BotonTactil, Tactil } from './BotonTactil';
import { Tarjeta } from './Tarjeta';

// Contenido desplazable arriba y acciones (Guardar/Eliminar) fijas abajo, siempre visibles.
export function Formulario({ children, pie }: { children: ReactNode; pie: ReactNode }) {
  const margenes = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <ScrollView contentContainerStyle={{ padding: espacio(4), gap: espacio(4), paddingBottom: espacio(8) }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <View
        style={{
          padding: espacio(4),
          paddingBottom: Math.max(espacio(4), margenes.bottom),
          backgroundColor: colores.tarjeta,
          borderTopWidth: 1,
          borderColor: colores.borde,
        }}
      >
        {pie}
      </View>
    </View>
  );
}

export function Seccion({ titulo, children, retraso }: { titulo?: string; children: ReactNode; retraso?: number }) {
  return (
    <Tarjeta retraso={retraso} estilo={{ gap: espacio(4) }}>
      {titulo && <Text style={texto.subtitulo}>{titulo}</Text>}
      {children}
    </Tarjeta>
  );
}

// Campos opcionales plegados: el formulario muestra solo lo esencial y el resto aparece al tocar.
export function MasOpciones({ titulo = 'Más detalles (opcional)', inicialAbierto = false, children }: { titulo?: string; inicialAbierto?: boolean; children: ReactNode }) {
  const [abierto, setAbierto] = useState(inicialAbierto);
  return (
    <View style={{ gap: espacio(4) }}>
      <Tactil
        onPress={() => setAbierto((a) => !a)}
        estilo={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2), paddingVertical: espacio(2), borderTopWidth: 1, borderColor: colores.borde }}
      >
        <Ionicons name={abierto ? 'chevron-up' : 'chevron-down'} size={18} color={colores.acento} />
        <Text style={{ flex: 1, fontSize: tam(15), fontWeight: '600', color: colores.acento }}>{titulo}</Text>
      </Tactil>
      {abierto && children}
    </View>
  );
}

interface PropsCampo {
  etiqueta: string;
  valor: string;
  onCambio: (texto: string) => void;
  teclado?: KeyboardTypeOptions;
  placeholder?: string;
  multilinea?: boolean;
  prefijo?: string;
}

export function Campo({ etiqueta, valor, onCambio, teclado, placeholder, multilinea, prefijo }: PropsCampo) {
  const [enfocado, setEnfocado] = useState(false);
  return (
    <View style={{ gap: espacio(1.5) }}>
      <Text style={texto.etiqueta}>{etiqueta}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: multilinea ? 'flex-start' : 'center',
          backgroundColor: colores.fondo,
          borderRadius: radios.campo,
          borderWidth: 1,
          borderColor: enfocado ? colores.texto : colores.borde,
          paddingHorizontal: espacio(3.5),
        }}
      >
        {prefijo && <Text style={[texto.cuerpo, { color: colores.textoSecundario, marginRight: espacio(1.5) }]}>{prefijo}</Text>}
        <TextInput
          style={[texto.cuerpo, { flex: 1, paddingVertical: espacio(3), minHeight: multilinea ? 80 : 48, outlineStyle: 'none' } as object]}
          value={valor}
          onChangeText={onCambio}
          keyboardType={teclado}
          placeholder={placeholder}
          placeholderTextColor={colores.textoTenue}
          multiline={multilinea}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
        />
      </View>
    </View>
  );
}

interface PropsOpciones<T extends string> {
  etiqueta?: string;
  opciones: readonly T[];
  valor: T | null;
  onCambio: (valor: T | null) => void;
  // Si es opcional, tocar la opción elegida la deselecciona.
  opcional?: boolean;
}

export function Opciones<T extends string>({ etiqueta, opciones, valor, onCambio, opcional }: PropsOpciones<T>) {
  return (
    <View style={{ gap: espacio(2) }}>
      {etiqueta && <Text style={texto.etiqueta}>{etiqueta}</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio(2) }}>
        {opciones.map((opcion) => {
          const elegida = opcion === valor;
          return (
            <Tactil
              key={opcion}
              onPress={() => onCambio(elegida && opcional ? null : opcion)}
              estiloContenedor={{ maxWidth: '100%' }}
              estilo={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: espacio(1),
                borderRadius: radios.chip,
                paddingVertical: espacio(2),
                paddingHorizontal: espacio(3.5),
                backgroundColor: elegida ? colores.texto : colores.fondo,
                borderWidth: 1,
                borderColor: elegida ? colores.texto : colores.borde,
              }}
            >
              {elegida && <Ionicons name="checkmark" size={14} color={colores.sobreTexto} />}
              <Text style={{ flexShrink: 1, fontSize: tam(14), color: elegida ? colores.sobreTexto : colores.texto, fontWeight: elegida ? '600' : '400' }}>{opcion}</Text>
            </Tactil>
          );
        })}
      </View>
    </View>
  );
}

interface PropsSelector {
  etiqueta: string;
  opciones: readonly string[];
  valor: string | null;
  onCambio: (valor: string | null) => void;
  opcional?: boolean; // agrega la opción de no elegir ninguna (textoNinguna) al principio
  textoVacio?: string;
  textoNinguna?: string;
  destacada?: string; // opción marcada "EN CURSO" (ej. la etapa actual)
}

export function ChipEnCurso() {
  return (
    <View style={{ backgroundColor: colores.acento, borderRadius: radios.chip, paddingHorizontal: espacio(2), paddingVertical: 1 }}>
      <Text style={{ fontSize: tam(11), fontWeight: '700', color: colores.sobreAcento }}>EN CURSO</Text>
    </View>
  );
}

// Lista larga (ej. etapas) en un solo renglón: al tocarlo se abre la lista para elegir.
export function Selector({ etiqueta, opciones, valor, onCambio, opcional, textoVacio = 'Elegir…', textoNinguna = 'Ninguna', destacada }: PropsSelector) {
  const [abierto, setAbierto] = useState(false);
  const margenes = useSafeAreaInsets();
  const elegir = (v: string | null) => {
    setAbierto(false);
    onCambio(v);
  };
  const fila = (texto_: string, v: string | null, elegida: boolean, primera: boolean) => (
    <Tactil
      key={texto_}
      onPress={() => elegir(v)}
      estilo={[
        { flexDirection: 'row', alignItems: 'center', gap: espacio(3), paddingVertical: espacio(3.5), paddingHorizontal: espacio(1) },
        primera ? null : { borderTopWidth: 1, borderColor: colores.borde },
      ]}
    >
      <Text style={[texto.cuerpo, { flex: 1 }, elegida ? { fontWeight: '600' } : null, v === null ? { color: colores.textoSecundario } : null]}>{texto_}</Text>
      {v !== null && v === destacada && <ChipEnCurso />}
      {elegida && <Ionicons name="checkmark-circle" size={22} color={colores.acento} />}
    </Tactil>
  );
  return (
    <View style={{ gap: espacio(1.5) }}>
      <Text style={texto.etiqueta}>{etiqueta}</Text>
      <Tactil
        onPress={() => setAbierto(true)}
        estilo={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: espacio(2),
          minHeight: 48,
          backgroundColor: colores.fondo,
          borderRadius: radios.campo,
          borderWidth: 1,
          borderColor: colores.borde,
          paddingHorizontal: espacio(3.5),
          paddingVertical: espacio(2.5),
        }}
      >
        <Text style={[texto.cuerpo, { flex: 1 }, valor ? null : { color: colores.textoTenue }]} numberOfLines={2}>
          {valor ?? textoVacio}
        </Text>
        {valor !== null && valor === destacada && <ChipEnCurso />}
        <Ionicons name="chevron-down" size={18} color={colores.textoSecundario} />
      </Tactil>
      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <Pressable onPress={() => setAbierto(false)} style={{ flex: 1, backgroundColor: colores.velo, justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ maxHeight: '80%' }}>
            <View
              style={{
                backgroundColor: colores.tarjeta,
                borderTopLeftRadius: radios.tarjeta + 4,
                borderTopRightRadius: radios.tarjeta + 4,
                paddingTop: espacio(4),
                paddingHorizontal: espacio(4),
                paddingBottom: Math.max(espacio(4), margenes.bottom),
                gap: espacio(2),
                ...sombra,
              }}
            >
              <Text style={[texto.subtitulo, { paddingHorizontal: espacio(1) }]}>{etiqueta}</Text>
              <ScrollView>
                {opcional && fila(textoNinguna, null, valor === null, true)}
                {opciones.map((o, i) => fila(o, o, o === valor, !opcional && i === 0))}
              </ScrollView>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

interface PropsAcciones {
  guardando: boolean;
  error: string | null;
  onGuardar: () => void;
  // Solo al editar un registro existente.
  onEliminar?: () => void;
  textoGuardar?: string; // por defecto "Guardar"
}

export function Acciones({ guardando, error, onGuardar, onEliminar, textoGuardar = 'Guardar' }: PropsAcciones) {
  // Eliminar pide un segundo toque: Alert/confirm no son confiables en la versión web.
  const [confirmando, setConfirmando] = useState(false);

  return (
    <View style={{ gap: espacio(3) }}>
      {error && (
        <View
          style={{
            flexDirection: 'row',
            gap: espacio(2),
            alignItems: 'center',
            backgroundColor: colores.peligroSuave,
            borderRadius: radios.campo,
            padding: espacio(3),
          }}
        >
          <Ionicons name="alert-circle" size={20} color={colores.peligro} />
          <Text style={{ flex: 1, color: colores.peligro, fontSize: tam(14) }}>{error}</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: espacio(3) }}>
        {onEliminar && (
          <View style={{ flex: confirmando ? 2 : 1 }}>
            <BotonTactil
              titulo={confirmando ? '¿Seguro?' : 'Eliminar'}
              icono="trash-outline"
              variante="peligro"
              deshabilitado={guardando}
              onPress={() => (confirmando ? onEliminar() : setConfirmando(true))}
            />
          </View>
        )}
        <View style={{ flex: 2 }}>
          <BotonTactil titulo={guardando ? 'Un momento…' : textoGuardar} icono="checkmark" cargando={guardando} onPress={onGuardar} />
        </View>
      </View>
    </View>
  );
}
