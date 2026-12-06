export interface SeriesIndexPart {
  key: string;
  href: string;
  title: string;
  /** Seconds. */
  duration?: number;
  position: number;
  current: boolean;
}

export interface SeriesIndexChapter {
  key?: string;
  title?: string;
  /** Seconds; parts without a duration count 0. */
  duration: number;
  parts: SeriesIndexPart[];
}

export interface SeriesIndex {
  chapters: SeriesIndexChapter[];
  partCount: number;
  /** Seconds; parts without a duration count 0. */
  duration: number;
}
