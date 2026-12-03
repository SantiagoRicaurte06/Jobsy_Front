import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { comoRefresco } from '../utils/refresco';
import { environment } from '../../../environments/environment';

/** MID#39 y MID#61 desde el front. */
describe('refrescos automáticos y bandeja', () => {
  let http: HttpTestingController;
  let cliente: HttpClient;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    cliente = TestBed.inject(HttpClient);
  });
  afterEach(() => http.verify());

  it('solo las consultas automáticas llevan X-Jobsy-Refresco', () => {
    const url = `${environment.apiUrl}/x`;
    cliente.get(url).subscribe();
    expect(http.expectOne(url).request.headers.has('X-Jobsy-Refresco')).toBe(false);
    comoRefresco(() => cliente.get(url).subscribe());
    expect(http.expectOne(url).request.headers.get('X-Jobsy-Refresco')).toBe('1');
    comoRefresco(() => cliente.post(url, {}).subscribe());
    expect(http.expectOne(url).request.headers.has('X-Jobsy-Refresco')).toBe(false);
  });
});
