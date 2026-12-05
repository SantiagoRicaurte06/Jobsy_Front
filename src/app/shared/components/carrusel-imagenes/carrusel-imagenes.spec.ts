import { TestBed } from '@angular/core/testing';
import { CarruselImagenesComponent } from './carrusel-imagenes';

// MID#76: 0, 1 y n imágenes.
describe('CarruselImagenesComponent', () => {
  const crear = (imagenes: string[]) => {
    const f = TestBed.createComponent(CarruselImagenesComponent);
    f.componentRef.setInput('imagenes', imagenes);
    f.componentRef.setInput('alt', 'Escoba');
    f.detectChanges();
    return { f, el: f.nativeElement as HTMLElement };
  };

  it('sin imágenes muestra un marcador neutro', () => {
    const { el } = crear([]);
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.carrusel__vacio')).toBeTruthy();
  });

  it('con una imagen no hay controles', () => {
    const { el } = crear(['a.jpg']);
    expect(el.querySelectorAll('img').length).toBe(1);
    expect(el.querySelector('button')).toBeNull();
  });

  it('con varias, flechas, miniaturas y teclado dan la vuelta', () => {
    const { f, el } = crear(['a.jpg', 'b.jpg', 'c.jpg']);
    const principal = () => el.querySelector('.carrusel__marco img')!.getAttribute('src');
    (el.querySelector('.carrusel__flecha--ant') as HTMLButtonElement).click();
    f.detectChanges();
    expect(principal()).toBe('c.jpg');
    el.querySelector('.carrusel')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    f.detectChanges();
    expect(principal()).toBe('a.jpg');
    (el.querySelectorAll('.carrusel__miniaturas button')[1] as HTMLButtonElement).click();
    f.detectChanges();
    expect(principal()).toBe('b.jpg');
  });
});
