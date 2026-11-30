// FFT radix-2 in situ. Port literal de fft del prototipo (HTML, líneas 131-158).
//
// Convención: exponente negativo, X[k] = Σ x[n]·e^(−j2πkn/N) (ver docs/convenciones.md).
// Requisito (igual que en el HTML, que no lo comprueba): real.length = imag.length = N,
// con N potencia de 2. Sin normalización.

export function fft(real: Float64Array, imag: Float64Array): void {
  const n = real.length;
  // 1) Reordenación por inversión de bits.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imag[i], imag[j]] = [imag[j], imag[i]];
    }
  }
  // 2) Mariposas, con factores de giro e^(−j2πk/length).
  for (let length = 2; length <= n; length *= 2) {
    const half = length / 2;
    const delta = -2 * Math.PI / length;
    for (let k = 0; k < half; k++) {
      const cos = Math.cos(k * delta), sin = Math.sin(k * delta);
      for (let first = k; first < n; first += length) {
        const second = first + half;
        const re = real[second] * cos - imag[second] * sin;
        const im = real[second] * sin + imag[second] * cos;
        real[second] = real[first] - re;
        imag[second] = imag[first] - im;
        real[first] += re;
        imag[first] += im;
      }
    }
  }
}
