import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminStore } from '../../../core/services';
import { Category } from '../../../core/models';
import { ModalComponent } from '../../../shared/components/modal/modal';
import { IconComponent } from '../../../shared/components/icon/icon';

@Component({
  selector: 'jobsy-admin-categories',
  standalone: true,
  imports: [IconComponent, FormsModule, ModalComponent],
  templateUrl: './categorias.html',
  styleUrl: './categorias.scss',
})
export class AdminCategoriesPage {
  private store = inject(AdminStore);

  readonly categories = this.store.categories;

  readonly nueva = signal('');
  readonly error = signal('');
  readonly aviso = signal('');

  /** Id de la categoria que se esta renombrando en linea. */
  readonly editandoId = signal<string | null>(null);
  readonly nombreEditado = signal('');

  /** Categoria pendiente de confirmar borrado. */
  readonly porBorrar = signal<Category | null>(null);
  /** Categoría que recibe los productos de la que se borra. */
  readonly moverA = signal('');
  readonly otrasCategorias = computed(() => this.categories().filter((c) => c.id !== this.porBorrar()?.id));

  // ============ Alta ============
  agregar(): void {
    const nombre = this.nueva().trim();
    if (!nombre) return;

    if (this.existe(nombre)) {
      this.error.set('Ya existe una categoría con ese nombre.');
      return;
    }

    this.store.addCategory(nombre);
    this.nueva.set('');
    this.error.set('');
    this.avisar(`Categoría "${nombre}" creada.`);
  }

  // ============ Edicion en linea ============
  empezarEdicion(c: Category): void {
    this.editandoId.set(c.id);
    this.nombreEditado.set(c.nombre);
    this.error.set('');
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
  }

  confirmarEdicion(c: Category): void {
    const nombre = this.nombreEditado().trim();
    if (!nombre) return;

    if (nombre !== c.nombre && this.existe(nombre)) {
      this.error.set('Ya existe una categoría con ese nombre.');
      return;
    }

    this.store.renameCategory(c.id, nombre);
    this.editandoId.set(null);
    this.avisar(`Renombrada a "${nombre}". Los productos se actualizaron.`);
  }

  // ============ Borrado ============
  pedirBorrado(c: Category): void {
    this.moverA.set('');
    this.porBorrar.set(c);
  }

  confirmarBorrado(): void {
    const c = this.porBorrar();
    if (!c) return;
    const destino = this.otrasCategorias().find((o) => o.id === this.moverA());
    if (c.cantidadProductos > 0 && !destino) return;

    this.store.deleteCategory(c.id, destino?.id);
    this.avisar(destino
      ? `Categoría "${c.nombre}" eliminada. Sus productos pasaron a "${destino.nombre}".`
      : `Categoría "${c.nombre}" eliminada.`);
    this.porBorrar.set(null);
  }

  private existe(nombre: string): boolean {
    return this.categories().some((c) => c.nombre.trim().toLowerCase() === nombre.toLowerCase());
  }

  private avisar(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => this.aviso.set(''), 2800);
  }
}
