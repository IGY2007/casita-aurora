// Primera vez en un celular: se pega el código de acceso (lo genera quien ya usa la app, en Inicio →
// "Invitar a otra persona"). También se puede conectar con usuario, repositorio y token a mano.
import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';

import { leerCodigoAcceso } from '@/datos/acceso';
import { useDatos } from '@/datos/DatosProvider';
import type { ConfigGitHub } from '@/datos/github';
import { colores, espacio, tam, texto } from '@/tema';

import { Acciones, Campo, MasOpciones, Seccion } from './formulario';

const logo = require('../../assets/icon.png');

export function PantallaConexion() {
  const { configurar } = useDatos();
  const [codigo, setCodigo] = useState('');
  const [propietario, setPropietario] = useState('');
  const [repositorio, setRepositorio] = useState('casita-aurora-datos');
  const [token, setToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [conectando, setConectando] = useState(false);

  async function conectar() {
    let config: ConfigGitHub | null = null;
    if (codigo.trim()) {
      config = leerCodigoAcceso(codigo);
      if (!config) return setError('El código no es válido. Copialo entero, empieza con CASITA-.');
    } else if (propietario.trim() && token.trim()) {
      config = { propietario: propietario.trim(), repositorio: repositorio.trim(), token: token.trim() };
    } else {
      return setError('Pegá el código de acceso que te mandaron.');
    }
    setConectando(true);
    setError(null);
    try {
      await configurar(config);
    } catch (e) {
      setError(e instanceof TypeError ? 'Sin conexión a internet.' : e instanceof Error ? e.message : String(e));
      setConectando(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colores.fondo }} contentContainerStyle={{ padding: espacio(5), paddingTop: espacio(16), gap: espacio(5) }}>
      <View style={{ alignItems: 'center', gap: espacio(3) }}>
        <Image source={logo} style={{ width: 96, height: 96, borderRadius: 48 }} />
        <Text style={texto.titulo}>Casita Aurora</Text>
        <Text style={[texto.secundario, { textAlign: 'center', fontSize: tam(16) }]}>¡Bienvenido! Pegá el código de acceso que te mandaron. Se hace una sola vez.</Text>
      </View>
      <Seccion>
        <Campo etiqueta="Código de acceso" valor={codigo} onCambio={setCodigo} placeholder="CASITA-…" multilinea />
        <Text style={[texto.secundario, { fontSize: tam(13) }]}>Mantené apretado el campo y elegí “Pegar”.</Text>
        <MasOpciones titulo="Conectar con usuario y token">
          <Campo etiqueta="Usuario de GitHub" valor={propietario} onCambio={setPropietario} placeholder="IGY2007" />
          <Campo etiqueta="Repositorio de datos" valor={repositorio} onCambio={setRepositorio} />
          <Campo etiqueta="Token" valor={token} onCambio={setToken} placeholder="github_pat_…" />
        </MasOpciones>
      </Seccion>
      <Acciones guardando={conectando} error={error} onGuardar={conectar} textoGuardar="Entrar" />
    </ScrollView>
  );
}
