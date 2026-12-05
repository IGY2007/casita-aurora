// Formulario de jornada de trabajo: nueva (sin id), edición (/hora?id=...) o desde un fichaje
// (/hora?fichaje=...), con persona, fecha y horas calculadas (sin descansos); al guardar, el fichaje se cierra.
// Para una jornada ya hecha se puede anotar el horario y las horas se calculan solas.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Tactil } from '@/componentes/BotonTactil';
import { CampoFecha } from '@/componentes/CampoFecha';
import { Acciones, Campo, Formulario, MasOpciones, Opciones, Seccion } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { msDescanso, msTrabajados } from '@/datos/calculos';
import { leerPreferencias } from '@/datos/almacenamientoLocal';
import { useDatos } from '@/datos/DatosProvider';
import { esFechaValida, formatoMoneda, horaCorta, hoyISO, nuevoId, numeroATexto, parsearNumero, simboloMoneda, textoONull } from '@/datos/formato';
import {
  ESTADOS_PAGO,
  MODALIDADES_HORA,
  MONEDAS,
  PERSONAS,
  TIPOS_HORA,
  type HoraTrabajo,
  type ModalidadHora,
  type Moneda,
  type Persona,
  type TipoHora,
} from '@/datos/tipos';
import { colores, espacio, texto } from '@/tema';

// "08:30" → minutos desde medianoche; null si está vacío o mal escrito.
function minutos(hhmm: string): number | null {
  const partes = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  return partes ? Number(partes[1]) * 60 + Number(partes[2]) : null;
}

// Horas entre entrada y salida menos el descanso, redondeadas a 2 decimales (7,5 = 7 h 30 min).
// Si la salida es menor que la entrada, la jornada pasó la medianoche.
function horasDelHorario(entrada: string, salida: string, descansoMin: string): number | null {
  const desde = minutos(entrada);
  const hasta = minutos(salida);
  if (desde === null || hasta === null) return null;
  const total = (hasta >= desde ? hasta - desde : hasta + 24 * 60 - desde) - (parsearNumero(descansoMin) ?? 0);
  return total > 0 ? Math.round((total / 60) * 100) / 100 : null;
}

