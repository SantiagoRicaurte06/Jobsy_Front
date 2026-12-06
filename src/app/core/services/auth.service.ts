import { Injectable, inject, signal, computed } from '@angular/core';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { ApiService } from './api.service';
import { StorageService, StorageKeys } from './storage.service';
import { environment } from '../../../environments/environment';
import { EstadoDobleFactor, User, LoginRequest, LoginResponse, RegisterRequest, RespuestaLogin, RespuestaLoginGoogle, UserRole } from '../models';
import { RegistrationDraft, UsuarioRegistrado } from './registration.service';
import { MOCK_USERS, mockResponse } from '../../mocks';
import { aceptaciones } from '../../pages/legal/textos';

/** "Base de datos" simulada de registros; persiste en localStorage como JSON. */
const USUARIOS_KEY = 'jobsy_usuarios';

/** Usuarios_Api — autenticacion y sesion. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private storage = inject(StorageService);

  private _user = signal<User | null>(this.restore());
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly role = computed<UserRole | null>(() => this._user()?.rol ?? null);
  readonly isAdmin = computed(() => this.role() === 'admin');

  /**
   * La cuenta se crea antes de los pasos del asistente; la ciudad es del
   * ultimo paso, asi que sin ciudad faltan datos por completar.
   */
  readonly perfilIncompleto = computed(() => {
    const u = this._user();
    return !!u && u.rol !== 'admin' && !u.ciudad;
  });

  /** Area a la que se dirige cada usuario tras iniciar sesion, segun su rol. */
  readonly homeUrl = computed(() => (this.isAdmin() ? '/admin/dashboard' : '/app/inicio'));

  /** Con la verificacion en dos pasos activa responde `desafio` y no abre sesion. */
  login(credentials: LoginRequest): Observable<RespuestaLogin> {
    if (environment.useMocks) {
      const user = MOCK_USERS.find((u) => u.email === credentials.usuario) ?? MOCK_USERS[1];
      const res: LoginResponse = { token: 'mock-token', user };
      return mockResponse<RespuestaLogin>(res).pipe(tap((r) => this.persistSiHay(r)));
    }
    return this.api
      .post<RespuestaLogin>(`${environment.endpoints.usuarios}/login`, credentials)
      .pipe(tap((r) => this.persistSiHay(r)));
  }

  /** Segunda fase: el codigo del correo o uno de recuperacion. */
  loginCodigo(desafio: string, codigo: string): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse>(`${environment.endpoints.usuarios}/login/codigo`, { desafio, codigo })
      .pipe(tap((r) => this.persist(r)));
  }

  // ---- Verificacion en dos pasos (Front#110) ----

  estadoDobleFactor(): Observable<EstadoDobleFactor> {
    return this.api.get<EstadoDobleFactor>(`${environment.endpoints.usuarios}/doble-factor`);
  }

  /** Envia el codigo de activacion al correo. */
  activarDobleFactor(): Observable<{ desafio: string }> {
    return this.api.post<{ desafio: string }>(`${environment.endpoints.usuarios}/doble-factor/activar`, {});
  }

  /** Activa con el codigo; el servidor revoca las demas sesiones y entrega una nueva. */
  confirmarDobleFactor(desafio: string, codigo: string): Observable<LoginResponse & { codigosRecuperacion: string[] }> {
    return this.api
      .post<LoginResponse & { codigosRecuperacion: string[] }>(`${environment.endpoints.usuarios}/doble-factor/confirmar`, { desafio, codigo })
      .pipe(tap((r) => this.persist(r)));
  }

  desactivarDobleFactor(password: string): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse>(`${environment.endpoints.usuarios}/doble-factor/desactivar`, { password })
      .pipe(tap((r) => this.persist(r)));
  }

  /** Client ID de Google que tiene configurado el servidor; vacio si no hay login con Google. */
  googleClientId(): Observable<{ clientId: string }> {
    if (environment.useMocks) return mockResponse({ clientId: '' });
    return this.api.get<{ clientId: string }>(`${environment.endpoints.usuarios}/login/google`);
  }

  /**
   * Entra con el ID token que entrega Google Identity Services; el servidor lo
   * valida con Google. Si el correo no tiene cuenta devuelve `registroGoogle`
   * y no hay sesion: el ingreso lleva al asistente de registro (Front#74).
   */
  loginWithGoogle(credencial: string): Observable<RespuestaLoginGoogle> {
    if (environment.useMocks) {
      const res: LoginResponse = { token: 'mock-token-google', user: MOCK_USERS[1] };
      return mockResponse<RespuestaLoginGoogle>(res).pipe(tap((r) => this.persistSiHay(r)));
    }
    return this.api
      .post<RespuestaLoginGoogle>(`${environment.endpoints.usuarios}/login/google`, { credencial })
      .pipe(tap((r) => this.persistSiHay(r)));
  }

  private persistSiHay(r: RespuestaLogin): void {
    if (r.token && r.user) this.persist({ token: r.token, user: r.user });
  }

  /**
   * Alta de usuario. Recibe el formulario completo del asistente de registro.
   * En modo mock simula que Usuarios_Api recibe y guarda el registro:
   * lo persiste en localStorage (jobsy_usuarios) como un JSON con todos los datos.
   */
  register(draft: RegistrationDraft): Observable<User> {
    const rol: UserRole = draft.rol ?? 'empleado';
    const user: User = {
      id: `u${Date.now()}`,
      nombre: draft.nombre,
      apellido: draft.apellido,
      email: draft.email,
      rol,
      verificado: false,
      fotoUrl: draft.fotoUrl || undefined,
      ciudad: draft.ciudad || undefined,
      fechaRegistro: new Date().toISOString(),
    };

    if (environment.useMocks) {
      // Guarda el registro completo (todo lo que rellenó el formulario).
      this.guardarUsuario({ ...draft, password: '', rol, id: user.id, fechaRegistro: user.fechaRegistro, verificado: false });
      return mockResponse(user);
    }

    // API real: se envia todo el asistente. Antes solo iban los cinco campos de
    // la cuenta y el resto (documento, ubicacion, modalidades...) se perdia.
    // Los vacios se omiten; la foto se sube aparte con la sesion ya abierta.
    const payload: RegisterRequest = {
      nombre: draft.nombre, apellido: draft.apellido, email: draft.email,
      password: draft.password, rol,
      aceptaciones: aceptaciones('terminos_usuarios', 'tratamiento_datos'),
    };
    // Alta con Google: el MID toma el correo del token, no pide contrasena y
    // responde ya con la sesion ({token, user}).
    if (draft.googleToken) {
      payload.credencialGoogle = draft.googleToken;
      payload.password = '';
    }
    const opcionales: Partial<RegisterRequest> = {
      nacionalidad: draft.nacionalidad, genero: draft.genero, fechaNacimiento: draft.fechaNacimiento,
      documento: draft.documento, ciudad: draft.ciudad, barrio: draft.barrio,
      experiencia: draft.experiencia,
      aniosExperiencia: draft.aniosExperiencia ?? undefined,
      modalidades: draft.modalidades, especialidades: draft.especialidades,
    };
    for (const [clave, valor] of Object.entries(opcionales)) {
      const vacio = valor === '' || valor == null || (Array.isArray(valor) && !valor.length);
      if (!vacio) (payload as unknown as Record<string, unknown>)[clave] = valor;
    }
    if (draft.googleToken) {
      return this.api.post<LoginResponse>(`${environment.endpoints.usuarios}/registro`, payload).pipe(
        tap((r) => this.persist(r)),
        map((r) => r.user),
      );
    }
    return this.api.post<User>(`${environment.endpoints.usuarios}/registro`, payload);
  }

  /** Registros guardados en el "backend" simulado (localStorage). */
  usuariosRegistrados(): UsuarioRegistrado[] {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(USUARIOS_KEY) : null;
    return raw ? (JSON.parse(raw) as UsuarioRegistrado[]) : [];
  }

  private guardarUsuario(usuario: UsuarioRegistrado): void {
    const usuarios = this.usuariosRegistrados();
    usuarios.push(usuario);
    localStorage.setItem(USUARIOS_KEY, JSON.stringify(usuarios));
  }

  requestPasswordReset(email: string): Observable<void> {
    if (environment.useMocks) return mockResponse(undefined as void);
    return this.api.post<void>(`${environment.endpoints.usuarios}/recuperar`, { email });
  }

  /** Envía (o reenvía) el código para verificar el correo (MID#78). */
  enviarCodigoCorreo(): Observable<void> {
    if (environment.useMocks) return mockResponse(undefined as void);
    return this.api.post<void>(`${environment.endpoints.usuarios}/verificacion/enviar`, {});
  }

  /** Canjea el código de verificación del correo. */
  confirmarCorreo(codigo: string): Observable<void> {
    if (environment.useMocks) return mockResponse(undefined as void);
    return this.api.post<void>(`${environment.endpoints.usuarios}/verificacion/confirmar`, { codigo });
  }

  /** Fija la contrasena nueva con el token del enlace de recuperacion. */
  resetPassword(token: string, password: string): Observable<void> {
    if (environment.useMocks) return mockResponse(undefined as void);
    return this.api.post<void>(`${environment.endpoints.usuarios}/restablecer`, { token, password });
  }

  /**
   * Cierra la sesion. Con `revocar`, el servidor invalida el token en todos
   * los equipos (un token copiado deja de servir); si falla, igual se sale aqui.
   */
  logout(revocar = true): void {
    const token = this.token;
    if (revocar && token && !environment.useMocks) {
      this.api.post<void>(`${environment.endpoints.usuarios}/logout`, {}, { Authorization: `Bearer ${token}` })
        .subscribe({ error: () => {} });
    }
    this.storage.remove(StorageKeys.session);
    // Datos personales recordados para el checkout: en un equipo compartido
    // no deben quedarle al siguiente.
    try {
      localStorage.removeItem('jobsy.entrega');
      sessionStorage.removeItem('jobsy.registro'); // borrador del registro (CLAVE_BORRADOR)
    } catch {
      // Sin almacenamiento no hay nada que borrar.
    }
    this._user.set(null);
  }

  get token(): string | null {
    return this.storage.get<LoginResponse>(StorageKeys.session)?.token ?? null;
  }

  /** Refresca el usuario de la sesion tras editar el perfil, sin volver a entrar. */
  actualizarUsuario(user: User): void {
    const sesion = this.storage.get<LoginResponse>(StorageKeys.session);
    if (sesion) this.storage.set(StorageKeys.session, { ...sesion, user });
    this._user.set(user);
  }

  private persist(res: LoginResponse): void {
    this.storage.set(StorageKeys.session, res);
    this._user.set(res.user);
  }

  /**
   * Recupera la sesion guardada, salvo que el token ya haya vencido: antes la
   * app se creia con sesion hasta que la primera peticion fallaba con 401.
   */
  private restore(): User | null {
    const sesion = this.storage.get<LoginResponse>(StorageKeys.session);
    if (!sesion) return null;
    if (tokenVencido(sesion.token)) {
      this.storage.remove(StorageKeys.session);
      return null;
    }
    return sesion.user ?? null;
  }

  /** True si hay sesion y su token ya no sirve (se usa al volver a la pestana). */
  sesionVencida(): boolean {
    return this.isLoggedIn() && tokenVencido(this.token);
  }
}

/** Lee el `exp` del JWT. Un token que no es JWT (los de mocks) no vence. */
function tokenVencido(token: string | null | undefined): boolean {
  if (!token) return true;
  const partes = token.split('.');
  if (partes.length !== 3) return false;
  try {
    const datos = JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof datos.exp === 'number' && datos.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
