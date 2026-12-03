import { Component, inject, signal, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { DocumentosService, EmployeeService, ProfileService } from '../../../core/services';
import { Employee, User, UserDocument, UserDocumentType } from '../../../core/models';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import * as R from '../../../core/validation/reglas';
import { mensajeDe } from '../../../core/utils/errores';

@Component({
  selector: 'jobsy-profile',
  standalone: true,
  imports: [IconComponent, RouterLink, RatingStarsComponent, LoadingSpinnerComponent, DatePipe, FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class ProfilePage implements OnInit {
  private profileService = inject(ProfileService);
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
    { value: 'hoja_vida', label: 'Hoja de vida (PDF)' },
  ];
  readonly tipoElegido = signal<UserDocumentType>('antecedentes');
  readonly subiendo = signal(false);
  readonly errorDocumento = signal('');
  private archivo: File | null = null;

  ngOnInit(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.profileService.me().subscribe({
      next: (u) => {
        this.user.set(u);
        this.cargando.set(false);
        if (u.rol === 'empleado') {
          this.employeeService.getById(u.id).subscribe({ next: (e) => this.empleado.set(e), error: () => {} });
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
    if (invalido) input.value = '';
  }

  subirDocumento(): void {
    if (!this.archivo) {
      this.errorDocumento.set('Elige un archivo.');
      return;
    }
    this.subiendo.set(true);
    this.profileService.uploadDocument(this.archivo, this.tipoElegido()).subscribe({
      next: (d) => {
        // Una segunda carga del mismo tipo retira la pendiente o rechazada
        // anterior (MID#37): se recarga la lista en lugar de sumar.
        void d;
        this.cargarDocumentos();
        this.archivo = null;
        this.subiendo.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.errorDocumento.set(mensajeDe(err, 'No pudimos subir el documento.'));
        this.subiendo.set(false);
      },
    });
  }
}
