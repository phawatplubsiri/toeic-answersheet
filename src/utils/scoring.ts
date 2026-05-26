import realScoreData from './real-score.json';

// Define the type for the JSON structure
interface ScoreMapping {
  [key: string]: {
    list: number;
    read: number;
  };
}

const scoreTable: ScoreMapping = realScoreData;

export const calculateTOEICScore = (correctCount: number, type: 'listening' | 'reading'): number => {
  const countStr = correctCount.toString();
  
  if (scoreTable[countStr]) {
    return type === 'listening' ? scoreTable[countStr].list : scoreTable[countStr].read;
  }
  
  // Fallback if count is somehow outside 0-100
  if (correctCount <= 0) return 0;
  if (correctCount >= 100) return 495;
  
  return 5;
};

export interface HistoryRecord {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  answers: string[]; // 200 items
  correctKeys: string[]; // 200 items
  listeningScore: number;
  readingScore: number;
  totalScore: number;
  listeningRaw: number;
  readingRaw: number;
}
