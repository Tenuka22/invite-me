/** Sample content for the /design-system style guide only. Realistic, clearly sample. */
export type SampleGuest = {
  id: string;
  name: string;
  /** Sinhala spelling, used to test mixed-script rows. */
  nameSi?: string;
  avatar: string;
  seats: number;
  status: "coming" | "undecided" | "not-coming" | "not-answered" | "not-sent";
  coming?: number;
  opened: string;
};

export const SAMPLE_GUESTS: SampleGuest[] = [
  { id: "g1", name: "Silva Family", nameSi: "සිල්වා පවුල", avatar: "/age/family-a.svg", seats: 5, status: "coming", coming: 4, opened: "Opened 11 min ago" },
  { id: "g2", name: "Aunty Nirmala", nameSi: "නිර්මලා නැන්දා", avatar: "/age/elder.svg", seats: 1, status: "undecided", opened: "Opened twice, yesterday" },
  { id: "g3", name: "Kasun & Dilini", avatar: "/age/adult.svg", seats: 2, status: "not-coming", opened: "Opened 3 days ago" },
  { id: "g4", name: "Ravindu", avatar: "/age/teen-m.svg", seats: 1, status: "not-answered", opened: "Opened 4 times" },
  { id: "g5", name: "Wickramasinghe Family", avatar: "/age/family-b.svg", seats: 4, status: "not-answered", opened: "Not opened yet" },
  { id: "g6", name: "Mr. Fernando", avatar: "/age/forties.svg", seats: 1, status: "not-sent", opened: "Link not sent" },
];

export const STATUS_WORD: Record<SampleGuest["status"], string> = {
  coming: "Coming",
  undecided: "Undecided",
  "not-coming": "Not coming",
  "not-answered": "No answer",
  "not-sent": "Not sent",
};

export const STATUS_TONE = {
  coming: "success",
  undecided: "warning",
  "not-coming": "neutral",
  "not-answered": "neutral",
  "not-sent": "neutral",
} as const;
