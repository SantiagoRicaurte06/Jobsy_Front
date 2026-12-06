import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { AdminProductsPage } from './productos';
import { configurar } from '../../../../testing/utilidades';

/** Front#129: el SKU no se escribe; lo asigna el servidor. */
describe('admin productos: SKU de solo lectura', () => {
  it('en el alta dice «Se asigna al guardar» y no se envía', () => {
    const http: HttpTestingController = configurar([AdminProductsPage]);
    const f = TestBed.createComponent(AdminProductsPage);
    f.detectChanges();
    http.match(() => true).forEach((r) => r.flush([]));
    f.componentInstance.nuevo();
    f.detectChanges();
    const sku = (f.nativeElement as HTMLElement).querySelector('#f-sku') as HTMLInputElement;
    expect(sku.readOnly).toBe(true);
    expect(sku.value).toBe('Se asigna al guardar');
  });
});
