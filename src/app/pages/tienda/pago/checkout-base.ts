import { inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { switchMap } from 'rxjs';
import { OrderService, CartService, DeliveryService, LegalService, PaymentDetails } from '../../../core/services';
import { aceptaciones } from '../../legal/textos';
import { PaymentMethod } from '../../../core/models';
import { mensajeDe } from '../../../core/utils/errores';

/**
 * Parte comun de las cuatro pantallas de pago.
 *
 * Antes cada una llamaba a checkout() y navegaba en el `next` sin mirar el
 * error ni la respuesta: un pago rechazado por la pasarela, o un producto sin
 * stock, dejaba al usuario en "Mi cuenta" creyendo que habia comprado, y con
 * el carrito ya vaciado. PSE ademas devuelve una URL a la que hay que ir, y
 * se ignoraba.
 */
export abstract class CheckoutBase {
  protected orderService = inject(OrderService);
  protected cart = inject(CartService);
  protected router = inject(Router);
  protected entrega = inject(DeliveryService);
  private legal = inject(LegalService);

  readonly procesando = signal(false);
  readonly error = signal('');

  /**
   * Clave del intento de pago. Se reutiliza si la peticion falla (reintento,
   * red lenta) para que el servidor no cobre dos veces, y se renueva en cuanto
   * el servidor responde.
   */
  private clave = crypto.randomUUID();

  /**
   * Cobra y decide a donde ir.
   *
   * - aprobado  -> a Mis pedidos, con el carrito vacio
   * - pendiente -> al portal del banco si lo hay; si no, a los pedidos
   * - rechazado -> se queda aqui y lo dice
   */
  protected pagarCon(metodo: PaymentMethod, datos: PaymentDetails = {}): void {
    if (this.cart.isEmpty()) {
      this.error.set('Tu carrito está vacío.');
      return;
    }
    const entrega = this.entrega.datos();
    if (!this.entrega.confirmados() || !entrega) {
      this.error.set('Primero confirma los datos de entrega.');
      return;
    }
    if (!this.entrega.aceptaCondiciones()) {
      this.error.set('Debes aceptar las condiciones de compra.');
      return;
    }
    this.procesando.set(true);
    this.error.set('');

    // Primero queda la constancia de la aceptacion; sin ella no se cobra.
    this.legal.aceptar(aceptaciones('condiciones_compra')).pipe(
      switchMap(() => this.orderService.checkout(this.cart.items(), metodo, { ...datos, entrega }, this.clave)),
    ).subscribe({
      next: (pedido) => {
        this.procesando.set(false);
        this.clave = crypto.randomUUID();

        if (pedido.estadoPago === 'rechazado') {
          this.error.set('La entidad rechazó el pago. Prueba con otro método.');
          return;
        }

        // El pedido ya existe: lo comprado no debe seguir en el carrito, y la
        // proxima compra vuelve a pedir confirmar la entrega.
        this.cart.clear();
        this.entrega.editar();

        if (pedido.urlRedireccion) {
          window.location.href = pedido.urlRedireccion;
          return;
        }
        this.router.navigate(['/app/pedidos'], {
          queryParams: { pedido: pedido.numero },
        });
      },
      error: (e: HttpErrorResponse) => {
        this.procesando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos procesar el pago.'));
      },
    });
  }
}
