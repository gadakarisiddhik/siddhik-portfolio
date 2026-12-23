export interface Figure {
  name: string; means: string; range: [number, number, number];
  mount(at: { stage: HTMLElement; svg: SVGSVGElement; read: HTMLElement }, value: number): { destroy(): void };
}
