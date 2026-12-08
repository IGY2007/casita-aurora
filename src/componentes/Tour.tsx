// Guía de la app: recorre las pestañas explicando con pocas palabras qué se hace en cada una, marcando con un
// círculo la pestaña (o el botón) de la que habla. Sale sola la primera vez en cada celular y se puede volver
// a ver con el botón "?" de Inicio (useTour().empezar).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Animated, Easing, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { guardarPreferencias, leerPreferencias } from '@/datos/almacenamientoLocal';
import { colores, espacio, radios, sombra, tam, texto } from '@/tema';

import { BotonTactil, Tactil } from './BotonTactil';

const CANTIDAD_PESTAÑAS = 6;

interface Paso {
  ruta: Href;
  pestaña?: number; // posición en la barra de abajo (0 = Inicio … 5 = Envíos)
  boton?: string; // texto del botón flotante a marcar
  icono: ComponentProps<typeof Ionicons>['name'];
  titulo: string;
  lineas: string[];
}

const PASOS: Paso[] = [
  {
    ruta: '/',
    icono: 'home',
    titulo: '¡Bienvenido a Casita Aurora!',
    lineas: ['Acá se anota todo lo de la obra: las horas, las compras, las tareas y las fotos.', 'Te muestro en un minuto cómo se usa. Tocá “Siguiente”.'],
  },
  {
    ruta: '/',
    pestaña: 0,
    icono: 'home-outline',
    titulo: 'Inicio',
    lineas: ['Arriba tenés botones grandes para lo de todos los días: fichar, cargar una compra, sacar fotos y ver las tareas.', 'Más abajo ves cuánto se lleva gastado en la obra.'],
  },
  {
    ruta: '/horas',
    pestaña: 1,
    icono: 'time-outline',
    titulo: 'Horas: fichar la jornada',
    lineas: ['Al llegar a la obra, tocá “Empezar jornada”.', 'Si parás a comer, tocá “Descanso” y después “Volver”.', 'Al irte, tocá “Terminar” y después “Guardar”.'],
  },
  {
    ruta: '/horas',
    boton: 'Cargar jornada',
    icono: 'calendar-outline',
    titulo: '¿Te olvidaste de fichar?',
    lineas: ['No pasa nada: tocá “Cargar jornada”.', 'Elegí “Día completo” o “Medio día” y tocá “Guardar”. El precio se pone solo.'],
  },
  {
    ruta: '/gastos',
    pestaña: 2,
    boton: 'Cargar compra',
    icono: 'receipt-outline',
    titulo: 'Gastos: cada compra',
    lineas: ['Cada vez que se compra algo, tocá “Cargar compra”.', 'Escribí qué compraste y cuánto pagaste, y tocá “Guardar”. Lo demás es opcional.'],
  },
  {
    ruta: '/tareas',
    pestaña: 3,
    icono: 'checkbox-outline',
    titulo: 'Tareas: qué hay que hacer',
    lineas: ['Arriba aparece “Lo próximo”: lo primero que hay que hacer.', 'Las tareas están paso a paso, en el orden en que se hacen.', 'Cuando termines una, tocá el circulito para tildarla.'],
  },
  {
    ruta: '/etapas',
    pestaña: 4,
    icono: 'bar-chart-outline',
    titulo: 'Etapas de la obra',
    lineas: ['La obra está dividida en etapas. La que dice “EN CURSO” es en la que estamos.', 'Adentro de cada etapa están los materiales: tildá el circulito cuando se compra uno.'],
  },
  {
    ruta: '/transferencias',
    pestaña: 5,
    icono: 'paper-plane-outline',
    titulo: 'Envíos',
    lineas: ['Acá se anota la plata que manda Julius: cuánto salió y cuánto llegó.'],
  },
  {
    ruta: '/',
    pestaña: 0,
    icono: 'camera-outline',
    titulo: 'Fotos del avance',
    lineas: ['En Inicio tocá “Sacar fotos” para guardar cómo va quedando la casa.', 'Quedan guardadas para siempre y las ve toda la familia.'],
  },
  {
    ruta: '/',
    icono: 'checkmark-circle-outline',
    titulo: '¡Listo, ya sabés usarla!',
    lineas: ['¿Letra chica? Tocá “Aa” arriba en Inicio y elegí letra más grande.', 'Para guardar hace falta internet. Si ves algo viejo, tocá la flechita ↻.', '¿Te olvidaste algo? Tocá el “?” en Inicio y mirá esta guía de nuevo.'],
  },
];

const ContextoTour = createContext<{ empezar: () => void }>({ empezar: () => {} });

export function useTour() {
  return useContext(ContextoTour);
}

// Círculo verde que late alrededor de lo que se está explicando.
function Marca({ izquierda, abajo, ancho, alto }: { izquierda: number; abajo: number; ancho: number; alto: number }) {
  const pulso = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(pulso, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    );
    animacion.start();
    return () => animacion.stop();
  }, [pulso]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: izquierda,
        bottom: abajo,
        width: ancho,
        height: alto,
        borderRadius: alto / 2,
        borderWidth: 4,
        borderColor: colores.acento,
        transform: [{ scale: pulso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }],
        opacity: pulso.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] }),
      }}
    />
  );
}

