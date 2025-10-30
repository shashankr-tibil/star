import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MissionProgressService {
  private baseUrl = environment.backend_api_url; // Replace with actual API endpoint
  private puzzleCompletionState: { [imagePath: string]: { [index: number]: boolean } } = {};

  constructor(private http: HttpClient) {}

  // API call to get quests for a specific badge
  getQuestsForBadge(uid: string, badgeId: number | null): Observable<any> {
    return this.http.post(`${this.baseUrl}/user/badge/quests/get`, { uid, bid: badgeId });
  }

  // Set puzzle state for a specific piece
  setPuzzleState(imagePath: string, pieceIndex: number, isCompleted: boolean) {
    if (!this.puzzleCompletionState[imagePath]) {
      this.puzzleCompletionState[imagePath] = {};
    }
    this.puzzleCompletionState[imagePath][pieceIndex] = isCompleted;
  }

  // Get puzzle state for a specific piece
  getPuzzleState(imagePath: string, pieceIndex: number): boolean {
    return this.puzzleCompletionState[imagePath]?.[pieceIndex] || false;
  }

  // Update puzzle state based on transparency
  updateCurrentMissionPuzzle(imagePath: string, pieceIndex: number, isTransparent: boolean) {
    this.setPuzzleState(imagePath, pieceIndex, !isTransparent);
  }



   private id: string | null = null;

  setId(id: string) {
    this.id = id;
  }

  getId(): string | null {
    return this.id;
  }
}