import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LegalDocumentPage } from './documento';
import { DOCUMENTOS } from '../textos';

describe('LegalDocumentPage', () => {
  it('muestra cada documento con todas sus secciones', async () => {
    await TestBed.configureTestingModule({ imports: [LegalDocumentPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }).compileComponents();
    for (const clave of Object.keys(DOCUMENTOS) as (keyof typeof DOCUMENTOS)[]) {
      const fixture = TestBed.createComponent(LegalDocumentPage);
      fixture.componentRef.setInput('doc', clave);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('h1')?.textContent).toContain(DOCUMENTOS[clave].titulo);
      expect(el.querySelectorAll('article').length).toBe(DOCUMENTOS[clave].secciones.length);
    }
  });

  // Front#128: cada página muestra su propia versión y fecha, nunca «[FECHA]».
  it('usa la versión y la fecha del registro del MID', async () => {
    await TestBed.configureTestingModule({ imports: [LegalDocumentPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }).compileComponents();
    const f = TestBed.createComponent(LegalDocumentPage);
    f.componentRef.setInput('doc', 'privacidad');
    f.detectChanges();
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/legal/versiones')).flush([
      { documento: 'tratamiento_datos', version: '2.0', vigenteDesde: '2026-11-03', aceptable: true, historial: [] },
      { documento: 'terminos_usuarios', version: '1.0', vigenteDesde: '', aceptable: true, historial: [] },
    ]);
    f.detectChanges();
    const banner = (f.nativeElement as HTMLElement).querySelector('.texto_banner')!.textContent!;
    expect(banner).toContain('Versión 2.0');
    expect(banner).toContain('2026');
    expect(banner).not.toContain('[FECHA]');
  });
});
