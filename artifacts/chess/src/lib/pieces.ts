const BASE = 'https://lichess1.org/assets/piece/cburnett/';

export const PIECE_IMAGES: Record<string, string> = {
  wk: `${BASE}wK.svg`, wq: `${BASE}wQ.svg`, wr: `${BASE}wR.svg`,
  wb: `${BASE}wB.svg`, wn: `${BASE}wN.svg`, wp: `${BASE}wP.svg`,
  bk: `${BASE}bK.svg`, bq: `${BASE}bQ.svg`, br: `${BASE}bR.svg`,
  bb: `${BASE}bB.svg`, bn: `${BASE}bN.svg`, bp: `${BASE}bP.svg`,
};

export const PIECE_VALUES: Record<string, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9, k: 0,
};

export function pieceImg(color: string, type: string): string {
  return PIECE_IMAGES[color + type] ?? '';
}
