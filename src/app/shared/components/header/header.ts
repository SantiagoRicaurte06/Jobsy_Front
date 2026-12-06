import { Component, ElementRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService, CartService, Notification, NotificationService } from '../../../core/services';
import { LogoComponent } from '../logo/logo';
import { IconComponent } from '../icon/icon';
import { comoRefresco } from '../../../core/utils/refresco';

/** Cabecera del sitio publico. Cambia segun haya sesion iniciada o no. */
import { FechaHoraPipe } from '../../pipes/hora.pipe';

import { EventosService } from '../../../core/services/eventos.service';

@Component({
  selector: 'jobsy-header',
  standalone: true,
  imports: [FechaHoraPipe, RouterLink, RouterLinkActive, LogoComponent, IconComponent],
  templateUrl: './header.html',
  host: {
    '(document:keydown.escape)': 'closeMenus()',
    '(document:click)': 'cerrarSiAfuera($event)',
  },
  styleUrl: './header.scss',
})
export class HeaderComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly cart = inject(CartService);

  readonly isLoggedIn = this.auth.isLoggedIn;
  readonly user = this.auth.user;
  readonly role = this.auth.role;

  readonly avisos = inject(NotificationService);
  private host = inject(ElementRef<HTMLElement>);

  readonly textoRol = computed(() => {
    const r = this.role();
    return r === 'empleador' ? 'Cuenta de hogar' : r === 'empleado' ? 'Cuenta de trabajo' : 'Administración';
  });

  /** Menu movil, menu de usuario y bandeja de avisos. */
  readonly menuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly avisosOpen = signal(false);
  private eventos = inject(EventosService);

  constructor() {
    // Con sesion se carga la bandeja y se refresca cada minuto: asi al
    // empleador le aparecen las postulaciones nuevas sin recargar la pagina.
    effect((onCleanup) => {
      if (!this.isLoggedIn()) {
        this.avisos.clear();
        return;
      }
      this.avisos.refresh();
      // En vivo por SSE (MID#85); el sondeo queda solo para cuando no hay conexión.
      const vivo = this.eventos.de('notificaciones').subscribe(() => comoRefresco(() => this.avisos.refresh()));
      const intervalo = setInterval(() => {
        if (!this.eventos.conectado()) comoRefresco(() => this.avisos.refresh());
      }, 60_000);
      onCleanup(() => {
        clearInterval(intervalo);
        vivo.unsubscribe();
      });
    });
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((v) => !v);
    this.avisosOpen.set(false);
  }

  toggleAvisos(): void {
    this.avisosOpen.update((v) => !v);
    this.userMenuOpen.set(false);
    if (this.avisosOpen()) this.avisos.refresh();
  }

  /** Marca el aviso como leido y lleva a donde apunta. */
  abrirAviso(n: Notification): void {
    if (!n.leida) this.avisos.markRead(n.id);
    this.closeMenus();
    if (n.destino) this.router.navigateByUrl(n.destino);
  }

  /** Un clic fuera de la cabecera cierra cualquier menú abierto. */
  cerrarSiAfuera(ev: Event): void {
    if (!this.host.nativeElement.contains(ev.target as Node)) this.closeMenus();
  }

  closeMenus(): void {
    this.menuOpen.set(false);
    this.userMenuOpen.set(false);
    this.avisosOpen.set(false);
  }

  logout(): void {
    this.auth.logout();
    this.closeMenus();
    this.router.navigate(['/']);
  }
}
