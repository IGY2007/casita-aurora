// Botón flotante fijo abajo a la derecha para agregar un registro: "+" con el texto de lo que hace
// (ej. "Cargar compra"), para que se entienda sin explicación.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

import { colores, espacio, tam } from '@/tema';

import { Tactil } from './BotonTactil';

export function BotonFlotante({ onPress, etiqueta }: { onPress: () => void; etiqueta: string }) {
  return (
    <View style={{ position: 'absolute', right: espacio(4), bottom: espacio(4) }}>
      <Tactil
        onPress={onPress}
        estilo={{
          height: 56,
          borderRadius: 28,
          paddingLeft: espacio(4),
          paddingRight: espacio(5),
          flexDirection: 'row',
          gap: espacio(1.5),
          backgroundColor: colores.texto,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <Ionicons name="add" size={28} color={colores.sobreTexto} />
        <Text style={{ color: colores.sobreTexto, fontSize: tam(16), fontWeight: '700' }}>{etiqueta}</Text>
      </Tactil>
    </View>
  );
}
