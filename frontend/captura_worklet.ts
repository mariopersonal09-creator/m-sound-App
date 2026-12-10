// Procesador de audio que copia, bloque a bloque, las muestras de cada canal de entrada y se las
// manda a la página. Corre en el hilo de audio del navegador (AudioWorklet). Etapa 6.
// No procesa nada: solo copia. El análisis está en core/captura.ts.

// Tipos mínimos del ámbito del AudioWorklet (no vienen en la biblioteca "DOM" de TypeScript).
declare abstract class AudioWorkletProcessor {
  readonly port: MessagePort;
  abstract process(entradas: Float32Array[][]): boolean;
}
declare function registerProcessor(nombre: string, procesador: new () => AudioWorkletProcessor): void;

class Grabador extends AudioWorkletProcessor {
  private grabando = true;

  constructor() {
    super();
    this.port.onmessage = evento => { if (evento.data === "parar") this.grabando = false; };
  }

  process(entradas: Float32Array[][]): boolean {
    const entrada = entradas[0];
    if (this.grabando && entrada && entrada.length) {
      // Se copian los datos: el navegador reutiliza estos arreglos en el siguiente bloque.
      this.port.postMessage(entrada.map(canal => canal.slice()));
    }
    return this.grabando;
  }
}

registerProcessor("msound-grabador", Grabador);
