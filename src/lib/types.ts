export interface Word {
  id: string;
  /** English word or short phrase, e.g. "apple", "ice cream" */
  text: string;
  /** Optional Korean meaning, e.g. "사과" */
  meaning?: string;
  /** Emoji used as the picture (auto-filled from the built-in dictionary) */
  emoji?: string;
  /** Uploaded photo as a small JPEG data URL; takes priority over emoji */
  image?: string;
  /** OpenClipart ID. Null records that automatic clipart was removed. */
  clipartId?: string | null;
}

export interface WordSet {
  id: string;
  title: string;
  words: Word[];
  createdAt: number;
  updatedAt: number;
}
