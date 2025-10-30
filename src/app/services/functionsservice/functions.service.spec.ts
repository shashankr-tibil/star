import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { FunctionsService, FunctionData } from './functions.service';
import { HttpClient } from '@angular/common/http';

describe('FunctionsService', () => {
  let service: FunctionsService;
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;

  const mockFunctions: FunctionData[] = [
    {
      type: 'Technical',
      name: 'Developer',
      frid: 1,
      focus: 'Coding',
      cat: 'Engineering',
      mat: 'Software'
    },
    {
      type: 'Management',
      name: 'Project Manager',
      frid: 2,
      focus: 'Leadership',
      cat: 'Administration',
      mat: 'Projects'
    }
  ];

  const apiUrl = 'http://localhost:3000/functions';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [FunctionsService]
    });

    service = TestBed.inject(FunctionsService);
    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpMock.verify(); // Ensure no outstanding HTTP requests
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getFunctions', () => {
    it('should fetch functions from the API', () => {
      service.getFunctions().subscribe(response => {
        expect(response).toEqual(mockFunctions);
        expect(response.length).toBe(2);
        expect(response[0].name).toBe('Developer');
        expect(response[1].name).toBe('Project Manager');
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('GET');
      req.flush(mockFunctions);
    });

    it('should return an empty array if the API returns no data', () => {
      service.getFunctions().subscribe(response => {
        expect(response).toEqual([]);
        expect(response.length).toBe(0);
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('should handle HTTP error gracefully', () => {
      spyOn(console, 'error'); // Spy on console.error to suppress logs in tests
      service.getFunctions().subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
          expect(err.status).toBe(500);
          expect(err.statusText).toBe('Server Error');
        }
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('GET');
      req.flush('Error fetching functions', { status: 500, statusText: 'Server Error' });
      expect(console.error).not.toHaveBeenCalled(); // Ensure console.error was spied but not called
    });

    it('should handle network error', () => {
      spyOn(console, 'error');
      service.getFunctions().subscribe({
        error: (err) => {
          expect(err).toBeTruthy();
          expect(err.message).toContain('Http failure response');
        }
      });

      const req = httpMock.expectOne(apiUrl);
      expect(req.request.method).toBe('GET');
      req.error(new ErrorEvent('Network error', { message: 'Network failure' }));
    });
  });
});