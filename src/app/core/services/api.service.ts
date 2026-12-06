import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Cliente HTTP base contra el middleware de Jobsy.
 *
 * El middleware no es uno de los servicios CRUD: los orquesta a todos, y ademas
 * pone la autenticacion, la validacion y la logica de negocio que el backend no
 * tiene. Es el unico destino al que sale el frontend.
 *
 * Los servicios de dominio lo usan cuando environment.useMocks === false.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  get<T>(path: string, params?: Record<string, string | number | boolean>): Observable<T> {
    // HttpParams convierte undefined en el texto "undefined" (?ciudad=undefined vaciaba el buscador).
    const limpios = params && Object.fromEntries(Object.entries(params).filter(([, v]) => v != null));
    return this.http.get<T>(`${this.base}${path}`, { params: limpios as never });
  }

  /** POST con eventos de progreso (subidas de archivos, Front#123). */
  subir<T>(path: string, body: FormData): Observable<HttpEvent<T>> {
    return this.http.post<T>(`${this.base}${path}`, body, { reportProgress: true, observe: 'events' });
  }

  post<T>(path: string, body: unknown, headers?: Record<string, string>): Observable<T> {
    return this.http.post<T>(`${this.base}${path}`, body, { headers });
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${this.base}${path}`, body);
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(`${this.base}${path}`, body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(`${this.base}${path}`);
  }
}
