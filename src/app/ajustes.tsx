// Letra y colores de este celular: tamaño de letra (para leer sin lentes) y modo claro / oscuro.
// Se guardan en las preferencias del celular y la app se vuelve a abrir para aplicarlos en todas las pantallas.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Tactil } from '@/componentes/BotonTactil';
import { Formulario, Seccion } from '@/componentes/formulario';
import { guardarPreferencias, type Preferencias } from '@/datos/almacenamientoLocal';
import { apariencia, colores, espacio, radios, TAMAÑOS_LETRA, TEMAS, texto, type Tema, type TamañoLetra } from '@/tema';

const MUESTRA: Record<TamañoLetra, number> = { Normal: 16, Grande: 18, 'Muy grande': 21 };
const ICONO_TEMA: Record<Tema, 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline'> = {
  Automático: 'phone-portrait-outline',
  Claro: 'sunny-outline',
  Oscuro: 'moon-outline',
};
const DETALLE_TEMA: Record<Tema, string> = {
  Automático: 'Como esté configurado el celular',
  Claro: 'Fondo claro',
  Oscuro: 'Fondo oscuro, cansa menos la vista de noche',
};

// Guarda y vuelve a abrir la app en Inicio con la nueva apariencia.
function aplicar(cambios: Preferencias) {
  guardarPreferencias(cambios);
  window.location.href = window.location.pathname.replace(/ajustes\/?$/, '');
}

function Opcion({ elegida, onPress, children }: { elegida: boolean; onPress: () => void; children: ReactNode }) {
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
      <View style={{ flex: 1, gap: espacio(1) }}>{children}</View>
      <Ionicons name={elegida ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={elegida ? colores.acento : colores.textoTenue} />
    </Tactil>
  );
}

export default function PantallaAjustes() {
  return (
    <Formulario pie={<Text style={[texto.secundario, { textAlign: 'center' }]}>Al elegir, la app se vuelve a abrir con el cambio.</Text>}>
      <Seccion titulo="Tamaño de la letra">
        {TAMAÑOS_LETRA.map((t) => (
          <Opcion key={t} elegida={apariencia.letra === t} onPress={() => apariencia.letra !== t && aplicar({ letra: t })}>
            <Text style={{ fontSize: MUESTRA[t], fontWeight: '600', color: colores.texto }}>{t}</Text>
            <Text style={{ fontSize: MUESTRA[t] - 2, color: colores.textoSecundario }}>Así se lee la app</Text>
          </Opcion>
        ))}
      </Seccion>
      <Seccion titulo="Colores" retraso={60}>
        {TEMAS.map((t) => (
          <Opcion key={t} elegida={apariencia.tema === t} onPress={() => apariencia.tema !== t && aplicar({ tema: t })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2) }}>
              <Ionicons name={ICONO_TEMA[t]} size={20} color={colores.texto} />
              <Text style={texto.subtitulo}>{t}</Text>
            </View>
            <Text style={texto.secundario}>{DETALLE_TEMA[t]}</Text>
          </Opcion>
        ))}
      </Seccion>
    </Formulario>
  );
}
