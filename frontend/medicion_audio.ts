// Grabación en el navegador con Web Audio: reproduce el barrido y graba a la vez los canales de
// entrada (micrófono y lazo). Etapa 6. Nada sale del equipo.
//
// Se pide la entrada SIN cancelación de eco, SIN supresión de ruido y SIN control automático
// de ganancia: cualquiera de ellos cambiaría la señal que se quiere medir. Si el navegador no
// entrega dos canales, se informa; sin lazo los tiempos no sirven para comparar tomas.
//
// Además hay un modo SIMULADO para probar el flujo sin equipo (no es una medición).

export interface Entrada {
  id: string;
  nombre: string;
}

export interface Grabacion {
  /** Un arreglo por canal recibido. */
  canales: Float32Array[];
  /** Hz reales del contexto de audio. */
  rate: number;
  /** Canales que entregó el navegador. */
  canalesRecibidos: number;
}

export interface OpcionesGrabacion {
  deviceId?: string;
  rate: number;
  /** Señal a reproducir, ya con la espera inicial (silencio) incluida. */
  reproduccion: Float32Array;
  /** s que se sigue grabando después de la reproducción (cola). */
  cola: number;
  /** URL del módulo del grabador (captura_worklet.js). */
  urlWorklet: string;
}

/** Lista las entradas de audio. Pide permiso una vez para poder ver sus nombres. */
export async function listarEntradas(): Promise<Entrada[]> {
  const permiso = await navigator.mediaDevices.getUserMedia({ audio: true });
  permiso.getTracks().forEach(t => t.stop());
  const dispositivos = await navigator.mediaDevices.enumerateDevices();
  return dispositivos.filter(d => d.kind === "audioinput").map((d, i) => ({ id: d.deviceId, nombre: d.label || `Entrada ${i + 1}` }));
}

function restricciones(deviceId?: string): MediaStreamConstraints {
  return {
    audio: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      channelCount: { ideal: 2 },
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  };
}

/** Graba la entrada mientras reproduce `reproduccion` por la salida predeterminada. */
export async function grabar(o: OpcionesGrabacion): Promise<Grabacion> {
  const flujo = await navigator.mediaDevices.getUserMedia(restricciones(o.deviceId));
  let contexto: AudioContext;
  try {
    contexto = new AudioContext({ sampleRate: o.rate, latencyHint: "interactive" });
  } catch (error) {
    // Sin contexto no hay grabación: la entrada no debe quedar abierta.
    flujo.getTracks().forEach(t => t.stop());
    throw error;
  }
  try {
    await contexto.audioWorklet.addModule(o.urlWorklet);
    const pista = flujo.getAudioTracks()[0];
    const canalesRecibidos = pista.getSettings().channelCount ?? 1;
    const fuente = contexto.createMediaStreamSource(flujo);
    const grabador = new AudioWorkletNode(contexto, "msound-grabador", {
      numberOfInputs: 1, numberOfOutputs: 0, channelCount: Math.max(1, canalesRecibidos),
      channelCountMode: "explicit", channelInterpretation: "discrete",
    });
    const bloques: Float32Array[][] = [];
    grabador.port.onmessage = evento => bloques.push(evento.data as Float32Array[]);
    fuente.connect(grabador);

    const buffer = contexto.createBuffer(1, o.reproduccion.length, contexto.sampleRate);
    buffer.copyToChannel(o.reproduccion as Float32Array<ArrayBuffer>, 0);
    const reproductor = contexto.createBufferSource();
    reproductor.buffer = buffer;
    reproductor.connect(contexto.destination);
    // Se empieza a grabar antes de reproducir: la espera del barrido protege el inicio.
    reproductor.start(contexto.currentTime + 0.05);
    const total = o.reproduccion.length / contexto.sampleRate + o.cola + 0.1;
    await new Promise(resolver => setTimeout(resolver, total * 1000));
    grabador.port.postMessage("parar");
    fuente.disconnect();

    const n = bloques.reduce((s, b) => s + b[0].length, 0);
    const canales = Array.from({ length: Math.max(1, canalesRecibidos) }, (_, c) => {
      const salida = new Float32Array(n);
      let i = 0;
      for (const b of bloques) { salida.set(b[c] ?? new Float32Array(b[0].length), i); i += b[0].length; }
      return salida;
    });
    return { canales, rate: contexto.sampleRate, canalesRecibidos };
  } finally {
    flujo.getTracks().forEach(t => t.stop());
    await contexto.close();
  }
}

/** Graba un momento sin reproducir nada, para el medidor de nivel. */
export async function escuchar(deviceId: string | undefined, rate: number, segundos: number, urlWorklet: string): Promise<Grabacion> {
  return grabar({ deviceId, rate, reproduccion: new Float32Array(Math.round(rate * 0.01)), cola: segundos, urlWorklet });
}

// ---------- modo simulado (no es una medición) ----------

export interface Simulacion {
  /** Latencia simulada de la interfaz y el navegador (muestras). */
  latencia: number;
  /** Llegadas acústicas al micrófono (muestras desde la salida eléctrica) con su amplitud. */
  llegadas: [number, number][];
  /** Amplitud del ruido. */
  ruido: number;
  semilla: number;
}

/** Genera una «grabación» de dos canales (micrófono, lazo) a partir de la reproducción. */
export function grabacionSimulada(reproduccion: Float32Array, rate: number, cola: number, s: Simulacion): Grabacion {
  let estado = s.semilla >>> 0 || 1;
  const azar = () => { estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0; return estado / 4294967296; };
  const n = reproduccion.length + Math.round(cola * rate);
  const mic = new Float32Array(n), lazo = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const kLazo = i - s.latencia;
    lazo[i] = (kLazo >= 0 && kLazo < reproduccion.length ? 0.5 * reproduccion[kLazo] : 0) + s.ruido * (azar() * 2 - 1);
    let v = 0;
    for (const [retardo, amplitud] of s.llegadas) {
      const k = i - s.latencia - retardo;
      if (k >= 0 && k < reproduccion.length) v += amplitud * reproduccion[k];
    }
    mic[i] = v + s.ruido * (azar() * 2 - 1);
  }
  return { canales: [mic, lazo], rate, canalesRecibidos: 2 };
}
