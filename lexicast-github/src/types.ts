export interface VocabItem {
  id: number;
  time: number;
  ts: string;
  word: string;
  surface?: string;
  pos: string;
  meaning: string;
  speaker?: string;
  prev: string;
  target: string;
}

export interface Episode {
  id: string;
  no: string;
  title: string;
  category: string;
  source?: string;
  duration: number;
  artStyle: 'kane' | 'pain' | 'consciousness' | 'renaissance' | 'quantum' | 'stoicism' | string;
  coverUrl?: string;
  audioUrl?: string;
  ready: boolean;
  vocab: VocabItem[];
}
