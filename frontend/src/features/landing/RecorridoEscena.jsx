import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AMARILLO, Bloque, CREMA, Elemento, NARANJA, OLIVA } from './Escena';

// Recorrido 3D "Del cajón a su segunda vida": cinco islas sobre un camino.
// No hay animación propia: cada cuadro depende solo del progreso del scroll (frameloop="demand").
const PASO = 4.2;
const PUNTOS = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3((i - 2) * PASO, 0, i % 2 ? -0.7 : 0.4));
const CURVA = new THREE.CatmullRomCurve3(PUNTOS, false, 'catmullrom', 0.5);
const ELEMENTOS = [null, 1, 2, 4, 5]; // null = cajón propio; el resto reutiliza las figuras de la landing

function Cajon() {
  return (
    <group position={[0, -0.12, 0]}>
      <Bloque posicion={[0, 0.12, -0.15]} tamano={[1.2, 0.62, 0.8]} color={OLIVA} />
      <Bloque posicion={[0, 0.28, 0.3]} tamano={[1.0, 0.26, 0.75]} color={NARANJA} />
      <Bloque posicion={[0, 0.415, 0.3]} tamano={[0.9, 0.02, 0.65]} color={CREMA} />
      <Bloque posicion={[0, 0.28, 0.69]} tamano={[0.34, 0.06, 0.05]} color={CREMA} />
      <Bloque posicion={[-0.18, 0.445, 0.28]} tamano={[0.24, 0.04, 0.44]} color={OLIVA} />
      <Bloque posicion={[-0.18, 0.47, 0.28]} tamano={[0.19, 0.01, 0.36]} color={AMARILLO} />
      <Bloque posicion={[0.22, 0.45, 0.33]} tamano={[0.3, 0.05, 0.2]} color={OLIVA} />
    </group>
  );
}

function Isla({ indice }) {
  const p = PUNTOS[indice];
  const etapa = ELEMENTOS[indice];
  return (
    <group position={[p.x, 0, p.z]} rotation={[0, 0.35, 0]}>
      <mesh position={[0, -0.75, 0]}><cylinderGeometry args={[1.3, 1.5, 0.3, 6]} /><meshStandardMaterial color={OLIVA} flatShading /></mesh>
      <mesh position={[0, -0.48, 0]}><cylinderGeometry args={[1.25, 1.3, 0.25, 6]} /><meshStandardMaterial color="#D8C09D" flatShading /></mesh>
      {etapa == null ? <Cajon /> : <Elemento etapa={etapa} />}
    </group>
  );
}

function Camino({ progreso }) {
  const puntos = useMemo(() => {
    const lista = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const v = CURVA.getPointAt(t);
      if (PUNTOS.every((c) => Math.hypot(c.x - v.x, c.z - v.z) > 1.45)) lista.push({ t, v });
    }
    return lista;
  }, []);
  const refs = useRef([]);
  useFrame(() => {
    refs.current.forEach((m, i) => { if (m) m.color.set(puntos[i].t <= progreso.current ? AMARILLO : OLIVA); });
  });
  return puntos.map(({ t, v }, i) => (
    <mesh key={t} position={[v.x, -0.58, v.z]}>
      <boxGeometry args={[0.16, 0.08, 0.16]} />
      <meshStandardMaterial ref={(m) => { refs.current[i] = m; }} color={OLIVA} flatShading />
    </mesh>
  ));
}

function Portatil({ progreso }) {
  const ref = useRef();
  const tapa = useRef();
  useFrame(() => {
    const t = progreso.current;
    const v = CURVA.getPointAt(t);
    const d = CURVA.getTangentAt(t);
    // Sobre cada isla el equipo baja un poco y abre la tapa; entre islas viaja elevado.
    const cerca = Math.abs(((t * 4) % 1) - 0.5) * 2; // 1 sobre una isla, 0 a mitad de camino
    if (ref.current) {
      ref.current.position.set(v.x, 0.85 + (1 - cerca) * 0.35, v.z + 0.15);
      ref.current.rotation.y = Math.atan2(d.x, d.z) - Math.PI / 2 + 0.35;
    }
    if (tapa.current) tapa.current.rotation.x = -0.25 - cerca * 1.0;
  });
  return (
    <group ref={ref} scale={0.8}>
      <Bloque posicion={[0, 0, 0]} tamano={[0.9, 0.06, 0.6]} color={OLIVA} />
      <Bloque posicion={[0, 0.035, 0.05]} tamano={[0.74, 0.01, 0.32]} color={AMARILLO} />
      <group ref={tapa} position={[0, 0.03, -0.3]}>
        <Bloque posicion={[0, 0.3, 0]} tamano={[0.9, 0.6, 0.05]} color={OLIVA} />
        <Bloque posicion={[0, 0.3, 0.03]} tamano={[0.78, 0.48, 0.01]} color={CREMA} />
      </group>
    </group>
  );
}

function Camara({ progreso, invalidarRef }) {
  const { camera, invalidate, size } = useThree();
  useEffect(() => { invalidarRef.current = invalidate; return () => { invalidarRef.current = null; }; }, [invalidate, invalidarRef]);
  useFrame(() => {
    const v = CURVA.getPointAt(progreso.current);
    const lejos = size.width < 700 ? 6.4 : 5.4;
    camera.position.set(v.x + 1.1, 2.25, lejos);
    camera.lookAt(v.x + 0.3, 0.05, 0);
  });
  return null;
}

export default function RecorridoEscena({ progreso, invalidarRef }) {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark'));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => o.disconnect();
  }, []);
  return (
    <Canvas frameloop="demand" camera={{ position: [-7, 2.7, 7], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <ambientLight intensity={dark ? 1.4 : 2.2} />
      <directionalLight position={[3, 5, 5]} intensity={dark ? 2 : 3} color={dark ? AMARILLO : '#fff5d8'} />
      <Camara progreso={progreso} invalidarRef={invalidarRef} />
      {PUNTOS.map((_, i) => <Isla key={i} indice={i} />)}
      <Camino progreso={progreso} />
      <Portatil progreso={progreso} />
    </Canvas>
  );
}
