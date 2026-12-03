import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { from, of } from 'rxjs';
import { catchError, concatMap, toArray } from 'rxjs/operators';
import { JobService } from '../../../core/services';
import {
  JobSize, MODALIDADES, esMensual, MODALIDAD_TEXTO, TAMANOS, TAMANO_TEXTO, WorkModality,
} from '../../../core/models';
import * as R from '../../../core/validation/reglas';
import { camposDe, enfocarPrimerError, mensajeDe } from '../../../core/utils/errores';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

@Component({
  selector: 'jobsy-publish-offer',
  standalone: true,
  imports: [CampoFechaComponent, FormsModule],
  templateUrl: './publicar-oferta.html',
  styleUrl: './publicar-oferta.scss',
})
export class PublishOfferPage {
  private jobService = inject(JobService);
  private router = inject(Router);

  readonly titulo = signal('');
  readonly tamano = signal<JobSize>('mediano');
  readonly modalidad = signal<WorkModality>('por_horas');
  readonly precioHora = signal<number | null>(null);
  readonly dias = signal<string[]>([]);
  readonly horaInicio = signal('08:00');
  readonly horaFin = signal('12:00');
  readonly direccion = signal('');
  readonly ciudad = signal('Yopal');
  readonly etiquetas = signal<string[]>([]);
  readonly descripcion = signal('');
  readonly guardando = signal(false);
  readonly error = signal('');
  /** Los errores por campo se muestran tras el primer intento de publicar. */
  readonly intentado = signal(false);

  readonly diasSemana = R.DIAS_SEMANA;
  readonly limites = R.LIMITES;
  readonly mensual = computed(() => esMensual(this.modalidad()));
  readonly ejemploDireccion = R.EJEMPLO_DIRECCION;

  /** Errores por campo que devolvio el MID al guardar; se limpian al reintentar. */
  readonly servidor = signal<Record<string, string>>({});
  readonly errores = computed(() => {
    const s = this.servidor();
    return {
      titulo: R.texto('El título', this.titulo(), 5, 100) ?? s['titulo'] ?? null,
      precioHora: R.pago(this.precioHora(), this.modalidad()) ?? s['precioHora'] ?? s['periodoPago'] ?? null,
      horario: R.horario(this.dias(), this.horaInicio(), this.horaFin()) ?? s['horario'] ?? null,
      direccion: R.direccion(this.direccion()) ?? s['direccion'] ?? null,
      descripcion: R.texto('La descripción', this.descripcion(), 0, 1000) ?? s['descripcion'] ?? null,
    };
  });
  readonly valido = computed(() => Object.values(this.errores()).every((e) => !e));

  /** Lo que se publicara como horario, p. ej. "Lun, Mie · 08:00 a 12:00". */
  readonly horarioTexto = computed(() =>
    this.dias().length ? R.componerHorario(this.dias(), this.horaInicio(), this.horaFin()) : '',
  );

  readonly tamanos = TAMANOS.map((value) => ({ value, label: TAMANO_TEXTO[value] }));

  readonly modalidades = MODALIDADES.map((value) => ({ value, label: MODALIDAD_TEXTO[value] }));

  readonly tareas = ['Limpieza', 'Cocina', 'Planchado', 'Zonas verdes', 'Mascotas', 'Cuidado de niños'];
  readonly ciudades = R.CIUDADES;

  /** Fotos elegidas; se suben al crear la oferta, la primera como principal. */
  readonly fotos = signal<File[]>([]);

  toggleDia(d: string): void {
    this.dias.update((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]));
  }

  toggleTarea(t: string): void {
    this.etiquetas.update((list) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]));
  }

  elegirFotos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const elegidas = Array.from(input.files ?? []);
    const invalido = R.primero(...elegidas.map((f) => R.archivo(f, R.TIPOS_IMAGEN, 5)));
    this.error.set(invalido ?? '');
    if (invalido) input.value = '';
    this.fotos.set(invalido ? [] : elegidas);
  }

  submit(): void {
    this.intentado.set(true);
    this.servidor.set({});
    if (!this.valido()) {
      const n = Object.values(this.errores()).filter(Boolean).length;
      this.error.set(n === 1 ? 'Revisa el campo marcado.' : `Revisa los ${n} campos marcados.`);
      enfocarPrimerError(this.errores(), { precioHora: 'precio' });
      return;
    }
    this.error.set('');

    this.guardando.set(true);
    this.jobService
      .create({
        titulo: this.titulo().trim(),
        // Se capturaba y no se enviaba: la oferta se publicaba sin descripcion.
        descripcion: this.descripcion(),
        tamano: this.tamano(),
        modalidad: this.modalidad(),
        precioHora: this.precioHora()!,
        // Sin esto el MID valida el salario mensual como tarifa por hora y lo rechaza.
        periodoPago: this.mensual() ? 'mes' : 'hora',
        moneda: 'COP',
        horario: this.horarioTexto(),
        direccion: this.direccion().trim(),
        ciudad: this.ciudad(),
        etiquetas: this.etiquetas(),
      })
      .pipe(
        // Las fotos van despues, una a una y en orden. Si alguna falla la
        // oferta ya esta publicada: se completa desde "Mis ofertas".
        concatMap((oferta) =>
          this.fotos().length
            ? from(this.fotos()).pipe(
                concatMap((f) => this.jobService.uploadPhoto(oferta.id, f)),
                toArray(),
                catchError(() => of([])),
              )
            : of([]),
        ),
      )
      .subscribe({
        next: () => this.router.navigate(['/app/mis-ofertas']),
        error: (err: HttpErrorResponse) => {
          this.servidor.set(camposDe(err));
          this.intentado.set(true);
          enfocarPrimerError(this.servidor(), { precioHora: 'precio' });
          this.error.set(mensajeDe(err, 'No pudimos publicar la oferta. Intenta de nuevo.'));
          this.guardando.set(false);
        },
      });
  }
}
