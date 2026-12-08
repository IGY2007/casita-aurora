// Invitar a otra persona (ej. Papá): se pega un token nuevo creado para esa persona, la app comprueba que
// funciona y arma un mensaje con el link de la app y el código de acceso, listo para mandar por WhatsApp.
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAviso } from '@/componentes/Aviso';
import { BotonTactil } from '@/componentes/BotonTactil';
import { Campo, Formulario, Seccion } from '@/componentes/formulario';
import { crearCodigoAcceso } from '@/datos/acceso';
import { useDatos } from '@/datos/DatosProvider';
import { leerDatos } from '@/datos/github';
import { colores, espacio, radios, tam, texto } from '@/tema';

const URL_APP = 'https://igy2007.github.io/casita-aurora/';
const URL_NUEVO_TOKEN = 'https://github.com/settings/personal-access-tokens/new';

function Paso({ numero, children }: { numero: number; children: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: espacio(3) }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colores.acentoSuave, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: tam(13), fontWeight: '700', color: colores.acento }}>{numero}</Text>
      </View>
      <Text style={[texto.cuerpo, { flex: 1, fontSize: tam(15), lineHeight: tam(21) }]}>{children}</Text>
    </View>
  );
}

export default function PantallaInvitar() {
  const { config } = useDatos();
  const avisar = useAviso();
  const [token, setToken] = useState('');
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [probando, setProbando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generar() {
    if (!config) return;
    const nuevo = { ...config, token: token.trim() };
    if (!nuevo.token) return setError('Pegá el token que creaste para esa persona.');
    if (nuevo.token === config.token) return setError('Ese es tu propio token: creá uno nuevo para esa persona, así lo podés borrar aparte.');
    setProbando(true);
    setError(null);
    try {
      await leerDatos(nuevo); // si el token no tiene permiso, falla acá y no se manda un código que no anda
      setMensaje(
        `¡Hola! Te paso la app de Casita Aurora 🏡\n\n` +
          `1) Abrí este link en Safari: ${URL_APP}\n` +
          `2) Tocá Compartir (el cuadradito con la flecha) → "Agregar a inicio".\n` +
          `3) Abrí la app desde el ícono y pegá este mensaje entero:\n\n${crearCodigoAcceso(nuevo)}`,
      );
    } catch (e) {
      setError(e instanceof TypeError ? 'Sin conexión a internet.' : e instanceof Error ? e.message : String(e));
    }
    setProbando(false);
  }

  async function compartir() {
    if (!mensaje) return;
    try {
      if (typeof navigator.share === 'function') await navigator.share({ text: mensaje });
      else {
        await navigator.clipboard.writeText(mensaje);
        avisar('Mensaje copiado');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) avisar('No se pudo compartir');
    }
  }

  async function copiar() {
    if (!mensaje) return;
    await navigator.clipboard.writeText(mensaje).then(
      () => avisar('Mensaje copiado'),
      () => avisar('No se pudo copiar'),
    );
  }

  return (
    <Formulario pie={<BotonTactil titulo={probando ? 'Comprobando…' : 'Generar código'} icono="key-outline" cargando={probando} onPress={() => void generar()} />}>
      <Seccion titulo="1. Creá un token para esa persona">
        <Paso numero={1}>Tocá el botón de abajo: se abre GitHub.</Paso>
        <Paso numero={2}>Nombre: por ejemplo “Casita Aurora – Papá”. Vencimiento: el que quieras.</Paso>
        <Paso numero={3}>Repository access → Only select repositories → casita-aurora-datos.</Paso>
        <Paso numero={4}>Permissions → Contents: Read and write. Nada más.</Paso>
        <Paso numero={5}>Generate token, copialo y pegalo acá abajo.</Paso>
        <BotonTactil titulo="Abrir GitHub" icono="open-outline" variante="secundario" onPress={() => window.open(URL_NUEVO_TOKEN, '_blank')} />
      </Seccion>
      <Seccion titulo="2. Pegá el token" retraso={60}>
        <Campo etiqueta="Token de esa persona" valor={token} onCambio={setToken} placeholder="github_pat_…" />
        {error && <Text style={{ color: colores.peligro, fontSize: tam(14) }}>{error}</Text>}
      </Seccion>
      {mensaje && (
        <Seccion titulo="3. Mandale este mensaje" retraso={0}>
          <View style={{ backgroundColor: colores.fondo, borderRadius: radios.campo, padding: espacio(3) }}>
            <Text style={[texto.cuerpo, { fontSize: tam(14) }]} selectable>
              {mensaje}
            </Text>
          </View>
          <BotonTactil titulo="Compartir (WhatsApp…)" icono="share-outline" variante="acento" onPress={() => void compartir()} />
          <BotonTactil titulo="Copiar" icono="copy-outline" variante="secundario" onPress={() => void copiar()} />
          <Text style={[texto.secundario, { fontSize: tam(13) }]}>El código tiene el token adentro: mandalo solo por privado. Si pierde el celular, borrás ese token en GitHub.</Text>
        </Seccion>
      )}
    </Formulario>
  );
}
