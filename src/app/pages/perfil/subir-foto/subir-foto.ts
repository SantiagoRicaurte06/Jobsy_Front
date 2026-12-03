import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LegalService, ProfileService } from '../../../core/services';
import { HttpErrorResponse } from '@angular/common/http';
import { IconComponent } from '../../../shared/components/icon/icon';
import * as R from '../../../core/validation/reglas';
import { mensajeDe } from '../../../core/utils/errores';
import { switchMap } from 'rxjs/operators';
import { aceptaciones } from '../../legal/textos';
import { CasillaLegalComponent } from '../../../shared/components/casilla-legal/casilla-legal';

@Component({
  selector: 'jobsy-upload-photo',
  standalone: true,
  imports: [IconComponent, RouterLink, CasillaLegalComponent],
  templateUrl: './subir-foto.html',
  styleUrl: './subir-foto.scss',
})
export class UploadPhotoPage {
  private profileService = inject(ProfileService);
  private legal = inject(LegalService);
  /** Autorizacion de uso de imagen (Front#79). */
  readonly autorizaImagen = signal(false);
  private router = inject(Router);

  readonly preview = signal('');
  readonly archivo = signal<File | null>(null);
  readonly subiendo = signal(false);
  readonly error = signal('');

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const invalido = R.archivo(file, R.TIPOS_IMAGEN, 5);
    input.value = '';
    if (invalido) {
      this.error.set(invalido);
      return;
    }

    this.error.set('');
    this.archivo.set(file);
    this.preview.set(URL.createObjectURL(file));
  }

  quitar(): void {
    this.preview.set('');
    this.archivo.set(null);
  }

  subir(): void {
    const file = this.archivo();
    if (!file) return;
    if (!this.autorizaImagen()) {
      this.error.set('Marca la autorización de uso de imagen para guardar la foto.');
      return;
    }

    this.subiendo.set(true);
    // La aceptacion queda en la bitacora antes de subir; si falla, no se sube.
    this.legal.aceptar(aceptaciones('uso_imagen')).pipe(switchMap(() => this.profileService.uploadPhoto(file))).subscribe({
      next: () => this.router.navigate(['/app/perfil']),
      // Sin esto el boton se quedaba en "subiendo" si el servidor rechazaba la foto.
      error: (err: HttpErrorResponse) => {
        this.error.set(mensajeDe(err, 'No pudimos subir la foto.'));
        this.subiendo.set(false);
      },
    });
  }
}
