import { Component, inject, signal, OnInit, computed, viewChild, ElementRef, DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { DocumentosService, EmployeeService, LegalService, ProfileService, RequisitosVerificacion } from '../../../core/services';
import { Employee, User, UserDocument, UserDocumentType } from '../../../core/models';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import * as R from '../../../core/validation/reglas';
import { mensajeDe } from '../../../core/utils/errores';
import { switchMap } from 'rxjs/operators';
import { aceptaciones } from '../../legal/textos';
import { CasillaLegalComponent } from '../../../shared/components/casilla-legal/casilla-legal';

import { EventosService } from '../../../core/services/eventos.service';
import { refrescarMientrasVisible } from '../../../core/utils/refresco';
@Component({
  selector: 'jobsy-profile',
  standalone: true,
  imports: [CasillaLegalComponent, IconComponent, RouterLink, RatingStarsComponent, LoadingSpinnerComponent, DatePipe, FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class ProfilePage implements OnInit {
  private profileService = inject(ProfileService);
  private eventos = inject(EventosService);
  private destroyRef = inject(DestroyRef);
  private legal = inject(LegalService);
  /** Autorizacion para revisar el documento y publicar el perfil (Front#79). */
  readonly autorizaPerfil = signal(false);
  private documentosService = inject(DocumentosService);
  private employeeService = inject(EmployeeService);

  readonly user = signal<User | undefined>(undefined);
  /** Ficha publica del empleado (especialidades, calificacion, servicios). */
  readonly empleado = signal<Employee | undefined>(undefined);
  readonly cargando = signal(true);
  readonly errorCarga = signal('');
  readonly errorDocumentos = signal('');

  readonly documentos = signal<UserDocument[]>([]);
  readonly tiposDocumento: { value: UserDocumentType; label: string }[] = [
    { value: 'antecedentes', label: 'Certificado de antecedentes' },
    { value: 'foto', label: 'Foto del documento de identidad' },
  ];
  readonly tipoElegido = signal<UserDocumentType>('antecedentes');
  readonly subiendo = signal(false);
  readonly errorDocumento = signal('');
  private archivo: File | null = null;
  /** Porcentaje enviado mientras sube; null si no hay subida (Front#123). */
  readonly progreso = signal<number | null>(null);
  readonly exitoDocumento = signal('');
  readonly hayArchivo = signal(false);
  private campoArchivo = viewChild<ElementRef<HTMLInputElement>>('campoArchivo');
  /** Ya hay uno aprobado del tipo elegido: se avisa antes de subir otro. */
  readonly reemplazaAprobado = computed(() =>
    this.documentos().some((d) => d.tipo === this.tipoElegido() && d.estado === 'verificado'));
  /** Lo que falta para subir documentos; null mientras carga (MID#80). */
  readonly requisitos = signal<RequisitosVerificacion | null>(null);

  ngOnInit(): void {
    // Al revisar soporte un documento, la verificación cambia sin recargar (MID#87).
    refrescarMientrasVisible(this.destroyRef, () => {
      this.cargarDocumentos();
      const u = this.user();
      if (u?.rol === 'empleado') this.employeeService.getById(u.id).subscribe({ next: (e) => this.empleado.set(e), error: () => {} });
    }, 60_000, this.eventos.vivo('documentos'));
    this.cargando.set(true);
    this.errorCarga.set('');
    this.profileService.me().subscribe({
      next: (u) => {
        this.user.set(u);
        this.cargando.set(false);
        if (u.rol === 'empleado') {
          this.employeeService.getById(u.id).subscribe({ next: (e) => this.empleado.set(e), error: () => {} });
          this.profileService.requisitosVerificacion().subscribe({ next: (r) => this.requisitos.set(r), error: () => {} });
        }
      },
      // Antes sin manejador: el spinner quedaba girando para siempre.
      error: (e) => {
        this.errorCarga.set(mensajeDe(e, 'No pudimos cargar tu perfil.'));
        this.cargando.set(false);
      },
    });
    this.cargarDocumentos();
  }

  cargarDocumentos(): void {
    this.profileService.documents().subscribe({
      next: (d) => this.documentos.set(d),
      error: (e) => this.errorDocumentos.set(mensajeDe(e, 'No pudimos cargar tus documentos.')),
    });
  }

  /** Los documentos solo se sirven con sesion (MID#36): se abren como blob. */
  verDocumento(d: UserDocument): void {
    this.documentosService.abrir(d.archivoUrl);
  }

  estadoDocumento(e: UserDocument['estado']): string {
    return e === 'verificado' ? 'Aprobado' : e === 'rechazado' ? 'Rechazado' : 'En revisión';
  }

  nombreTipo(tipo: UserDocumentType): string {
    return this.tiposDocumento.find((t) => t.value === tipo)?.label ?? tipo;
  }

  elegirArchivo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    const invalido = f && R.archivo(f, R.TIPOS_DOCUMENTO, 10);
    this.errorDocumento.set(invalido ?? '');
    this.archivo = invalido ? null : f;
    this.hayArchivo.set(!!this.archivo);
    this.exitoDocumento.set('');
    if (invalido) input.value = '';
  }

  subirDocumento(): void {
    if (!this.archivo) {
      this.errorDocumento.set('Elige un archivo.');
      return;
    }
    if (!this.autorizaPerfil()) {
      this.errorDocumento.set('Marca la autorización para que revisemos el documento.');
      return;
    }
    const archivo = this.archivo;
    const tipo = this.tipoElegido();
    const reemplaza = this.documentos().some((d) => d.tipo === tipo);
    this.subiendo.set(true);
    this.progreso.set(0);
    this.errorDocumento.set('');
    this.exitoDocumento.set('');
    this.legal.aceptar(aceptaciones('autorizacion_perfil')).pipe(
      switchMap(() => this.profileService.uploadDocument(archivo, tipo, (pct) => this.progreso.set(pct))),
    ).subscribe({
      next: () => {
        // Una segunda carga del mismo tipo retira la pendiente o rechazada
        // anterior (MID#37): se recarga la lista en lugar de sumar.
        this.cargarDocumentos();
        this.archivo = null;
        this.hayArchivo.set(false);
        const campo = this.campoArchivo()?.nativeElement;
        if (campo) campo.value = '';
        this.subiendo.set(false);
        this.progreso.set(null);
        this.exitoDocumento.set(reemplaza
          ? 'Documento actualizado. Reemplaza al anterior y queda pendiente de revisión.'
          : 'Documento subido. Lo revisaremos pronto.');
      },
      error: (err: HttpErrorResponse) => {
        this.progreso.set(null);
        this.errorDocumento.set(mensajeDe(err, 'No pudimos subir el documento.'));
        // El servidor revisa el perfil mínimo: se relee la lista por si cambió.
        this.profileService.requisitosVerificacion().subscribe({ next: (r) => this.requisitos.set(r), error: () => {} });
        this.subiendo.set(false);
      },
    });
  }
}
