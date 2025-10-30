import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FunctionData {
  type: string;
  name: string;
  frid: number;
  focus: string;
  cat: string;
  mat: string;
}

@Injectable({
  providedIn: 'root',
})
export class FunctionsService {
  private apiUrl = 'http://localhost:3000/functions'; // Replace with your API endpoint

  constructor(private http: HttpClient) {}

  getFunctions(): Observable<FunctionData[]> {
    return this.http.get<FunctionData[]>(this.apiUrl);
  }
}
