import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminAuditPage } from './auditoria';

describe('AdminAuditPage', () => {
  it('should create', async () => {
    await TestBed.configureTestingModule({
      imports: [AdminAuditPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(AdminAuditPage);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
