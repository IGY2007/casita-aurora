// Changas pendientes de pago, por persona (ej. lo que se le debe a Papá), con botón para marcarlas como pagadas.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { calcularPorPagar, sumarARS, type DeudaPersona } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { formatoMoneda, numeroATexto } from '@/datos/formato';
import { colores, espacio, tam, texto } from '@/tema';

import { useAviso } from './Aviso';
import { BotonTactil } from './BotonTactil';
import { Dialogo } from './Dialogo';
import { Tarjeta } from './Tarjeta';

const totalTexto = (d: DeudaPersona) => d.porMoneda.map((m) => formatoMoneda(m.monto, m.moneda)).join(' + ');

export function TarjetaPorPagar() {
  const { datos, guardar } = useDatos();
  const avisar = useAviso();
  const [confirmando, setConfirmando] = useState<DeudaPersona | null>(null);
  const deudas = calcularPorPagar(datos?.horas_trabajo ?? []);
  if (deudas.length === 0) return null;

  // Cuánto es en pesos (para pagar en efectivo o por transferencia en ARS); null si ya está todo en pesos.
  const enPesos = (d: DeudaPersona): string | null => {
    if (d.porMoneda.every((m) => m.moneda === 'ARS')) return null;
    const total = sumarARS(d.porMoneda, datos?.tipos_cambio ?? []);
    return total.incompleto ? null : formatoMoneda(total.ars, 'ARS');
  };

  function pagar(deuda: DeudaPersona) {
    setConfirmando(null);
    const ids = new Set(deuda.jornadas.map((h) => h.id));
    guardar((d) => ({ ...d, horas_trabajo: d.horas_trabajo.map((h) => (ids.has(h.id) ? { ...h, pagado: true } : h)) }), `Pagado a ${deuda.persona}: ${totalTexto(deuda)}`)
      .then(() => avisar(`Listo: pagado a ${deuda.persona}`))
      .catch((e: unknown) => avisar(e instanceof Error ? `No se guardó: ${e.message}` : 'No se guardó'));
  }

  return (
    <Tarjeta estilo={{ gap: espacio(3), backgroundColor: colores.advertenciaSuave }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio(2) }}>
        <Ionicons name="wallet-outline" size={22} color={colores.advertencia} />
        <Text style={texto.subtitulo}>Por pagar</Text>
      </View>
      {deudas.map((d) => {
        const horas = d.jornadas.reduce((s, h) => s + h.horas, 0);
        return (
          <View key={d.persona} style={{ gap: espacio(2) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: espacio(3) }}>
              <View style={{ flex: 1 }}>
                <Text style={[texto.cuerpo, { fontWeight: '600' }]}>{d.persona}</Text>
                <Text style={[texto.secundario, { fontSize: tam(13) }]}>
                  {d.jornadas.length} {d.jornadas.length === 1 ? 'jornada' : 'jornadas'} · {numeroATexto(horas)} hs
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[texto.monto, { fontSize: tam(18) }]}>{totalTexto(d)}</Text>
                {enPesos(d) && <Text style={[texto.monto, { fontSize: tam(15), color: colores.textoSecundario }]}>= {enPesos(d)}</Text>}
              </View>
            </View>
            <BotonTactil titulo={`Marcar pagado a ${d.persona}`} icono="checkmark-done" variante="primario" onPress={() => setConfirmando(d)} />
          </View>
        );
      })}

      <Dialogo
        visible={confirmando !== null}
        titulo={confirmando ? `¿Le pagaste ${totalTexto(confirmando)} a ${confirmando.persona}?` : ''}
        mensaje={
          confirmando
            ? `${enPesos(confirmando) ? `En pesos son ${enPesos(confirmando)} (según el dólar cargado en la app). ` : ''}Se marcan como pagadas sus ${confirmando.jornadas.length} jornadas pendientes.`
            : undefined
        }
        onCerrar={() => setConfirmando(null)}
        opciones={[
          { texto: 'Sí, está pagado', variante: 'primario', onPress: () => confirmando && pagar(confirmando) },
          { texto: 'Cancelar', onPress: () => setConfirmando(null) },
        ]}
      />
    </Tarjeta>
  );
}
