// Declaraciones mínimas de Node que usan las pruebas del asistente (Etapa 5B).
// Complementan tests/node-minimo.d.ts sin modificarlo: TypeScript une las dos declaraciones de
// "node:fs". Se escriben a mano para no instalar @types/node (regla: solo TypeScript y Vitest).

declare module "node:fs" {
  export function readdirSync(path: string | URL): string[];
}

declare module "node:url" {
  export function fileURLToPath(url: string | URL): string;
}

declare module "node:child_process" {
  export function execFileSync(
    archivo: string, argumentos: string[], opciones: { cwd?: string; encoding: "utf8" },
  ): string;
}

declare const process: { readonly execPath: string };
