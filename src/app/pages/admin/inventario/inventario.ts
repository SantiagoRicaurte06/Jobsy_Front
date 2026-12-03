import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminStore } from '../../../core/services';
import { Product } from '../../../core/models';
import { nivelStock } from '../../../core/utils/stock';
import { CopPipe } from '../../../shared/pipes';
import { ModalComponent } from '../../../shared/components/modal/modal';
import { IconComponent } from '../../../shared/components/icon/icon';

type StockFilter = 'todos' | 'critico' | 'bajo' | 'ok';

@Component({
  selector: 'jobsy-admin-inventory',
  standalone: true,
  imports: [IconComponent, FormsModule, CopPipe, ModalComponent],
  templateUrl: './inventario.html',
  styleUrl: './inventario.scss',
})
export class AdminInventoryPage {
  private store = inject(AdminStore);

  readonly products = this.store.products;
  readonly unidadesTotales = this.store.unidadesTotales;
  readonly valorInventario = this.store.valorInventario;
  readonly criticos = this.store.stockCritico;
  readonly bajos = this.store.stockBajo;

  readonly filtro = signal<StockFilter>('todos');
  readonly aviso = signal('');

  /** Producto cuyo stock se esta ajustando a mano. */
  readonly ajustando = signal<Product | null>(null);
  readonly nuevoStock = signal(0);
  /** Motivo del ajuste manual: queda en la bitacora del MID (Front#103). */
  readonly motivoAjuste = signal('');
  readonly errorMotivo = signal('');

  readonly filtros: { value: StockFilter; label: string }[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'critico', label: 'Stock critico' },
    { value: 'bajo', label: 'Stock bajo' },
    { value: 'ok', label: 'Stock normal' },
  ];

  readonly visibles = computed(() => {
    const f = this.filtro();
    return this.products().filter((p) => {
      return f === 'todos' || nivelStock(p.stock) === f;
    });
  });

  // ---- Ajustes rapidos ----
  sumar(p: Product, cantidad: number): void {
    this.store.adjustStock(p.id, cantidad, `Ajuste rápido (${cantidad > 0 ? '+' : ''}${cantidad})`);
    this.avisar(`${cantidad > 0 ? '+' : ''}${cantidad} en "${p.nombre}".`);
  }

  // ---- Ajuste manual ----
  abrirAjuste(p: Product): void {
    this.ajustando.set(p);
    this.nuevoStock.set(p.stock);
    this.motivoAjuste.set('');
  }

  guardarAjuste(): void {
    const p = this.ajustando();
    if (!p) return;

    // Se aplica como diferencia sobre lo que se veia al abrir: si entretanto
    // hubo ventas, no se pisan (antes se fijaba el valor absoluto).
    const valor = Math.max(0, this.nuevoStock());
    const motivo = this.motivoAjuste().trim();
    if (valor !== p.stock && motivo.length < 3) {
      this.errorMotivo.set('Indica el motivo del ajuste (p. ej. «Conteo físico»).');
      return;
    }
    this.errorMotivo.set('');
    if (valor !== p.stock) this.store.adjustStock(p.id, valor - p.stock, motivo);
    this.avisar(`"${p.nombre}" queda en ${valor} unidades.`);
    this.ajustando.set(null);
  }

  nivel(stock: number): { clase: string; texto: string } {
    const n = nivelStock(stock);
    if (n === 'critico') return { clase: 'pildora_error', texto: 'Critico' };
    if (n === 'bajo') return { clase: 'pildora_aviso', texto: 'Bajo' };
    return { clase: 'pildora_exito', texto: 'Normal' };
  }

  /** Porcentaje visual de la barra, tomando 50 unidades como referencia. */
  porcentaje(stock: number): number {
    return Math.min(Math.round((stock / 50) * 100), 100);
  }

  private avisar(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => this.aviso.set(''), 2500);
  }
}
