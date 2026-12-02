import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LegalDocumentPage } from './documento';
import { DOCUMENTOS } from '../textos';

describe('LegalDocumentPage', () => {
  it('muestra cada documento con todas sus secciones', async () => {
    await TestBed.configureTestingModule({ imports: [LegalDocumentPage], providers: [provideRouter([])] }).compileComponents();
    for (const clave of Object.keys(DOCUMENTOS) as (keyof typeof DOCUMENTOS)[]) {
      const fixture = TestBed.createComponent(LegalDocumentPage);
      fixture.componentRef.setInput('doc', clave);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('h1')?.textContent).toContain(DOCUMENTOS[clave].titulo);
      expect(el.querySelectorAll('article').length).toBe(DOCUMENTOS[clave].secciones.length);
    }
  });
});
