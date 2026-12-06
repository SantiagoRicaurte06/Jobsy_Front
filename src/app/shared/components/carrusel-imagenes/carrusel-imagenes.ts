import { Component, computed, input, signal } from '@angular/core';

/**
 * Galería de imágenes de un producto (MID#76): miniaturas, flechas, teclado
 * (← →) y deslizar en móvil. Con una imagen no hay controles; sin imágenes,
 * un marcador neutro.
 */
@Component({
  selector: 'jobsy-carrusel-imagenes',
  standalone: true,
  templateUrl: './carrusel-imagenes.html',
  styleUrl: './carrusel-imagenes.scss',
})
export class CarruselImagenesComponent {
  readonly imagenes = input<string[]>([]);
  readonly alt = input('');
  readonly actual = signal(0);
  readonly indice = computed(() => Math.min(this.actual(), Math.max(this.imagenes().length - 1, 0)));
  private inicioX: number | null = null;

  ir(i: number): void {
    const n = this.imagenes().length;
    if (n) this.actual.set((i + n) % n);
  }

  tecla(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight') { this.ir(this.indice() + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { this.ir(this.indice() - 1); e.preventDefault(); }
  }

  empezar(e: PointerEvent): void { this.inicioX = e.clientX; }

  soltar(e: PointerEvent): void {
    if (this.inicioX === null) return;
    const dx = e.clientX - this.inicioX;
    this.inicioX = null;
    if (Math.abs(dx) > 40) this.ir(this.indice() + (dx < 0 ? 1 : -1));
  }
}
