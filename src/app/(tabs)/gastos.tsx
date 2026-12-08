// Gastos: compras de materiales agrupadas por mes. Arriba a la derecha, la lista de compras.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Tactil } from '@/componentes/BotonTactil';
import { iconoCategoria } from '@/componentes/iconos';
import { Lista } from '@/componentes/Lista';
import { useDatos } from '@/datos/DatosProvider';
import { colores, espacio, radios, tam } from '@/tema';

function BotonListaCompras({ cantidad }: { cantidad: number }) {
  return (
    <Tactil
      onPress={() => router.push('/lista-compras')}
      estilo={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espacio(1.5),
        paddingVertical: espacio(2),
        paddingHorizontal: espacio(3),
        borderRadius: radios.chip,
        backgroundColor: colores.tarjeta,
        borderWidth: 1,
        borderColor: colores.borde,
      }}
    >
      <Ionicons name="cart-outline" size={20} color={colores.texto} />
      <Text style={{ fontSize: tam(14), fontWeight: '600', color: colores.texto }}>Lista de compras</Text>
      {cantidad > 0 && (
        <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colores.acento, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: tam(12), fontWeight: '700', color: colores.sobreAcento }}>{cantidad}</Text>
        </View>
      )}
    </Tactil>
  );
}

export default function PantallaGastos() {
  const { datos } = useDatos();
  const items = (datos?.gastos ?? []).map((g) => ({
    id: g.id,
    fecha: g.fecha,
    icono: iconoCategoria(g.categoria),
    titulo: g.material,
    subtitulo: g.categoria,
    monto: g.monto,
    moneda: g.moneda,
    detalleMonto: g.estado ?? undefined,
  }));
  const enLista = (datos?.materiales.filter((m) => m.en_lista && !m.comprado && !m.disponible).length ?? 0) + (datos?.compras_extra.length ?? 0);

  return (
    <Lista
      titulo="Gastos"
      formulario="/gasto"
      items={items}
      textoVacio="Todavía no hay gastos."
      iconoVacio="receipt-outline"
      etiquetaBoton="Cargar compra"
      accion={<BotonListaCompras cantidad={enLista} />}
    />
  );
}
