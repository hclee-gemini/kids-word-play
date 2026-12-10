import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { WordSet } from '../lib/types';

export interface GameProps {
  set: WordSet;
  onRestart: () => void;
  hidePictures: boolean;
}

export interface GameInfo {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  /** Minimum number of words in the set for this game to make sense */
  minWords: number;
  component: LazyExoticComponent<ComponentType<GameProps>>;
}

export const GAMES: GameInfo[] = [
  { id: 'cards', title: '낱말 카드', subtitle: '보고 듣고 익히기', icon: '🃏', color: '#ffd6a5', minWords: 1, component: lazy(() => import('./Flashcards')) },
  { id: 'listen', title: '듣고 고르기', subtitle: '소리 듣고 답 고르기', icon: '👂', color: '#caffbf', minWords: 2, component: lazy(() => import('./ListenChoose')) },
  { id: 'first', title: '첫 글자 찾기', subtitle: '_pple 빈칸 채우기', icon: '🔤', color: '#9bf6ff', minWords: 1, component: lazy(() => import('./FirstLetter')) },
  { id: 'spell', title: '보물상자', subtitle: '철자를 맞혀 보물 찾기', icon: '💎', color: '#ffe3a3', minWords: 1, component: lazy(() => import('./TreasureChest')) },
  { id: 'balloon', title: '해적선 대포', subtitle: '듣고 단어 표적 맞히기', icon: '🏴‍☠️', color: '#9bf6ff', minWords: 2, component: lazy(() => import('./PirateShip')) },
  { id: 'slice', title: '낱말 베기', subtitle: '듣고 떨어지는 카드 베기', icon: '⚔️', color: '#d4f5cc', minWords: 2, component: lazy(() => import('./WordSlice')) },
  { id: 'monsters', title: '몬스터 새총', subtitle: '듣고 몬스터의 단어 맞히기', icon: '👾', color: '#e3d6ff', minWords: 2, component: lazy(() => import('./MonsterSlingshot')) },
];
