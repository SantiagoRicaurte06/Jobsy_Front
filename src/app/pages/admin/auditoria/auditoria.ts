import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { EventoAuditoria, LegalService } from '../../../core/services';
import { IconComponent } from '../../../shared/components/icon/icon';
import { mensajeDe } from '../../../core/utils/errores';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

/** Las fechas del filtro son dias en hora de Colombia. */
const ZONA = '-05:00';

/**
 * Bitacora de auditoria: quien hizo que, cuando y desde donde (IP, navegador,
 * dispositivo), incluidas las aceptaciones de documentos legales. Es la
 * prueba ante un reclamo o una demanda; la tabla no se puede editar ni borrar.
 */
@Component({
  selector: 'jobsy-admin-audit',
  standalone: true,
  imports: [CampoFechaComponent, FormsModule, DatePipe, IconComponent],
  templateUrl: './auditoria.html',
  styleUrl: './auditoria.scss',
})
export class AdminAuditPage implements OnInit {
  private legal = inject(LegalService);

  readonly acciones = [
    { valor: '', texto: 'Todas' },
    { valor: 'aceptacion_legal', texto: 'Aceptaciones legales' },
    { valor: 'peticion', texto: 'Acciones / peticiones' },
  ];

  email = '';
  usuario = '';
  accion = '';
  ip = '';
  metodo = '';
  resultado = '';
  readonly metodos = ['GET', 'POST', 'PUT', 'DELETE'];
  readonly resultados = [
    { valor: '2xx', texto: 'Correctas (2xx)' },
    { valor: '4xx', texto: 'Rechazadas (4xx)' },
    { valor: '5xx', texto: 'Errores del servidor (5xx)' },
  ];
  readonly total = signal(0);
  desde = '';
  hasta = '';

  readonly eventos = signal<EventoAuditoria[]>([]);
  readonly pagina = signal(1);
  readonly hayMas = signal(false);
  readonly cargando = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    this.buscar();
  }

  buscar(pagina = 1): void {
    this.cargando.set(true);
    this.error.set('');
    this.legal.auditoria({
      email: this.email.trim(),
      usuario: this.usuario.trim(),
      accion: this.accion,
      ip: this.ip.trim(),
      metodo: this.metodo,
      resultado: this.resultado,
      desde: this.desde ? `${this.desde}T00:00:00${ZONA}` : '',
      hasta: this.hasta ? `${this.hasta}T23:59:59${ZONA}` : '',
      page: pagina,
      pageSize: 50,
    }).subscribe({
      next: (r) => {
        this.eventos.set(r.items);
        this.pagina.set(r.page);
        this.hayMas.set(!!r.hasMore);
        this.total.set(r.total);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDe(e, 'No se pudo cargar la bitácora.'));
      },
    });
  }

  limpiar(): void {
    this.email = this.usuario = this.accion = this.ip = this.metodo = this.resultado = this.desde = this.hasta = '';
    this.buscar();
  }

  /** Descarga lo que se ve en pantalla, con todos los campos, para adjuntarlo como prueba. */
  exportarCsv(): void {
    const columnas: (keyof EventoAuditoria)[] = [
      'id', 'fecha', 'usuarioId', 'usuarioNombre', 'usuarioCorreo', 'rol', 'accion', 'descripcion', 'metodo', 'ruta', 'estado', 'ip', 'dispositivo', 'agenteUsuario', 'peticionId', 'detalle',
    ];
    const celda = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const filas = this.eventos().map((e) => columnas.map((c) => celda(e[c])).join(','));
    const csv = [columnas.join(','), ...filas].join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria-jobsy-p${this.pagina()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
