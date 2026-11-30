// Declaraciones mínimas de Node que usan las pruebas.
// Se escriben aquí para no instalar @types/node (regla: solo TypeScript y Vitest).
interface ImportMeta {
  /** URL del archivo actual (Node y Vitest la proporcionan). */
  readonly url: string;
}

declare module "node:fs" {
  export function readFileSync(path: string | URL): Uint8Array;
  export function readFileSync(path: string | URL, encoding: "utf8"): string;
}
