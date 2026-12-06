import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { AdminAuditPage } from './auditoria';
import { configurar } from '../../../../testing/utilidades';

/** MID#90: quién (nombre, correo, rol), qué (acción legible) y filtros por método y resultado. */
describe('auditoría: presentación y filtros', () => {
  it('muestra al usuario y la acción legibles y filtra por método', () => {
    const http: HttpTestingController = configurar([AdminAuditPage]);
    const f = TestBed.createComponent(AdminAuditPage);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/admin/auditoria')).flush({ items: [], page: 1, pageSize: 50, total: 0, totalPages: 0, hasMore: false });

    f.componentInstance.metodo = 'DELETE';
    f.componentInstance.resultado = '2xx';
    f.componentInstance.buscar();
    const req = http.expectOne((r) => r.url.endsWith('/admin/auditoria'));
    expect(req.request.params.get('metodo')).toBe('DELETE');
    expect(req.request.params.get('resultado')).toBe('2xx');
    req.flush({ items: [{ id: '1', fecha: '2026-12-04T15:00:00Z', usuarioId: '4', usuarioNombre: 'Admin Jobsy', usuarioCorreo: 'admin@jobsy.co', rol: 'admin',
      accion: 'peticion', descripcion: 'Eliminar producto #4', metodo: 'DELETE', ruta: '/api/tienda/admin/productos/4', estado: 204,
      ip: '1.2.3.4', agenteUsuario: '', dispositivo: '', peticionId: '', detalle: '' }], page: 1, pageSize: 50, total: 37, totalPages: 1, hasMore: false });
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Admin Jobsy (admin@jobsy.co) · admin');
    expect(el.textContent).toContain('Eliminar producto #4');
    expect(el.textContent).toContain('37 registros');
  });
});
