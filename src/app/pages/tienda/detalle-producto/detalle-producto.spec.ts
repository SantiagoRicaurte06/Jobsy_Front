import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ReviewService } from '../../../core/services';

import { ProductDetailPage } from './detalle-producto';

describe('ProductDetailPage', () => {
  let component: ProductDetailPage;
  let fixture: ComponentFixture<ProductDetailPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductDetailPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductDetailPage);
    component = fixture.componentInstance;
    // ngOnInit lee this.id(), que es input.required: sin darselo el test falla
    // con NG0950 antes de llegar a la comprobacion.
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no abre el formulario de reseña a quien no compró y explica por qué (MID#53)', () => {
    const reviews = TestBed.inject(ReviewService);
    vi.spyOn(reviews, 'canReview').mockReturnValue(of({ puede: false, motivo: 'Solo puedes resenar productos que compraste' }));
    Object.defineProperty(component, 'isLoggedIn', { value: () => true });
    component.toggleFormulario();
    expect(component.mostrarFormulario()).toBe(false);
    expect(component.noPuedeResenar()).toContain('compraste');
  });
});
