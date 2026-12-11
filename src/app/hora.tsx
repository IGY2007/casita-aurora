// Formulario de jornada de trabajo: nueva (sin id), edición (/hora?id=...) o desde un fichaje
// (/hora?fichaje=...), con persona, fecha y horas calculadas (sin descansos); al guardar, el fichaje se cierra.
// Lo normal es día completo o medio día (precio del jornal, horas solas); "Por horas u otro precio"
// abre todo lo personalizable (para alguien contratado): horario, tarifa, costo y moneda.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Tactil } from '@/componentes/BotonTactil';
import { CampoFecha } from '@/componentes/CampoFecha';
import { Dialogo } from '@/componentes/Dialogo';
import { Acciones, Campo, Formulario, MasOpciones, Opciones, Seccion, Selector } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { leerPreferencias } from '@/datos/almacenamientoLocal';
import { msDescanso, msTrabajados, textoEnPesos } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { esFechaValida, fechaCorta, formatoMoneda, horaCorta, hoyISO, nuevoId, numeroATexto, parsearNumero, simboloMoneda, textoONull } from '@/datos/formato';
import { ESTADOS_PAGO, MONEDAS, PERSONAS, TIPOS_HORA, type HoraTrabajo, type ModalidadHora, type Moneda, type Persona, type TipoHora } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

// Horas que se anotan solas en una jornada por jornal (se pueden corregir en "Más opciones").
const HORAS_JORNAL: Record<'Día completo' | 'Medio día', number> = { 'Día completo': 8, 'Medio día': 4 };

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

// Tarjeta grande para elegir el tipo de jornada.
function OpcionJornada({ titulo, detalle, elegida, onPress }: { titulo: string; detalle: string; elegida: boolean; onPress: () => void }) {
  return (
    <Tactil
      onPress={onPress}
      estilo={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espacio(3),
        padding: espacio(4),
        borderRadius: radios.campo,
        borderWidth: 2,
        borderColor: elegida ? colores.acento : colores.borde,
        backgroundColor: elegida ? colores.acentoSuave : colores.fondo,
      }}
    >
      <Ionicons name={elegida ? 'radio-button-on' : 'radio-button-off'} size={24} color={elegida ? colores.acento : colores.textoTenue} />
      <View style={{ flex: 1 }}>
        <Text style={[texto.subtitulo, { fontSize: tam(18) }]}>{titulo}</Text>
        <Text style={texto.secundario}>{detalle}</Text>
      </View>
    </Tactil>
  );
}

