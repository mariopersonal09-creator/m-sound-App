/** Tiempo en el que varias pulsaciones seguidas en un campo cuentan como un solo cambio. */
export const VENTANA_DE_ESCRITURA = 1500;

/** Historial de estados del plano (texto JSON) para deshacer y rehacer. */
export class Historial {
  private pasados: string[] = [];
  private futuros: string[] = [];
  private actual: string | undefined;
  private escritura = 0;

  constructor(private maximo = 60) {}

  get puedeDeshacer() { return this.pasados.length > 0; }
  get puedeRehacer() { return this.futuros.length > 0; }

  /** Anota el estado nuevo. Con `escribiendo`, las pulsaciones cercanas se funden en un solo paso. */
  registrar(estado: string, { escribiendo = false, ahora = Date.now() } = {}): void {
    if (estado === this.actual) return;
    const sigueEscribiendo = escribiendo && this.escritura > 0 && ahora - this.escritura < VENTANA_DE_ESCRITURA && !this.futuros.length;
    if (this.actual !== undefined && !sigueEscribiendo) {
      this.pasados.push(this.actual);
      if (this.pasados.length > this.maximo) this.pasados.shift();
    }
    this.actual = estado;
    this.futuros = [];
    this.escritura = escribiendo ? ahora : 0;
  }

  deshacer(): string | undefined {
    const anterior = this.pasados.pop();
    if (anterior === undefined || this.actual === undefined) return undefined;
    this.futuros.push(this.actual);
    this.actual = anterior;
    this.escritura = 0;
    return anterior;
  }

  rehacer(): string | undefined {
    const siguiente = this.futuros.pop();
    if (siguiente === undefined || this.actual === undefined) return undefined;
    this.pasados.push(this.actual);
    this.actual = siguiente;
    this.escritura = 0;
    return siguiente;
  }
}
