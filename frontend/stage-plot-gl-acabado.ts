export const ACABADO = { mate: 0, piel: 1, tela: 2, pelo: 3, metal: 4, laca: 5, luz: 6, tablero: 7, goma: 8, ojo: 9 } as const;

/** `marca`: 1, tela con relieve en la lámina; 2, lámina a color que se tiñe y se recorta; 3, como 1 sin tope de brillo, para conservar el color de la prenda. */
export interface Fisico { rugosidad: number; metal: number; tipo: number; marca?: number }
