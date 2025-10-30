import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PuzzleStateService {
  private puzzleStateKey = 'puzzleState';
  private questStatusesKey = 'questStatuses';

  constructor() {}

  // ✅ Save the puzzle state (completed quests)
  savePuzzleState(completedQuests: number[]): void {
    localStorage.setItem(this.puzzleStateKey, JSON.stringify(completedQuests));
  }

// ✅ Retrieve the puzzle state (completed quests)
getPuzzleState(): number[] {
  const savedData = localStorage.getItem('completedQuests'); // Ensure key matches!
  return savedData ? JSON.parse(savedData) : [];
}

  // ✅ Save individual quest status
  saveQuestStatus(questId: number, status: string): void {
    let storedStatuses = JSON.parse(localStorage.getItem(this.questStatusesKey) || '{}');
    storedStatuses[questId] = status;
    localStorage.setItem(this.questStatusesKey, JSON.stringify(storedStatuses));
  }

  // ✅ Get quest status
  getQuestStatus(questId: number): string {
    let storedStatuses = JSON.parse(localStorage.getItem(this.questStatusesKey) || '{}');
    return storedStatuses[questId] || 'In Progress';
  }
}



