/** Une liste de nombres pour la carte graphique : elle grandit au besoin et sert à toutes les images. */
export class Pile {
  data = new Float32Array(2048);
  size = 0;

  constructor(private readonly stride: number) {}

  get count(): number {
    return this.size / this.stride;
  }

  clear() {
    this.size = 0;
  }

  push(...values: number[]) {
    if (this.size + values.length > this.data.length) {
      const bigger = new Float32Array(this.data.length * 2);
      bigger.set(this.data);
      this.data = bigger;
    }
    this.data.set(values, this.size);
    this.size += values.length;
  }

  get used(): Float32Array<ArrayBuffer> {
    return this.data.subarray(0, this.size) as Float32Array<ArrayBuffer>;
  }
}