export default function FormularioHora() {
  const params = useLocalSearchParams<{ id?: string; fichaje?: string }>();
  const { datos } = useDatos();
  const existente = datos?.horas_trabajo.find((h) => h.id === params.id);
  const fichaje = existente ? undefined : datos?.fichajes.find((f) => f.id === params.fichaje);
  const jornal = datos?.jornal ?? { monto: 50, moneda: 'USD' as Moneda };
  const tipos = datos?.tipos_cambio ?? [];
  const etapas = datos?.etapas ?? [];

  const finFichaje = fichaje ? (fichaje.fin ?? new Date().toISOString()) : null;
  const descansoFichado = fichaje ? Math.round(msDescanso(fichaje, new Date(finFichaje as string).getTime()) / 60000) : 0;
  const horasFichadas = fichaje ? Math.round((msTrabajados(fichaje) / 3600000) * 100) / 100 : null;

  // Una jornada nueva viene con la persona que usa este celular. Julius trabaja en su casa: propio, sin costo.
  const personaInicial = existente?.persona ?? fichaje?.persona ?? leerPreferencias().persona ?? null;
  const tipoSegunPersona = (p: Persona | null): TipoHora => (p === 'Julius' ? 'Propio (sin costo)' : 'Changa / contratado');
  // Si viene de un fichaje, se propone día completo o medio día según las horas fichadas.
  const modalidadInicial: ModalidadHora = existente?.modalidad ?? (horasFichadas !== null && horasFichadas < 6 ? 'Medio día' : 'Día completo');

  const [fecha, setFecha] = useState(existente?.fecha ?? (fichaje ? hoyISO(new Date(fichaje.inicio)) : hoyISO()));
  const [persona, setPersona] = useState<Persona | null>(personaInicial);
  const [tipo, setTipo] = useState<TipoHora | null>(existente?.tipo ?? tipoSegunPersona(personaInicial));
  // Por defecto, la etapa en la que se está trabajando ahora.
  const etapaInicial = etapas.find((e) => e.id === (existente ? existente.etapa_id : datos?.etapa_actual_id));
  const [etapa, setEtapa] = useState<string | null>(etapaInicial?.nombre ?? null);
  const [tarea, setTarea] = useState(existente?.tarea ?? '');
  const [entrada, setEntrada] = useState(fichaje ? horaCorta(fichaje.inicio) : '');
  const [salida, setSalida] = useState(finFichaje ? horaCorta(finFichaje) : '');
  const [descanso, setDescanso] = useState(descansoFichado > 0 ? String(descansoFichado) : '');
  const [modalidad, setModalidad] = useState<ModalidadHora>(modalidadInicial);
  const [horas, setHoras] = useState(
    numeroATexto(existente?.horas ?? horasFichadas ?? (modalidadInicial === 'Por horas' ? null : HORAS_JORNAL[modalidadInicial])),
  );
  const [tarifa, setTarifa] = useState(numeroATexto(existente?.tarifa_hora ?? null));
  const [costo, setCosto] = useState(numeroATexto(existente?.costo ?? null));
  const [moneda, setMoneda] = useState<Moneda | null>(existente?.moneda ?? (modalidadInicial === 'Por horas' ? 'ARS' : jornal.moneda));
  // Las jornadas nuevas quedan pendientes de pago hasta que se marquen como pagadas.
  const [estadoPago, setEstadoPago] = useState<(typeof ESTADOS_PAGO)[number] | null>(existente?.pagado === false || !existente ? 'Pendiente' : 'Pagado');
  const [observaciones, setObservaciones] = useState(
    existente?.observaciones ??
      (fichaje && finFichaje
        ? `Fichado ${horaCorta(fichaje.inicio)} – ${horaCorta(finFichaje)}${descansoFichado > 0 ? ` · descanso ${descansoFichado} min` : ''}`
        : ''),
  );
  const { guardando, error, setError, ejecutar } = useGuardado('/horas');
  const [preguntarJulius, setPreguntarJulius] = useState<HoraTrabajo | null>(null);

  const esPropio = tipo === 'Propio (sin costo)';
  const porJornal = modalidad === 'Día completo' || modalidad === 'Medio día';
  const precioJornal = (m: ModalidadHora) => jornal.monto * (m === 'Día completo' ? 1 : 0.5);
  const detalleJornal = (m: 'Día completo' | 'Medio día') => {
    if (esPropio) return `${HORAS_JORNAL[m]} horas · sin costo`;
    const pesos = textoEnPesos(precioJornal(m), jornal.moneda, tipos);
    return `${formatoMoneda(precioJornal(m), jornal.moneda)}${pesos ? ` (${pesos})` : ''}`;
  };

  function cambiarPersona(p: Persona | null) {
    setPersona(p);
    // En una jornada nueva, cambiar de persona propone el tipo que le corresponde.
    if (!existente) setTipo(tipoSegunPersona(p));
  }

  // Al tocar el horario se recalculan las horas.
  function cambiarHorario(nuevaEntrada: string, nuevaSalida: string, nuevoDescanso: string) {
    setEntrada(nuevaEntrada);
    setSalida(nuevaSalida);
    setDescanso(nuevoDescanso);
    const calculadas = horasDelHorario(nuevaEntrada, nuevaSalida, nuevoDescanso);
    if (calculadas !== null) setHoras(numeroATexto(calculadas));
  }

  // Día completo o medio día: el costo sale del jornal y las horas se ponen solas (si no vienen de un fichaje).
  function cambiarModalidad(m: ModalidadHora) {
    setModalidad(m);
    if (m === 'Día completo' || m === 'Medio día') {
      setCosto(numeroATexto(precioJornal(m)));
      setMoneda(jornal.moneda);
      setTarifa('');
      if (horasFichadas === null) setHoras(numeroATexto(HORAS_JORNAL[m]));
    } else if (existente?.modalidad !== 'Por horas') {
      setCosto('');
      setMoneda('ARS');
    }
  }

  // Por horas: con la tarifa escrita, el costo se calcula solo (se puede corregir).
  function cambiarTarifa(t: string) {
    setTarifa(t);
    const tarifaNum = parsearNumero(t);
    const horasNum = parsearNumero(horas);
    if (tarifaNum !== null && horasNum !== null) setCosto(numeroATexto(Math.round(tarifaNum * horasNum * 100) / 100));
  }

  function guardar() {
    const horasNum = parsearNumero(horas);
    // El jornal se toma del precio configurado; por horas, el costo lo anota el usuario. Lo propio no tiene costo.
    const costoNum = esPropio ? 0 : porJornal && costo.trim() === '' ? precioJornal(modalidad) : parsearNumero(costo);
    const monedaFinal = porJornal && costo.trim() === '' ? jornal.moneda : moneda;
    if (!esFechaValida(fecha)) return setError('Elegí una fecha válida.');
    if (!persona) return setError('Elegí quién trabajó.');
    if (!tipo) return setError('Elegí si es propio o changa.');
    if (horasNum === null) return setError('Escribí cuántas horas se trabajaron (o el horario).');
    if (costoNum === null) return setError('Escribí cuánto cuesta la jornada (por ejemplo 500.000).');
    if (!monedaFinal) return setError('Elegí la moneda.');

    const hora: HoraTrabajo = {
      id: existente?.id ?? nuevoId(),
      fecha,
      persona,
      etapa_id: etapas.find((e) => e.nombre === etapa)?.id ?? null,
      tarea: textoONull(tarea),
      tipo,
      modalidad,
      horas: horasNum,
      tarifa_hora: esPropio || porJornal ? null : parsearNumero(tarifa),
      costo: costoNum,
      moneda: monedaFinal,
      pagado: esPropio || estadoPago === 'Pagado',
      observaciones: textoONull(observaciones),
    };
    // Una jornada nueva de Papá: se pregunta si Julius trabajó lo mismo, para anotar las dos juntas.
    if (!existente && hora.persona === 'Papá') return setPreguntarJulius(hora);
    guardarJornadas([hora]);
  }

  function guardarJornadas(nuevas: HoraTrabajo[]) {
    setPreguntarJulius(null);
    const [hora] = nuevas;
    if (!hora) return;
    void ejecutar(
      (d) => ({
        ...d,
        horas_trabajo: existente ? d.horas_trabajo.map((h) => (h.id === hora.id ? hora : h)) : [...d.horas_trabajo, ...nuevas],
        // Registrada la jornada, el fichaje ya no hace falta.
        fichajes: fichaje ? d.fichajes.filter((f) => f.id !== fichaje.id) : d.fichajes,
      }),
      `${existente ? 'Editar' : 'Nueva'} jornada: ${nuevas.map((h) => h.persona).join(' y ')} ${hora.fecha}`,
      existente ? 'Jornada actualizada' : nuevas.length > 1 ? 'Jornadas guardadas' : 'Jornada guardada',
    );
  }

  // La misma jornada para Julius: propia, sin costo.
  const copiaJulius = (h: HoraTrabajo): HoraTrabajo => ({
    ...h,
    id: nuevoId(),
    persona: 'Julius',
    tipo: 'Propio (sin costo)',
    tarifa_hora: null,
    costo: 0,
    pagado: true,
  });

  function eliminar() {
    if (!existente) return;
    void ejecutar(
      (d) => ({ ...d, horas_trabajo: d.horas_trabajo.filter((h) => h.id !== existente.id) }),
      `Eliminar jornada: ${existente.persona} ${existente.fecha}`,
      'Jornada eliminada',
    );
  }

  const costoNum = parsearNumero(costo);
  const pesosCosto = costoNum !== null && moneda ? textoEnPesos(costoNum, moneda, tipos) : null;
  const horario = (
    <>
      <View style={{ flexDirection: 'row', gap: espacio(3) }}>
        <CampoFecha tipo="time" etiqueta="Entrada" valor={entrada} onCambio={(v) => cambiarHorario(v, salida, descanso)} />
        <CampoFecha tipo="time" etiqueta="Salida" valor={salida} onCambio={(v) => cambiarHorario(entrada, v, descanso)} />
      </View>
      <Campo etiqueta="Descanso (minutos)" valor={descanso} onCambio={(v) => cambiarHorario(entrada, salida, v)} teclado="number-pad" placeholder="0" />
      <Text style={[texto.secundario, { fontSize: tam(13) }]}>Las horas trabajadas se calculan solas.</Text>
    </>
  );

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} onEliminar={existente ? eliminar : undefined} />}>
      <Stack.Screen options={{ title: existente ? 'Editar jornada' : 'Nueva jornada' }} />
      <Seccion titulo="¿Quién trabajó?">
        <Opciones opciones={PERSONAS} valor={persona} onCambio={cambiarPersona} />
        <CampoFecha etiqueta="Fecha" valor={fecha} onCambio={setFecha} />
        {etapas.length > 0 && (
          <Selector
            etiqueta="Etapa de obra"
            opciones={etapas.map((e) => e.nombre)}
            valor={etapa}
            onCambio={setEtapa}
            opcional
            textoVacio="Sin etapa"
            textoNinguna="Sin etapa"
            destacada={etapas.find((e) => e.id === datos?.etapa_actual_id)?.nombre}
          />
        )}
      </Seccion>

      <Seccion titulo="¿Cuánto trabajó?" retraso={60}>
        <OpcionJornada titulo="Día completo" detalle={detalleJornal('Día completo')} elegida={modalidad === 'Día completo'} onPress={() => cambiarModalidad('Día completo')} />
        <OpcionJornada titulo="Medio día" detalle={detalleJornal('Medio día')} elegida={modalidad === 'Medio día'} onPress={() => cambiarModalidad('Medio día')} />
        <OpcionJornada
          titulo="Por horas u otro precio"
          detalle="Para alguien contratado o un arreglo distinto"
          elegida={modalidad === 'Por horas'}
          onPress={() => cambiarModalidad('Por horas')}
        />
        {porJornal && !esPropio && (
          <Tactil onPress={() => router.push('/jornal')}>
            <Text style={[texto.secundario, { fontSize: tam(13) }]}>
              Precio del jornal: {formatoMoneda(jornal.monto, jornal.moneda)} el día · <Text style={{ color: colores.acento, fontWeight: '600' }}>Cambiar</Text>
            </Text>
          </Tactil>
        )}
      </Seccion>

      {modalidad === 'Por horas' && (
        <Seccion titulo="Horas y precio" retraso={0}>
          <Opciones etiqueta="Tipo" opciones={TIPOS_HORA} valor={tipo} onCambio={setTipo} />
          <Campo etiqueta="Horas trabajadas" valor={horas} onCambio={setHoras} teclado="decimal-pad" placeholder="Ej: 8 o 7,5" />
          <MasOpciones titulo="Calcular con la hora de entrada y salida" inicialAbierto={Boolean(fichaje)}>
            {horario}
          </MasOpciones>
          {!esPropio && (
            <>
              <Campo etiqueta="Tarifa por hora (opcional)" valor={tarifa} onCambio={cambiarTarifa} teclado="decimal-pad" placeholder="Si la escribís, el costo se calcula solo" prefijo={simboloMoneda(moneda)} />
              <Campo etiqueta="Costo de la jornada" valor={costo} onCambio={setCosto} teclado="decimal-pad" placeholder="0" prefijo={simboloMoneda(moneda)} />
              {pesosCosto && <Text style={[texto.secundario, { marginTop: -espacio(2) }]}>{pesosCosto}</Text>}
              <Opciones etiqueta="Moneda" opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
            </>
          )}
        </Seccion>
      )}

      <Seccion titulo="Detalles" retraso={120}>
        {!esPropio && <Opciones etiqueta="¿Ya se le pagó?" opciones={ESTADOS_PAGO} valor={estadoPago} onCambio={setEstadoPago} />}
        <Campo etiqueta="¿Qué se hizo? (opcional)" valor={tarea} onCambio={setTarea} placeholder="Ej: Nivelación y limpieza" />
        <MasOpciones titulo="Más opciones" inicialAbierto={porJornal && (Boolean(fichaje) || observaciones.trim() !== '')}>
          {porJornal && (
            <>
              <Opciones etiqueta="Tipo" opciones={TIPOS_HORA} valor={tipo} onCambio={setTipo} />
              <Campo etiqueta="Horas trabajadas" valor={horas} onCambio={setHoras} teclado="decimal-pad" placeholder="Ej: 8 o 7,5" />
              {horario}
              {!esPropio && (
                <Campo etiqueta="Costo (si fue distinto al jornal)" valor={costo} onCambio={setCosto} teclado="decimal-pad" placeholder={numeroATexto(precioJornal(modalidad))} prefijo={simboloMoneda(moneda)} />
              )}
            </>
          )}
          <Campo etiqueta="Observaciones" valor={observaciones} onCambio={setObservaciones} placeholder="Opcional" multilinea />
        </MasOpciones>
      </Seccion>

      <Dialogo
        visible={preguntarJulius !== null}
        titulo="¿Julius también trabajó esta jornada?"
        mensaje={preguntarJulius ? `Se anota la misma jornada para Julius (${numeroATexto(preguntarJulius.horas)} hs, el ${fechaCorta(preguntarJulius.fecha)}), sin pago.` : undefined}
        onCerrar={() => setPreguntarJulius(null)}
        opciones={[
          { texto: 'Sí, anotar las dos', variante: 'primario', onPress: () => preguntarJulius && guardarJornadas([preguntarJulius, copiaJulius(preguntarJulius)]) },
          { texto: 'No, solo la de Papá', variante: 'secundario', onPress: () => preguntarJulius && guardarJornadas([preguntarJulius]) },
        ]}
      />
    </Formulario>
  );
}
