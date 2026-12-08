// Precio del jornal (día completo); el medio día se calcula como la mitad.
import { useState } from 'react';
import { Text } from 'react-native';

import { Acciones, Campo, Formulario, Opciones, Seccion } from '@/componentes/formulario';
import { useGuardado } from '@/componentes/useGuardado';
import { useDatos } from '@/datos/DatosProvider';
import { formatoMoneda, numeroATexto, parsearNumero, simboloMoneda } from '@/datos/formato';
import { MONEDAS, type Moneda } from '@/datos/tipos';
import { tam, texto } from '@/tema';

export default function FormularioJornal() {
  const { datos } = useDatos();
  const [monto, setMonto] = useState(numeroATexto(datos?.jornal.monto ?? null));
  const [moneda, setMoneda] = useState<Moneda | null>(datos?.jornal.moneda ?? 'USD');
  const { guardando, error, setError, ejecutar } = useGuardado('/horas');
  const montoNum = parsearNumero(monto);

  function guardar() {
    if (montoNum === null || montoNum <= 0) return setError('Escribí cuánto se cobra el día, por ejemplo 50.');
    if (!moneda) return setError('Elegí la moneda.');
    const jornal = { monto: montoNum, moneda };
    void ejecutar((d) => ({ ...d, jornal }), `Jornal: ${formatoMoneda(montoNum, moneda)}`, 'Jornal actualizado');
  }

  return (
    <Formulario pie={<Acciones guardando={guardando} error={error} onGuardar={guardar} />}>
      <Seccion titulo="¿Cuánto se cobra el día?">
        <Campo etiqueta="Día completo" valor={monto} onCambio={setMonto} teclado="decimal-pad" placeholder="50" prefijo={simboloMoneda(moneda)} />
        <Opciones etiqueta="Moneda" opciones={MONEDAS} valor={moneda} onCambio={setMoneda} />
        {montoNum !== null && moneda && <Text style={texto.secundario}>Medio día: {formatoMoneda(montoNum / 2, moneda)}</Text>}
        <Text style={[texto.secundario, { fontSize: tam(13) }]}>Se usa al cargar jornadas nuevas. Las ya cargadas no cambian.</Text>
      </Seccion>
    </Formulario>
  );
}
