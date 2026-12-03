import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { AuthService, LegalService } from '../../../core/services';
import { HojaVidaAtsComponent } from '../../../shared/components/hoja-vida-ats/hoja-vida-ats';
import { seguirCambios } from '../../../core/utils/cambios';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ResumeService } from '../../../core/services';
import { Resume } from '../../../core/models';
import * as R from '../../../core/validation/reglas';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import { camposDe, enfocarPrimerError, mensajeDe } from '../../../core/utils/errores';
import { Observable, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { aceptaciones, VERSIONES } from '../../legal/textos';
import { CasillaLegalComponent } from '../../../shared/components/casilla-legal/casilla-legal';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

/** Los sub-objetos de Resume son anonimos, asi que los tipamos aqui. */
type Experiencia = Resume['experiencias'][number];
type Estudio = Resume['educacion'][number];

@Component({
  selector: 'jobsy-resume',
  standalone: true,
  imports: [CampoFechaComponent, CasillaLegalComponent, IconComponent, FormsModule, LoadingSpinnerComponent, HojaVidaAtsComponent],
  templateUrl: './hoja-vida.html',
  styleUrl: './hoja-vida.scss',
})
export class ResumePage implements OnInit {
  private resumeService = inject(ResumeService);
  private legal = inject(LegalService);
  /** Autorizacion de perfil (Front#79): se pide solo si no esta aceptada la version vigente. */
  readonly pideAutorizacion = signal(false);
  readonly autorizaPerfil = signal(false);

  readonly cargando = signal(true);
  readonly errorCarga = signal('');
  readonly guardando = signal(false);
  readonly guardado = signal(false);
  readonly error = signal('');
  readonly mesMax = R.mesActual();
  readonly anioMax = Number(R.hoyISO().slice(0, 4));

  readonly resumenProfesional = signal('');
  readonly experiencias = signal<Experiencia[]>([]);
  readonly educacion = signal<Estudio[]>([]);
  readonly habilidades = signal<string[]>([]);
  /** Solo para el PDF: aqui no se editan (no se envian al guardar). */
  readonly certificaciones = signal<string[]>([]);

  private auth = inject(AuthService);
  /** Encabezado del PDF: nombre y contacto de la cuenta, sin el numero de documento. */
  readonly encabezado = computed(() => {
    const u = this.auth.user();
    return {
      nombre: [u?.nombre, u?.apellido].filter(Boolean).join(' '),
      contacto: [u?.email, u?.telefono, u?.ciudad].filter(Boolean).join(' · '),
    };
  });
  /** Hay algo que descargar (hoja vacia: el boton se desactiva y se explica). */
  readonly hayContenido = computed(() => !!(this.resumenProfesional().trim() || this.experiencias().length || this.educacion().length || this.habilidades().length));

  /** Descarga como PDF con el dialogo de impresion del navegador («Guardar como PDF»). */
  descargarPdf(): void {
    document.body.classList.add('imprimiendo_hv');
    const quitar = () => document.body.classList.remove('imprimiendo_hv');
    window.addEventListener('afterprint', quitar, { once: true });
    window.print();
  }
  /** Mismo tope que el servidor (MID validarHojaVida). */
  readonly maxExperiencias = 20;
  readonly nuevaHabilidad = signal('');

  /** Cambios sin guardar (Jobsy_Front#97). */
  private readonly cambios = seguirCambios(() => [this.resumenProfesional(), this.experiencias(), this.educacion(), this.habilidades()]);
  readonly hayCambios = this.cambios.hayCambios;

  ngOnInit(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.legal.misAceptaciones().subscribe({
      next: (v) => this.pideAutorizacion.set(v['autorizacion_perfil'] !== VERSIONES.autorizacion_perfil),
      error: () => this.pideAutorizacion.set(true),
    });
    this.resumeService.get().subscribe({
      next: (r) => {
        this.resumenProfesional.set(r.resumenProfesional);
        this.experiencias.set(r.experiencias);
        this.educacion.set(r.educacion);
        this.habilidades.set(r.habilidades);
        this.certificaciones.set(r.certificaciones ?? []);
        this.cambios.marcar();
        this.cargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeDe(e, 'No pudimos cargar tu hoja de vida.'));
        this.cargando.set(false);
      },
    });
  }

  // ---- Experiencia ----
  agregarExperiencia(): void {
    this.experiencias.update((list) => [
      ...list,
      { cargo: '', empresa: '', desde: '', hasta: '', descripcion: '' },
    ]);
  }

  quitarExperiencia(i: number): void {
    this.experiencias.update((list) => list.filter((_, idx) => idx !== i));
  }

  // ---- Educacion ----
  agregarEstudio(): void {
    this.educacion.update((list) => [...list, { titulo: '', institucion: '', ano: '' }]);
  }

  quitarEstudio(i: number): void {
    this.educacion.update((list) => list.filter((_, idx) => idx !== i));
  }

  // ---- Habilidades ----
  agregarHabilidad(): void {
    const h = this.nuevaHabilidad().trim();
    if (!h || this.habilidades().includes(h)) return;
    const invalido = R.texto('Cada habilidad', h, 2, 50);
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    this.error.set('');

    this.habilidades.update((list) => [...list, h]);
    this.nuevaHabilidad.set('');
  }

  quitarHabilidad(h: string): void {
    this.habilidades.update((list) => list.filter((x) => x !== h));
  }

  /**
   * Las experiencias y los estudios se editan con [(ngModel)] sobre los
   * objetos de la lista, asi que se validan al guardar y no con computed().
   */
  /** Errores por campo con la ruta del MID: experiencias[0].desde (Jobsy_Front#88). */
  readonly campos = signal<Record<string, string>>({});

  /**
   * Las experiencias y los estudios se editan con [(ngModel)] sobre los
   * objetos de la lista, asi que se validan al guardar y no con computed().
   */
  private validar(): Record<string, string> {
    const c: Record<string, string | null> = {
      resumenProfesional: R.texto('El resumen', this.resumenProfesional(), 0, 2000),
    };
    for (const [i, e] of this.experiencias().entries()) {
      const k = `experiencias[${i}].`;
      c[k + 'cargo'] = R.texto('El cargo', e.cargo, 2, 100);
      c[k + 'empresa'] = R.texto('La empresa o familia', e.empresa, 2, 150);
      c[k + 'desde'] = R.mesPasado('La fecha de inicio', e.desde);
      c[k + 'hasta'] = (e.hasta ? R.mesPasado('La fecha de fin', e.hasta) : null)
        ?? (e.hasta && e.hasta < e.desde ? 'La fecha de fin no puede ser anterior a la de inicio.' : null);
      c[k + 'descripcion'] = R.texto('La descripción', e.descripcion, 0, 500);
    }
    for (const [i, e] of this.educacion().entries()) {
      const k = `educacion[${i}].`;
      c[k + 'titulo'] = R.texto('El título', e.titulo, 2, 150);
      c[k + 'institucion'] = R.texto('La institución', e.institucion, 2, 150);
      c[k + 'ano'] = R.anio(e.ano);
    }
    return Object.fromEntries(Object.entries(c).filter(([, v]) => !!v)) as Record<string, string>;
  }

  /** Id del input de una ruta del MID, para llevar el foco al primer error. */
  private idDe(ruta: string): string {
    const m = /^(\w+)\[(\d+)\]\.(\w+)$/.exec(ruta);
    if (!m) return 'resumen';
    const ids: Record<string, string> = { cargo: 'cargo', empresa: 'empresa', desde: 'desde', hasta: 'hasta', descripcion: 'desc', titulo: 'titulo', institucion: 'inst', ano: 'ano' };
    return `hoja-vida-${ids[m[3]] ?? m[3]}-${m[2]}`;
  }

  private marcar(campos: Record<string, string>): void {
    this.campos.set(campos);
    const primero = Object.keys(campos)[0];
    if (primero) enfocarPrimerError({ [primero]: campos[primero] }, { [primero]: this.idDe(primero) });
  }

  guardar(): void {
    const campos = this.validar();
    this.marcar(campos);
    const n = Object.keys(campos).length;
    if (n) {
      this.error.set(n === 1 ? 'Revisa el campo marcado.' : `Revisa los ${n} campos marcados.`);
      return;
    }
    if (this.pideAutorizacion() && !this.autorizaPerfil()) {
      this.error.set('Marca la autorización para publicar tu hoja de vida.');
      return;
    }
    this.error.set('');
    this.guardando.set(true);

    const autorizar: Observable<unknown> = this.pideAutorizacion() ? this.legal.aceptar(aceptaciones('autorizacion_perfil')) : of(null);
    autorizar.pipe(switchMap(() => this.resumeService
      .update({
        resumenProfesional: this.resumenProfesional(),
        experiencias: this.experiencias(),
        educacion: this.educacion(),
        habilidades: this.habilidades(),
        // Las certificaciones no se editan aqui: no se envian para no tocarlas.
      })))
      .subscribe({
        next: (r) => {
          this.pideAutorizacion.set(false);
          this.resumenProfesional.set(r.resumenProfesional);
          this.experiencias.set(r.experiencias);
          this.educacion.set(r.educacion);
          this.habilidades.set(r.habilidades);
          this.cambios.marcar();
          this.guardando.set(false);
          this.guardado.set(true);
          setTimeout(() => this.guardado.set(false), 2500);
        },
        error: (err: HttpErrorResponse) => {
          this.marcar(camposDe(err));
          this.error.set(mensajeDe(err, 'No pudimos guardar la hoja de vida.'));
          this.guardando.set(false);
        },
      });
  }
}
