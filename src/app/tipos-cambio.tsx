// Tipos de cambio a pesos: se actualizan solos una vez por día (dólar blue/oficial/MEP + cruce de EUR y NOK)
// o se cargan a mano. Se guardan en datos.json para poder convertir sin internet.
import { useState } from 'react';
import { Text } from 'react-native';

import { BotonTactil } from '@/componentes/BotonTactil';
import { Acciones, Campo, Formulario, Opciones, Seccion } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { obtenerCotizaciones } from '@/datos/cotizaciones';
import { useDatos } from '@/datos/DatosProvider';
import { hoyISO, numeroATexto, parsearNumero } from '@/datos/formato';
import { CASAS_DOLAR, NOMBRES_CASA_DOLAR, type CasaDolar, type TipoCambio } from '@/datos/tipos';
import { texto } from '@/tema';

const MONEDAS_CAMBIO: TipoCambio['moneda'][] = ['USD', 'EUR', 'NOK'];
const MODOS = ['Automática (cada día)', 'Manual'] as const;

export default function FormularioTiposCambio() {
  const { datos } = useDatos();
  const inicial = (m: TipoCambio['moneda']) => numeroATexto(datos?.tipos_cambio.find((t) => t.moneda === m)?.ars_por_unidad ?? null);
  const [valores, setValores] = useState<Record<TipoCambio['moneda'], string>>({
    USD: inicial('USD'),
    EUR: inicial('EUR'),
    NOK: inicial('NOK'),
  });
  const [modo, setModo] = useState<(typeof MODOS)[number] | null>(datos?.cotizacion.automatica === false ? 'Manual' : MODOS[0]);
  const [nombreDolar, setNombreDolar] = useState<string | null>(NOMBRES_CASA_DOLAR[datos?.cotizacion.dolar ?? 'blue']);
  const [consultando, setConsultando] = useState(false);
  const { guardando, error, setError, ejecutar } = useGuardado('/');

  const casa: CasaDolar = CASAS_DOLAR.find((c) => NOMBRES_CASA_DOLAR[c] === nombreDolar) ?? 'blue';

  async function traerCotizacion() {
    setConsultando(true);
    setError(null);
    try {
      const nuevos = await obtenerCotizaciones(casa);
      setValores({ USD: numeroATexto(nuevos.USD), EUR: numeroATexto(nuevos.EUR), NOK: numeroATexto(nuevos.NOK) });
    } catch {
      setError('No se pudo traer la cotización. Revisá la conexión o cargala a mano.');
    }
    setConsultando(false);
  }

  function guardar() {
    const nuevos: TipoCambio[] = [];
    for (const moneda of MONEDAS_CAMBIO) {
      const texto = valores[moneda].trim();
      const numero = parsearNumero(texto);
      if (texto && (numero === null || numero <= 0)) return setError(`El valor de ${moneda} no es un número válido.`);
      const anterior = datos?.tipos_cambio.find((t) => t.moneda === moneda);
      // Solo cambia la fecha de actualización si cambió el valor.
      const cambio = numero !== (anterior?.ars_por_unidad ?? null);
      nuevos.push({ moneda, ars_por_unidad: numero, actualizado: cambio ? (numero === null ? null : hoyISO()) : (anterior?.actualizado ?? null) });
    }
    const cotizacion = { automatica: modo !== 'Manual', dolar: casa };
    void ejecutar((d) => ({ ...d, tipos_cambio: nuevos, cotizacion }), 'Actualizar tipos de cambio', 'Tipos de cambio guardados');
  }

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} />}>
      <Seccion titulo="Cotización">
        <Opciones etiqueta="Actualización" opciones={MODOS} valor={modo} onCambio={setModo} />
        <Opciones etiqueta="Dólar de referencia" opciones={CASAS_DOLAR.map((c) => NOMBRES_CASA_DOLAR[c])} valor={nombreDolar} onCambio={setNombreDolar} />
        <Text style={texto.secundario}>
          {modo === 'Manual'
            ? 'Los valores quedan fijos hasta que los cambies.'
            : `Al abrir la app, una vez por día, se trae el dólar ${nombreDolar ?? 'blue'} (precio de venta) y se calculan el euro y la corona con el cruce internacional.`}
        </Text>
        <BotonTactil titulo={consultando ? 'Consultando…' : 'Traer cotización de hoy'} icono="cloud-download-outline" variante="secundario" cargando={consultando} onPress={() => void traerCotizacion()} />
      </Seccion>
      <Seccion titulo="¿Cuántos pesos vale cada moneda?" retraso={60}>
        <Text style={texto.secundario}>Se usan para comparar tus gastos en pesos con el presupuesto en dólares.</Text>
        {MONEDAS_CAMBIO.map((m) => (
          <Campo
            key={m}
            etiqueta={`1 ${m} =`}
            valor={valores[m]}
            onCambio={(v) => setValores((actuales) => ({ ...actuales, [m]: v }))}
            teclado="decimal-pad"
            placeholder="Sin cargar"
            prefijo="$"
          />
        ))}
      </Seccion>
    </Formulario>
  );
}
