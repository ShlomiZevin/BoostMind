export interface Comment {
  id: string;
  lineId: string;
  sceneId: string;
  author: string;
  text: string;
  createdAt: number;
  resolved: boolean;
  owner?: boolean;  // a customer script: his own answer (written from his page or the Studio)
}

export interface ColumnConfig {
  id: string;
  name: string;
  width?: string; // e.g. '1fr', '2fr'
}

export interface Line {
  id: string;
  type: 'dialogue' | 'direction';
  speaker?: string;
  text: string; // backward compat — first column
  fields?: Record<string, string>; // additional columns keyed by column id
  durationOverride?: number | null; // manual override in seconds
  actualDuration?: number | null;   // stopwatch recorded seconds
  // a customer script: this line is part of an option the customer chooses from (techietech-api/scriptboard.js) -
  // g = the choice, o = the option, t = its title, n = a few words on what it is; the pick = approvals["pick:<g>:<o>"]
  ch?: { g: string; o: string; t: string; n?: string };
}

export interface Scene {
  id: string;
  title: string;
  highlight?: boolean;
  lines: Line[];
}

export interface ColumnPreset {
  name: string;
  columns: ColumnConfig[];
}

export interface TimingConfig {
  wordsPerSecond: number;     // speech rate (default 3)
  minDialogueSec: number;     // minimum for dialogue lines (default 1)
  minDirectionSec: number;    // minimum for direction lines (default 2)
  paces?: Record<string, number>;  // a customer script: each character's pace (wpm, by speaker name) - measured in the Studio's Reader
}

export interface StoryboardConfig {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  pov?: string;      // a customer script: the text on the video (a field, never a direction - 2026-12-06)
  caption?: string;  // the social post text
  end?: (EndCap | string)[];  // the end captions / posters after the video, in order (a string = an old one: its text)
  speakers: SpeakerConfig[];
  columns: ColumnConfig[];
  timing: TimingConfig;
  approvers: string[];
  approvals: ApprovalState; // sceneId -> approver names
  globalApprovals: string[]; // approvers who approved the whole thing
  scenes: Scene[];
  faces?: Record<string, string>;  // a customer script: each speaker's portrait on the site, by speaker NAME (sent by the Studio)
  pages?: Record<string, string>;
  past?: { n: number; at: number | null }[];
  qr?: string;
  lengthSec?: number;  // a length he set (seconds) - else estimated from the words  // a QR picture on the last end caption
  fromBrand?: { link: string; caption: string; by: string; at: number | null } | null;  // the customer's own box: the link for the comment + their text for the post  // a customer script: earlier rounds the page can open (read-only)  // a customer script: each speaker's page on the site (/c/<id>), by speaker NAME - the customer gets to know them
}

export interface SpeakerConfig {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  isDirection?: boolean;
  isSilent?: boolean; // reference only, not spoken/heard
}

export interface ApprovalState {
  [key: string]: string[]; // sceneId or lineId -> array of approver names
}

export interface Version {
  id: string;
  name: string;
  createdAt: number;
  snapshot: Omit<StoryboardConfig, 'id'>;
}

export type ViewMode = 'edit' | 'review';

// an end caption / poster after the video: its words (any number of lines) and what is seen there (the picture) - 2026-12-06
export interface EndCap { text: string; see?: string }