export default function FormularioHora() {
  const params = useLocalSearchParams<{ id?: string; fichaje?: string }>();
  const { datos } = useDatos();
  const existente = datos?.horas_trabajo.find((h) => h.id === params.id);
  const fichaje = existente ? undefined : datos?.fichajes.find((f) => f.id === params.fichaje);
  const jornal = datos?.jornal ?? { monto: 50, moneda: 'USD' as Moneda };
  const etapas = datos?.etapas ?? [];

  const finFichaje = fichaje ? (fichaje.fin ?? new Date().toISOString()) : null;
  const descansoFichado = fichaje ? Math.round(msDescanso(fichaje, new Date(finFichaje as string).getTime()) / 60000) : 0;
  const horasFichadas = fichaje ? Math.round((msTrabajados(fichaje) / 3600000) * 100) / 100 : null;

  const [fecha, setFecha] = useState(existente?.fecha ?? (fichaje ? hoyISO(new Date(fichaje.inicio)) : hoyISO()));
  // Una jornada nueva viene con la persona que usa este celular.
  const [persona, setPersona] = useState<Persona | null>(existente?.persona ?? fichaje?.persona ?? leerPreferencias().persona ?? null);
  const [tipo, setTipo] = useState<TipoHora | null>(existente?.tipo ?? 'Changa / contratado');
  // Por defecto, la etapa en la que se está trabajando ahora.
  const etapaInicial = etapas.find((e) => e.id === (existente ? existente.etapa_id : datos?.etapa_actual_id));
  const [etapa, setEtapa] = useState<string | null>(etapaInicial?.nombre ?? null);
  const [tarea, setTarea] = useState(existente?.tarea ?? '');
  const [entrada, setEntrada] = useState(fichaje ? horaCorta(fichaje.inicio) : '');
  const [salida, setSalida] = useState(finFichaje ? horaCorta(finFichaje) : '');
  const [descanso, setDescanso] = useState(descansoFichado > 0 ? String(descansoFichado) : '');
  const [horas, setHoras] = useState(numeroATexto(existente?.horas ?? horasFichadas));
  const [modalidad, setModalidad] = useState<ModalidadHora | null>(existente?.modalidad ?? 'Por horas');
  const [tarifa, setTarifa] = useState(numeroATexto(existente?.tarifa_hora ?? null));
  const [costo, setCosto] = useState(numeroATexto(existente?.costo ?? null));
  const [moneda, setMoneda] = useState<Moneda | null>(existente?.moneda ?? 'ARS');
  // Las jornadas nuevas quedan pendientes de pago hasta que se marquen como pagadas.
  const [estadoPago, setEstadoPago] = useState<(typeof ESTADOS_PAGO)[number] | null>(existente?.pagado === false || !existente ? 'Pendiente' : 'Pagado');
  const [observaciones, setObservaciones] = useState(
    existente?.observaciones ??
      (fichaje && finFichaje
        ? `Fichado ${horaCorta(fichaje.inicio)} – ${horaCorta(finFichaje)}${descansoFichado > 0 ? ` · descanso ${descansoFichado} min` : ''}`
        : ''),
  );
  const { guardando, error, setError, ejecutar } = useGuardado('/horas');

  const esPropio = tipo === 'Propio (sin costo)';
  const porJornal = modalidad === 'Día completo' || modalidad === 'Medio día';

  // Al tocar el horario se recalculan las horas.
  function cambiarHorario(nuevaEntrada: string, nuevaSalida: string, nuevoDescanso: string) {
    setEntrada(nuevaEntrada);
    setSalida(nuevaSalida);
    setDescanso(nuevoDescanso);
    const calculadas = horasDelHorario(nuevaEntrada, nuevaSalida, nuevoDescanso);
    if (calculadas !== null) setHoras(numeroATexto(calculadas));
  }

  // Día completo o medio día: el costo sale del jornal (se puede corregir a mano).
  function cambiarModalidad(m: ModalidadHora | null) {
    setModalidad(m);
    if (m === 'Día completo' || m === 'Medio día') {
      const factor = m === 'Día completo' ? 1 : 0.5;
      setCosto(numeroATexto(jornal.monto * factor));
      setMoneda(jornal.moneda);
      setTarifa('');
    }
  }

  function guardar() {
    const horasNum = parsearNumero(horas);
    // Como en el Excel, el costo lo anota el usuario; las horas propias no tienen costo.
    const costoNum = esPropio ? 0 : parsearNumero(costo);
    if (!esFechaValida(fecha)) return setError('Elegí una fecha válida.');
    if (!persona) return setError('Elegí quién trabajó.');
    if (!tipo) return setError('Elegí si es propio o changa.');
    if (horasNum === null) return setError('Escribí cuántas horas se trabajaron (o el horario).');
    if (costoNum === null) return setError('Escribí cuánto cuesta la jornada (por ejemplo 500.000).');
    if (!moneda) return setError('Elegí la moneda.');

    const hora: HoraTrabajo = {
      id: existente?.id ?? nuevoId(),
      fecha,
      persona,
      etapa_id: etapas.find((e) => e.nombre === etapa)?.id ?? null,
      tarea: textoONull(tarea),
      tipo,
      modalidad: esPropio ? 'Por horas' : (modalidad ?? 'Por horas'),
      horas: horasNum,
      tarifa_hora: esPropio || porJornal ? null : parsearNumero(tarifa),
      costo: costoNum,
      moneda,
      pagado: esPropio || estadoPago === 'Pagado',
      observaciones: textoONull(observaciones),
    };
    void ejecutar(
      (d) => ({
        ...d,
        horas_trabajo: existente ? d.horas_trabajo.map((h) => (h.id === hora.id ? hora : h)) : [...d.horas_trabajo, hora],
        // Registrada la jornada, el fichaje ya no hace falta.
        fichajes: fichaje ? d.fichajes.filter((f) => f.id !== fichaje.id) : d.fichajes,
      }),
      `${existente ? 'Editar' : 'Nueva'} jornada: ${hora.persona} ${hora.fecha}`,
      existente ? 'Jornada actualizada' : 'Jornada guardada',
    );
  }

  function eliminar() {
    if (!existente) return;
    void ejecutar(
      (d) => ({ ...d, horas_trabajo: d.horas_trabajo.filter((h) => h.id !== existente.id) }),
      `Eliminar jornada: ${existente.persona} ${existente.fecha}`,
      'Jornada eliminada',
    );
  }

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} onEliminar={existente ? eliminar : undefined} />}>
      <Stack.Screen options={{ title: existente ? 'Editar jornada' : 'Nueva jornada' }} />
      <Seccion titulo="¿Quién trabajó?">
        <Opciones etiqueta="Persona" opciones={PERSONAS} valor={persona} onCambio={setPersona} />
        <CampoFecha etiqueta="Fecha" valor={fecha} onCambio={setFecha} />
        <Opciones etiqueta="Tipo" opciones={TIPOS_HORA} valor={tipo} onCambio={setTipo} />
      </Seccion>
      <Seccion titulo="Trabajo" retraso={60}>
        <Campo etiqueta="Horas trabajadas" valor={horas} onCambio={setHoras} teclado="decimal-pad" placeholder="Ej: 8 o 7,5" />
        <MasOpciones titulo="Calcular con la hora de entrada y salida" inicialAbierto={Boolean(fichaje)}>
          <View style={{ flexDirection: 'row', gap: espacio(3) }}>
            <CampoFecha tipo="time" etiqueta="Entrada" valor={entrada} onCambio={(v) => cambiarHorario(v, salida, descanso)} />
            <CampoFecha tipo="time" etiqueta="Salida" valor={salida} onCambio={(v) => cambiarHorario(entrada, v, descanso)} />
          </View>
          <Campo etiqueta="Descanso (minutos)" valor={descanso} onCambio={(v) => cambiarHorario(entrada, salida, v)} teclado="number-pad" placeholder="0" />
          <Text style={[texto.secundario, { fontSize: 13 }]}>Las horas trabajadas se calculan solas.</Text>
        </MasOpciones>
        {etapas.length > 0 && <Opciones etiqueta="Etapa de obra" opciones={etapas.map((e) => e.nombre)} valor={etapa} onCambio={setEtapa} opcional />}
        <Campo etiqueta="¿Qué se hizo? (opcional)" valor={tarea} onCambio={setTarea} placeholder="Ej: Nivelación y limpieza" />
      </Seccion>
      {!esPropio && (
        <Seccion titulo="Pago" retraso={120}>
          <Opciones etiqueta="Se cobra" opciones={MODALIDADES_HORA} valor={modalidad} onCambio={cambiarModalidad} />
          {porJornal && (
            <Tactil onPress={() => router.push('/jornal')}>
              <Text style={[texto.secundario, { fontSize: 13 }]}>
                Jornal: {formatoMoneda(jornal.monto, jornal.moneda)} el día, {formatoMoneda(jornal.monto / 2, jornal.moneda)} medio día ·{' '}
                <Text style={{ color: colores.acento, fontWeight: '600' }}>Cambiar</Text>
              </Text>
            </Tactil>
          )}
          <Campo etiqueta="Costo de la jornada" valor={costo} onCambio={setCosto} teclado="decimal-pad" placeholder="0" prefijo={simboloMoneda(moneda)} />
          <Opciones etiqueta="Moneda" opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
          <Opciones etiqueta="¿Está pagada?" opciones={ESTADOS_PAGO} valor={estadoPago} onCambio={setEstadoPago} />
          {!porJornal && (
            <MasOpciones titulo="Tarifa por hora (opcional)" inicialAbierto={Boolean(existente?.tarifa_hora)}>
              <Campo etiqueta="Tarifa por hora" valor={tarifa} onCambio={setTarifa} teclado="decimal-pad" placeholder="Opcional" />
            </MasOpciones>
          )}
        </Seccion>
      )}
      <Seccion retraso={180}>
        <MasOpciones titulo="Observaciones (opcional)" inicialAbierto={observaciones.trim() !== ''}>
          <Campo etiqueta="Observaciones" valor={observaciones} onCambio={setObservaciones} placeholder="Opcional" multilinea />
        </MasOpciones>
      </Seccion>
    </Formulario>
  );
}
