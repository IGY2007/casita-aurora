// Fichaje de jornadas (punch in / punch out): se empieza, corre el reloj, se puede pausar para un descanso
// (no cuenta como horas trabajadas), se termina y se registra en Horas.
// Los fichajes viven en datos.json, así que se ven igual desde cualquier celular.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

import { guardarPreferencias, leerPreferencias } from '@/datos/almacenamientoLocal';
import { enDescanso, msDescanso, msTrabajados } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { duracion, horaCorta, nuevoId } from '@/datos/formato';
import { PERSONAS, type Fichaje, type Persona } from '@/datos/tipos';
import { colores, espacio, radios, tam, texto } from '@/tema';

import { useAviso } from './Aviso';
import { BotonTactil, Tactil } from './BotonTactil';
import { Dialogo } from './Dialogo';
import { Opciones } from './formulario';
import { Tarjeta } from './Tarjeta';

// Reloj que se actualiza cada segundo mientras haya jornadas en curso.
function useAhora(activo: boolean) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activo]);
  return ahora;
}

function reloj(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(Math.floor(s / 3600))}:${dos(Math.floor((s % 3600) / 60))}:${dos(s % 60)}`;
}

// Punto verde que late mientras la jornada está en curso.
function PuntoEnVivo() {
  const pulso = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(pulso, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    );
    animacion.start();
    return () => animacion.stop();
  }, [pulso]);
  return (
    <Animated.View
      style={{
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colores.acento,
        opacity: pulso.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
        transform: [{ scale: pulso.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) }],
      }}
    />
  );
}

export function TarjetaFichaje() {
  const { datos, guardar } = useDatos();
  const avisar = useAviso();
  // Este celular recuerda quién lo usa: la próxima vez ya aparece elegido.
  const [persona, setPersona] = useState<Persona | null>(() => leerPreferencias().persona ?? null);
  const [descartando, setDescartando] = useState<Fichaje | null>(null);
  const fichajes = datos?.fichajes ?? [];
  const ahora = useAhora(fichajes.some((f) => f.fin === null));

  const enCurso = new Set(fichajes.map((f) => f.persona));
  const libres = PERSONAS.filter((p) => !enCurso.has(p));

  function avisarError(e: unknown) {
    avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó');
  }

  function empezar() {
    if (!persona) return;
    guardarPreferencias({ persona });
    const nuevo: Fichaje = { id: nuevoId(), persona, inicio: new Date().toISOString(), fin: null, descansos: [] };
    setPersona(null);
    guardar((d) => ({ ...d, fichajes: [...d.fichajes, nuevo] }), `Entrada: ${nuevo.persona}`).catch(avisarError);
  }

  // Cierra el descanso en curso (si hay) con la hora dada.
  const cerrarDescansos = (x: Fichaje, hora: string) => x.descansos.map((d) => (d.fin === null ? { ...d, fin: hora } : d));

  function empezarDescanso(f: Fichaje) {
    const inicio = new Date().toISOString();
    guardar(
      (d) => ({
        ...d,
        fichajes: d.fichajes.map((x) => (x.id === f.id && !enDescanso(x) ? { ...x, descansos: [...x.descansos, { inicio, fin: null }] } : x)),
      }),
      `Descanso: ${f.persona}`,
    ).catch(avisarError);
  }

  function terminarDescanso(f: Fichaje) {
    const fin = new Date().toISOString();
    guardar((d) => ({ ...d, fichajes: d.fichajes.map((x) => (x.id === f.id ? { ...x, descansos: cerrarDescansos(x, fin) } : x)) }), `Fin del descanso: ${f.persona}`).catch(
      avisarError,
    );
  }

  function terminar(f: Fichaje) {
    const fin = new Date().toISOString();
    guardar(
      (d) => ({ ...d, fichajes: d.fichajes.map((x) => (x.id === f.id ? { ...x, fin, descansos: cerrarDescansos(x, fin) } : x)) }),
      `Salida: ${f.persona}`,
    )
      .then(() => router.push({ pathname: '/hora', params: { fichaje: f.id } }))
      .catch(avisarError);
  }

  function descartar(f: Fichaje) {
    setDescartando(null);
    guardar((d) => ({ ...d, fichajes: d.fichajes.filter((x) => x.id !== f.id) }), `Descartar fichaje: ${f.persona}`).catch(avisarError);
  }

  return (
    <Tarjeta estilo={{ gap: espacio(4) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2) }}>
        <Ionicons name="timer-outline" size={22} color={colores.texto} />
        <Text style={texto.subtitulo}>Fichar jornada</Text>
      </View>

      {fichajes.map((f) => {
        const terminado = f.fin !== null;
        const pausado = enDescanso(f);
        // El reloj grande muestra solo lo trabajado: se congela durante el descanso.
        const ms = msTrabajados(f, ahora);
        const descansoTotal = msDescanso(f, ahora);
        const descansoActual = f.descansos.find((d) => d.fin === null);
        const oscuro = !terminado && !pausado;
        return (
          <View
            key={f.id}
            style={{ backgroundColor: oscuro ? colores.destacado : pausado ? colores.advertenciaSuave : colores.fondo, borderRadius: radios.campo, padding: espacio(4), gap: espacio(3) }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2) }}>
                {oscuro && <PuntoEnVivo />}
                {pausado && <Ionicons name="cafe" size={16} color={colores.advertencia} />}
                <Text style={{ fontSize: tam(16), fontWeight: '600', color: oscuro ? colores.sobreDestacado : colores.texto }}>{f.persona}</Text>
              </View>
              <Text style={{ fontSize: tam(13), color: oscuro ? colores.sobreDestacadoSecundario : colores.textoSecundario }}>
                {horaCorta(f.inicio)}
                {terminado ? ` – ${horaCorta(f.fin as string)}` : ' – ahora'}
              </Text>
            </View>
            <Text style={{ fontSize: tam(34), fontWeight: '600', letterSpacing: 1, color: oscuro ? colores.sobreDestacado : colores.texto, fontVariant: ['tabular-nums'] }}>
              {terminado ? duracion(ms) : reloj(ms)}
            </Text>
            {pausado && descansoActual && (
              <Text style={{ fontSize: tam(15), fontWeight: '600', color: colores.advertencia, fontVariant: ['tabular-nums'] }}>
                En descanso · {reloj(ahora - new Date(descansoActual.inicio).getTime())}
              </Text>
            )}
            {descansoTotal >= 60000 && !pausado && (
              <Text style={{ fontSize: tam(13), color: oscuro ? colores.sobreDestacadoSecundario : colores.textoSecundario }}>
                Descanso: {duracion(descansoTotal)} (no cuenta)
              </Text>
            )}
            {terminado ? (
              <View style={{ flexDirection: 'row', gap: espacio(2) }}>
                <View style={{ flex: 1 }}>
                  <BotonTactil titulo="Descartar" variante="peligro" onPress={() => setDescartando(f)} />
                </View>
                <View style={{ flex: 2 }}>
                  <BotonTactil titulo="Registrar horas" icono="checkmark" onPress={() => router.push({ pathname: '/hora', params: { fichaje: f.id } })} />
                </View>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: espacio(2) }}>
                <View style={{ flex: 1 }}>
                  {pausado ? (
                    <BotonTactil titulo="Volver" icono="play" variante="acento" onPress={() => terminarDescanso(f)} />
                  ) : (
                    <BotonTactil titulo="Descanso" icono="cafe-outline" variante="secundario" onPress={() => empezarDescanso(f)} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <BotonTactil titulo="Terminar" icono="stop" variante={pausado ? 'primario' : 'acento'} onPress={() => terminar(f)} />
                </View>
              </View>
            )}
          </View>
        );
      })}

      {libres.length > 0 && (
        <View style={{ gap: espacio(3) }}>
          <Opciones etiqueta="¿Quién empieza?" opciones={libres} valor={persona && libres.includes(persona) ? persona : null} onCambio={setPersona} />
          <BotonTactil
            titulo={persona && libres.includes(persona) ? `Empezar jornada de ${persona}` : 'Elegí quién empieza'}
            icono="play"
            variante="acento"
            deshabilitado={!persona || !libres.includes(persona)}
            onPress={empezar}
          />
        </View>
      )}

      <Tactil
        onPress={() => router.push('/hora')}
        estilo={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espacio(1.5), paddingVertical: espacio(1) }}
      >
        <Ionicons name="calendar-outline" size={16} color={colores.acento} />
        <Text style={{ fontSize: tam(14), fontWeight: '600', color: colores.acento }}>Cargar una jornada ya hecha</Text>
      </Tactil>

      <Dialogo
        visible={descartando !== null}
        titulo="¿Descartar esta jornada?"
        mensaje="No se va a registrar en Horas."
        onCerrar={() => setDescartando(null)}
        opciones={[
          { texto: 'Sí, descartar', variante: 'peligro', onPress: () => descartando && descartar(descartando) },
          { texto: 'Cancelar', onPress: () => setDescartando(null) },
        ]}
      />
    </Tarjeta>
  );
}