function CapaTour({ onTerminar }: { onTerminar: () => void }) {
  const [indice, setIndice] = useState(0);
  const { width, height } = useWindowDimensions();
  const margenes = useSafeAreaInsets();
  const entrada = useRef(new Animated.Value(0)).current;
  const paso = PASOS[indice] ?? PASOS[0]!;
  const ultimo = indice === PASOS.length - 1;

  // Misma geometría que la barra de pestañas de (tabs)/_layout.tsx.
  const margenInferior = Math.max(8, margenes.bottom);
  const altoBarra = 56 + 6 + margenInferior;
  const anchoPestaña = width / CANTIDAD_PESTAÑAS;
  // Botón flotante: 56 de alto, a 16 del borde; el ancho depende del texto.
  const anchoBoton = paso.boton ? 64 + paso.boton.length * tam(16) * 0.6 : 0;

  useEffect(() => {
    router.navigate(paso.ruta);
    entrada.setValue(0);
    Animated.timing(entrada, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [indice, paso.ruta, entrada]);

  return (
    // La capa cubre toda la pantalla: tocar fuera de la tarjeta no hace nada, así no se sale de la guía sin querer.
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {/* Fondo oscurecido; la barra de pestañas queda más clara para que se vea cuál se marca. */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: altoBarra, backgroundColor: colores.veloFuerte }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: altoBarra, backgroundColor: 'rgba(0,0,0,0.15)' }} />

      {paso.pestaña !== undefined && <Marca izquierda={anchoPestaña * paso.pestaña + anchoPestaña / 2 - 30} abajo={margenInferior - 2} ancho={60} alto={60} />}
      {paso.boton && <Marca izquierda={width - espacio(4) - anchoBoton - 6} abajo={altoBarra + espacio(4) - 6} ancho={anchoBoton + 12} alto={68} />}

      <Animated.View
        style={{
          position: 'absolute',
          left: espacio(4),
          right: espacio(4),
          bottom: altoBarra + (paso.boton ? 100 : espacio(5)),
          maxHeight: height - altoBarra - margenes.top - 120,
          backgroundColor: colores.tarjeta,
          borderRadius: radios.tarjeta + 4,
          padding: espacio(5),
          gap: espacio(4),
          ...sombra,
          opacity: entrada,
          transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {PASOS.map((_, i) => (
              <View key={i} style={{ width: i === indice ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i <= indice ? colores.acento : colores.borde }} />
            ))}
          </View>
          {!ultimo && (
            <Tactil onPress={onTerminar} estilo={{ paddingVertical: espacio(1), paddingHorizontal: espacio(2) }}>
              <Text style={[texto.secundario, { fontWeight: '600' }]}>Saltar</Text>
            </Tactil>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(3) }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colores.acentoSuave, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={paso.icono} size={26} color={colores.acento} />
          </View>
          <Text style={[texto.titulo, { flex: 1, fontSize: tam(22) }]}>{paso.titulo}</Text>
        </View>
        <View style={{ gap: espacio(2) }}>
          {paso.lineas.map((linea) => (
            <Text key={linea} style={{ fontSize: tam(17), lineHeight: tam(24), color: colores.texto }}>
              {linea}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: espacio(3) }}>
          {indice > 0 && (
            <View style={{ flex: 1 }}>
              <BotonTactil titulo="Atrás" variante="secundario" onPress={() => setIndice((i) => i - 1)} />
            </View>
          )}
          <View style={{ flex: 2 }}>
            <BotonTactil
              titulo={ultimo ? '¡A usarla!' : indice === 0 ? 'Empezar' : 'Siguiente'}
              icono={ultimo ? 'checkmark' : 'arrow-forward'}
              variante="acento"
              onPress={() => (ultimo ? onTerminar() : setIndice((i) => i + 1))}
            />
          </View>
        </View>
        <Text style={[texto.secundario, { fontSize: tam(13), textAlign: 'center' }]}>
          Paso {indice + 1} de {PASOS.length}
        </Text>
      </Animated.View>
    </View>
  );
}

// Espera que pase la animación de inicio antes de mostrar la guía la primera vez.
const ESPERA_PRIMERA_VEZ = 2600;

export function TourProvider({ children }: { children: ReactNode }) {
  const [activo, setActivo] = useState(false);

  useEffect(() => {
    if (leerPreferencias().tourVisto) return;
    const t = setTimeout(() => setActivo(true), ESPERA_PRIMERA_VEZ);
    return () => clearTimeout(t);
  }, []);

  const terminar = useCallback(() => {
    guardarPreferencias({ tourVisto: true });
    setActivo(false);
    router.navigate('/');
  }, []);

  const valor = useMemo(() => ({ empezar: () => setActivo(true) }), []);

  return (
    <ContextoTour.Provider value={valor}>
      <View style={{ flex: 1 }}>
        {children}
        {activo && <CapaTour onTerminar={terminar} />}
      </View>
    </ContextoTour.Provider>
  );
}
