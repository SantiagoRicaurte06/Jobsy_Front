import { Subscription } from 'rxjs';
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

  /** Carrusel de la cabecera: todos los destacados con stock, sin importar la categoría (Front#120). */
  readonly destacados = signal<Product[]>([]);
  readonly indiceDestacado = signal(0);
  readonly destacado = computed(() => {
    const l = this.destacados();
    return l.length ? l[Math.min(this.indiceDestacado(), l.length - 1)] : null;
  });
  private inicioDeslizar: number | null = null;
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
    this.productService.destacados().subscribe({
      next: (res) => this.destacados.set(res.items.filter((p) => p.stock > 0)),
      error: () => this.destacados.set([]),
    });
    this.load();
  }

  irDestacado(i: number): void {
    const n = this.destacados().length;
    if (n) this.indiceDestacado.set((i + n) % n);
  }

  teclaDestacado(e: KeyboardEvent): void {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    this.irDestacado(this.indiceDestacado() + (e.key === 'ArrowRight' ? 1 : -1));
  }

  empezarDeslizar(e: PointerEvent): void { this.inicioDeslizar = e.clientX; }

  terminarDeslizar(e: PointerEvent): void {
    if (this.inicioDeslizar === null) return;
    const dx = e.clientX - this.inicioDeslizar;
    this.inicioDeslizar = null;
    if (Math.abs(dx) > 40) this.irDestacado(this.indiceDestacado() + (dx < 0 ? 1 : -1));
  }

  cambiarDestacado(delta: number): void {
    const d = this.destacado();
    if (d) this.cart.updateQuantity(d.id, this.cantidadDestacado() + delta);
  }

  /** La consulta en curso: una nueva la cancela (Front#119). */
  private peticion?: Subscription;

  load(): void {
    this.peticion?.unsubscribe();
    this.cargando.set(true);
    this.errorCarga.set('');
    this.peticion = this.productService.list(this.categoriaActiva() ?? undefined, this.page(), 9).subscribe({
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
