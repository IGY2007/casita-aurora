// Actualiza los tipos de cambio una vez por día al abrir la app (si la cotización automática está activada).
// Si falla (sin internet, API caída) no molesta: quedan los valores anteriores y se reintenta en la próxima apertura.
import { useEffect, useRef } from 'react';

import { cotizacionVencida, obtenerCotizaciones, tiposCambioDesde } from '@/datos/cotizaciones';
import { useDatos } from '@/datos/DatosProvider';

export function useCotizacionDiaria() {
  const { datos, guardar, sinConexion } = useDatos();
  const intentado = useRef(false);

  useEffect(() => {
    if (!datos || sinConexion || intentado.current || !cotizacionVencida(datos)) return;
    intentado.current = true;
    obtenerCotizaciones(datos.cotizacion.dolar)
      .then((valores) =>
        // Se vuelve a chequear sobre la última versión: si otro celular ya actualizó hoy, no hay commit.
        guardar((d) => (cotizacionVencida(d) ? { ...d, tipos_cambio: tiposCambioDesde(valores) } : d), 'Cotización del día'),
      )
      .catch(() => {});
  }, [datos, guardar, sinConexion]);
}
