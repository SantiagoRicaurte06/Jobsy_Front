import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductService, CartService } from '../../../core/services';
import { Product, Category } from '../../../core/models';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { IconComponent } from '../../../shared/components/icon/icon';
import { paginasDisponibles } from '../../../core/utils/paginacion';
import { CopPipe } from '../../../shared/pipes';
import { mensajeDe } from '../../../core/utils/errores';

@Component({
  selector: 'jobsy-store',
  standalone: true,
  imports: [IconComponent, CopPipe, 
    RouterLink,
    ProductCardComponent,
    PaginationComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  templateUrl: './tienda.html',
  styleUrl: './tienda.scss',
})
export class StorePage implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  readonly cart = inject(CartService);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly cargando = signal(true);
  /** Sin esto, un fallo del servidor dejaba el spinner para siempre (Front#88). */
  readonly errorCarga = signal('');
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  /** Envío fijo por pedido; el mismo valor que aplica el middleware. */
  readonly envio = 8000;
  readonly categoriaActiva = signal<string | null>(null);
  /**
   * "Todas" suma los conteos del catalogo. El total del listado es solo una
   * cota de la pagina actual y no cuadraba con la suma de las categorias.
   */
  readonly totalCatalogo = computed(() =>
    this.categories().reduce((n, c) => n + (c.cantidadProductos ?? 0), 0) || this.total(),
  );
  readonly added = signal<string | null>(null);

  /** La cuadrícula sin el producto que ya está en la cabecera. */
  readonly productosRejilla = computed(() => {
    const d = this.destacado();
    return d ? this.products().filter((p) => p.id !== d.id) : this.products();
  });

  /** Producto de la cabecera: el destacado, si no el mejor calificado con existencias. */
  readonly destacado = signal<Product | null>(null);
  readonly cantidadDestacado = computed(() => {
    const d = this.destacado();
    return d ? (this.cart.items().find((i) => i.product.id === d.id)?.cantidad ?? 0) : 0;
  });

  ngOnInit(): void {
    // Categoría y página viven en la URL para que «volver» desde un producto las conserve.
    const q = this.route.snapshot.queryParamMap;
    this.categoriaActiva.set(q.get('categoria'));
    this.page.set(Math.max(1, Number(q.get('pagina')) || 1));
    this.productService.categories().subscribe({ next: (c) => this.categories.set(c), error: () => {} });
    this.productService.list(undefined, 1, 50).subscribe((res) => {
      const conStock = res.items.filter((p) => p.stock > 0);
      const d =
        conStock.find((p) => p.estado === 'destacado') ??
        [...conStock].sort((a, b) => b.calificacion - a.calificacion)[0];
      this.destacado.set(d ?? null);
    }, () => this.destacado.set(null));
    this.load();
  }

  cambiarDestacado(delta: number): void {
    const d = this.destacado();
    if (d) this.cart.updateQuantity(d.id, this.cantidadDestacado() + delta);
  }

  load(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.productService.list(this.categoriaActiva() ?? undefined, this.page(), 9).subscribe({
      next: (res) => {
        this.products.set(res.items);
        this.totalPages.set(paginasDisponibles(res));
        this.total.set(res.total);
        this.cargando.set(false);
      },
      error: (e) => {
        this.products.set([]);
        this.errorCarga.set(mensajeDe(e, 'No pudimos cargar los productos.'));
        this.cargando.set(false);
      },
    });
  }

  filtrarCategoria(nombre: string | null): void {
    this.categoriaActiva.set(nombre);
    this.page.set(1);
    this.recordarEnUrl();
    this.load();
  }

  changePage(p: number): void {
    this.page.set(p);
    this.recordarEnUrl();
    this.load();
  }

  private recordarEnUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { categoria: this.categoriaActiva(), pagina: this.page() > 1 ? this.page() : null },
      replaceUrl: true,
    });
  }

  agregar(product: Product): void {
    this.cart.add(product);

    // Confirmacion breve junto al producto.
    this.added.set(product.id);
    setTimeout(() => this.added.set(null), 1500);
  }
}
