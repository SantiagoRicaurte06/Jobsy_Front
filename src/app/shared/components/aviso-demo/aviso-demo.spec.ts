import { TestBed } from '@angular/core/testing';
import { AvisoDemoComponent, ContextoDemo } from './aviso-demo';

/** Front#75: cada flujo de pago dice que es ficticio y da los datos de prueba. */
describe('AvisoDemoComponent', () => {
  function texto(contexto: ContextoDemo): string {
    const f = TestBed.createComponent(AvisoDemoComponent);
    f.componentRef.setInput('contexto', contexto);
    f.detectChanges();
    return (f.nativeElement as HTMLElement).textContent ?? '';
  }

  it('siempre avisa que no hay dinero real', () => {
    for (const c of ['tarjeta', 'pse', 'saldo', 'recarga', 'plan', 'resultado'] as ContextoDemo[]) {
      expect(texto(c)).toContain('no se cobra dinero real');
    }
  });

  it('tarjeta: da un número que se aprueba y uno que se rechaza', () => {
    const t = texto('tarjeta');
    expect(t).toContain('4242 4242 4242 4242');
    expect(t).toContain('0000');
  });

  it('PSE explica el estado pendiente y el banco de prueba; el resultado menciona el reembolso', () => {
    expect(texto('pse')).toContain('pendiente');
    expect(texto('resultado')).toContain('reembolsa');
  });
});
