import { TestBed } from '@angular/core/testing';
import { HojaVidaAtsComponent, mesAts } from './hoja-vida-ats';

describe('Hoja de vida ATS (Front#98)', () => {
  it('una columna en orden: nombre, Perfil, Experiencia, Educación, Habilidades, Certificaciones; fechas MM/AAAA', () => {
    const f = TestBed.createComponent(HojaVidaAtsComponent);
    f.componentRef.setInput('nombre', 'Ana Prueba');
    f.componentRef.setInput('contacto', 'ana@correo.co · Yopal');
    f.componentRef.setInput('resumen', 'Seis años en hogares.');
    f.componentRef.setInput('experiencias', [{ cargo: 'Aseo', empresa: 'Familia Pérez', desde: '2020-01', hasta: '', descripcion: 'Limpieza general' }]);
    f.componentRef.setInput('educacion', [{ titulo: 'Bachiller', institucion: 'Colegio X', ano: '2015' }]);
    f.componentRef.setInput('habilidades', ['Cocina', 'Planchado']);
    f.componentRef.setInput('certificaciones', ['Bioseguridad SENA']);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const texto = el.textContent!.replace(/\s+/g, ' ');
    const orden = ['Ana Prueba', 'Perfil', 'Experiencia', 'Aseo — Familia Pérez', '01/2020 - Actual', 'Educación', 'Habilidades', 'Cocina, Planchado', 'Certificaciones'];
    let pos = -1;
    for (const t of orden) {
      const i = texto.indexOf(t);
      expect(i, t).toBeGreaterThan(pos);
      pos = i;
    }
    expect(el.querySelectorAll('table, img, jobsy-icon, svg').length).toBe(0);
    expect(mesAts('2022-03')).toBe('03/2022');
  });
});
