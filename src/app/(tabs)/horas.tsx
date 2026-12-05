// Horas: fichaje, changas por pagar y jornadas de trabajo (propias y changas) agrupadas por mes.
import { View } from 'react-native';

import { Lista } from '@/componentes/Lista';
import { TarjetaFichaje } from '@/componentes/TarjetaFichaje';
import { TarjetaPorPagar } from '@/componentes/TarjetaPorPagar';
import { esChanga } from '@/datos/calculos';
import { useDatos } from '@/datos/DatosProvider';
import { numeroATexto } from '@/datos/formato';
import { espacio } from '@/tema';

export default function PantallaHoras() {
  const { datos } = useDatos();
  const etapas = new Map((datos?.etapas ?? []).map((e, i) => [e.id, `Etapa ${i + 1}`]));
  const items = (datos?.horas_trabajo ?? []).map((h) => {
    const porPagar = esChanga(h) && !h.pagado && h.costo > 0;
    const etapa = h.etapa_id ? etapas.get(h.etapa_id) : undefined;
    const cuanto = h.modalidad === 'Por horas' ? `${numeroATexto(h.horas)} hs` : `${h.modalidad.toLowerCase()} · ${numeroATexto(h.horas)} hs`;
    return {
      id: h.id,
      fecha: h.fecha,
      icono: esChanga(h) ? ('construct-outline' as const) : ('person-outline' as const),
      titulo: h.tarea ?? h.persona,
      subtitulo: [h.persona, cuanto, etapa].filter(Boolean).join(' · '),
      monto: h.costo,
      moneda: h.moneda,
      detalleMonto: esChanga(h) ? (porPagar ? 'Por pagar' : 'Pagado') : 'Propio',
      detalleAlerta: porPagar,
    };
  });

  return (
    <Lista
      titulo="Horas"
      formulario="/hora"
      items={items}
      textoVacio="Todavía no hay horas cargadas."
      iconoVacio="time-outline"
      etiquetaBoton="Cargar jornada"
      cabecera={
        <View style={{ gap: espacio(4) }}>
          <TarjetaFichaje />
          <TarjetaPorPagar />
        </View>
      }
    />
  );
}
