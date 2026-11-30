import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.setItem('ft_token', 'expired-token');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    ctrl.verify();
    localStorage.removeItem('ft_token');
  });

  it('envoie le jeton en Bearer', () => {
    http.get('/api/me').subscribe();
    const req = ctrl.expectOne('/api/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer expired-token');
    req.flush({});
  });

  it('jeton expiré (401) : vide la session et renvoie vers /login', () => {
    let failed = false;
    http.get('/api/me').subscribe({ error: () => (failed = true) });
    ctrl.expectOne('/api/me').flush({ message: 'Unauthenticated.' }, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBeTrue();
    expect(auth.token()).toBeNull();
    expect(localStorage.getItem('ft_token')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('403 (capacité manquante) : ne déconnecte pas', () => {
    http.delete('/api/me').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/me').flush({ message: 'Invalid ability provided.' }, { status: 403, statusText: 'Forbidden' });

    expect(auth.token()).toBe('expired-token');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
