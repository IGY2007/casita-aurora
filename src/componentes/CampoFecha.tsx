// Selector de fecha (u hora) nativo del navegador: en el iPhone abre la ruedita de iOS.
// La app es solo web, así que se usa directamente un <input type="date"> / <input type="time"> del DOM.
import { createElement } from 'react';
import { Text, View } from 'react-native';

import { colores, esOscuro, espacio, radios, tam, texto } from '@/tema';

interface PropsCampoFecha {
  etiqueta: string;
  valor: string; // AAAA-MM-DD, o HH:MM si tipo es 'time'
  onCambio: (v: string) => void;
  tipo?: 'date' | 'time';
}

export function CampoFecha({ etiqueta, valor, onCambio, tipo = 'date' }: PropsCampoFecha) {
  return (
    <View style={{ gap: espacio(1.5), flex: tipo === 'time' ? 1 : undefined }}>
      <Text style={texto.etiqueta}>{etiqueta}</Text>
      {createElement('input', {
        type: tipo,
        value: valor,
        onChange: (e: { target: { value: string } }) => onCambio(e.target.value),
        style: {
          fontSize: tam(16),
          fontFamily: 'inherit',
          color: colores.texto,
          colorScheme: esOscuro ? 'dark' : 'light',
          backgroundColor: colores.fondo,
          border: `1px solid ${colores.borde}`,
          borderRadius: radios.campo,
          padding: '12px 14px',
          minHeight: 48,
          boxSizing: 'border-box',
          width: '100%',
          WebkitAppearance: 'none',
        },
      })}
    </View>
  );
}
