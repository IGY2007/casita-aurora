// Lista que se reordena manteniendo apretado un elemento y arrastrándolo (como en las listas del iPhone).
// Es solo web: escucha los toques del navegador directamente, porque para frenar el desplazamiento de la
// pantalla mientras se arrastra hace falta un `touchmove` no pasivo (los eventos de React son pasivos).
// Un toque corto sigue funcionando normal (abre, tilda, etc.); si el dedo se mueve antes de tiempo, es un scroll.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { colores, sombra } from '@/tema';

const ESPERA_MS = 380; // cuánto hay que mantener apretado para empezar a arrastrar
const TOLERANCIA_PX = 8; // si el dedo se mueve más antes de la espera, es un desplazamiento

interface Arrastre {
  id: string;
  desde: number;
  hasta: number;
  dy: number;
  alto: number;
}

interface PropsListaOrdenable<T> {
  items: T[];
  clave: (item: T) => string;
  render: (item: T, indice: number, arrastrando: boolean) => ReactNode;
  onOrdenar: (ids: string[]) => void;
}

export function ListaOrdenable<T>({ items, clave, render, onOrdenar }: PropsListaOrdenable<T>) {
  const contenedor = useRef<View>(null);
  const filas = useRef(new Map<string, HTMLElement>());
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  // Lo que necesitan los listeners del navegador sin volver a registrarse en cada render.
  const ultimo = useRef({ ids: items.map(clave), onOrdenar });
  ultimo.current = { ids: items.map(clave), onOrdenar };

  useEffect(() => {
    const raiz = contenedor.current as unknown as HTMLElement | null;
    if (!raiz) return;
    let temporizador: ReturnType<typeof setTimeout> | null = null;
    let inicio: { x: number; y: number; id: string } | null = null;
    // Posiciones de las filas al empezar a arrastrar (centro vertical de cada una, en orden).
    let centros: { id: string; centro: number }[] = [];
    let activo: Arrastre | null = null;
    let anularClick = false;

    const cancelar = () => {
      if (temporizador) clearTimeout(temporizador);
      temporizador = null;
      inicio = null;
    };

    const alTocar = (e: TouchEvent) => {
      const toque = e.touches[0];
      if (!toque || e.touches.length > 1) return cancelar();
      const id = [...filas.current.entries()].find(([, el]) => el.contains(e.target as Node))?.[0];
      if (!id) return;
      inicio = { x: toque.clientX, y: toque.clientY, id };
      temporizador = setTimeout(() => {
        if (!inicio) return;
        const ids = ultimo.current.ids;
        centros = ids.map((x) => {
          const r = filas.current.get(x)?.getBoundingClientRect();
          return { id: x, centro: r ? r.top + r.height / 2 : 0 };
        });
        const desde = ids.indexOf(inicio.id);
        const alto = filas.current.get(inicio.id)?.getBoundingClientRect().height ?? 60;
        activo = { id: inicio.id, desde, hasta: desde, dy: 0, alto };
        setArrastre(activo);
        navigator.vibrate?.(10);
      }, ESPERA_MS);
    };

    const alMover = (e: TouchEvent) => {
      const toque = e.touches[0];
      if (!toque || !inicio) return;
      if (!activo) {
        if (Math.abs(toque.clientY - inicio.y) > TOLERANCIA_PX || Math.abs(toque.clientX - inicio.x) > TOLERANCIA_PX) cancelar();
        return;
      }
      e.preventDefault(); // mientras se arrastra, la pantalla no se desplaza
      const dy = toque.clientY - inicio.y;
      const propio = centros[activo.desde]?.centro ?? 0;
      // Nuevo lugar: cuántas de las otras filas quedan por encima del centro de la que se arrastra.
      const hasta = centros.filter((c) => c.id !== activo?.id && c.centro < propio + dy).length;
      activo = { ...activo, dy, hasta };
      setArrastre(activo);
    };

    const alSoltar = () => {
      if (activo) {
        const { desde, hasta } = activo;
        if (desde !== hasta) {
          const ids = [...ultimo.current.ids];
          const [movido] = ids.splice(desde, 1);
          if (movido) ids.splice(hasta, 0, movido);
          ultimo.current.onOrdenar(ids);
        }
        // El toque largo no tiene que abrir ni tildar nada al soltar.
        anularClick = true;
        setTimeout(() => (anularClick = false), 400);
      }
      activo = null;
      setArrastre(null);
      cancelar();
    };

    const alClick = (e: MouseEvent) => {
      if (!anularClick) return;
      e.stopPropagation();
      e.preventDefault();
    };
    // Sin el menú de "copiar / buscar" del iPhone al mantener apretado.
    const alMenu = (e: Event) => e.preventDefault();

    raiz.addEventListener('touchstart', alTocar, { passive: true });
    raiz.addEventListener('touchmove', alMover, { passive: false });
    raiz.addEventListener('touchend', alSoltar);
    raiz.addEventListener('touchcancel', alSoltar);
    raiz.addEventListener('click', alClick, true);
    raiz.addEventListener('contextmenu', alMenu);
    return () => {
      cancelar();
      raiz.removeEventListener('touchstart', alTocar);
      raiz.removeEventListener('touchmove', alMover);
      raiz.removeEventListener('touchend', alSoltar);
      raiz.removeEventListener('touchcancel', alSoltar);
      raiz.removeEventListener('click', alClick, true);
      raiz.removeEventListener('contextmenu', alMenu);
    };
  }, []);

  // Corrimiento de cada fila: la arrastrada sigue al dedo; las del medio le hacen lugar.
  function corrimiento(i: number, id: string): number {
    if (!arrastre) return 0;
    if (id === arrastre.id) return arrastre.dy;
    const { desde, hasta, alto } = arrastre;
    if (desde < hasta && i > desde && i <= hasta) return -alto;
    if (desde > hasta && i >= hasta && i < desde) return alto;
    return 0;
  }

  return (
    <View ref={contenedor}>
      {items.map((item, i) => {
        const id = clave(item);
        const arrastrando = arrastre?.id === id;
        return (
          <View
            key={id}
            ref={(el) => {
              const nodo = el as unknown as HTMLElement | null;
              if (nodo) {
                nodo.style.setProperty('-webkit-touch-callout', 'none');
                nodo.style.setProperty('-webkit-user-select', 'none');
                filas.current.set(id, nodo);
              } else filas.current.delete(id);
            }}
            style={[
              { transform: [{ translateY: corrimiento(i, id) }, { scale: arrastrando ? 1.03 : 1 }], backgroundColor: colores.tarjeta, userSelect: 'none' },
              arrastrando ? { zIndex: 10, borderRadius: 12, ...sombra, shadowOpacity: 0.25 } : ({ transitionProperty: 'transform', transitionDuration: '150ms' } as object),
            ]}
          >
            {render(item, i, arrastrando)}
          </View>
        );
      })}
    </View>
  );
}
