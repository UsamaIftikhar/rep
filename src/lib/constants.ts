export interface SelectOption {
  value: string;
  label: string;
}

export const US_STATES: SelectOption[] = [
  { value: "AL", label: "Alabama (AL)" },
  { value: "AK", label: "Alaska (AK)" },
  { value: "AZ", label: "Arizona (AZ)" },
  { value: "AR", label: "Arkansas (AR)" },
  { value: "CA", label: "California (CA)" },
  { value: "CO", label: "Colorado (CO)" },
  { value: "CT", label: "Connecticut (CT)" },
  { value: "DE", label: "Delaware (DE)" },
  { value: "FL", label: "Florida (FL)" },
  { value: "GA", label: "Georgia (GA)" },
  { value: "HI", label: "Hawaii (HI)" },
  { value: "ID", label: "Idaho (ID)" },
  { value: "IL", label: "Illinois (IL)" },
  { value: "IN", label: "Indiana (IN)" },
  { value: "IA", label: "Iowa (IA)" },
  { value: "KS", label: "Kansas (KS)" },
  { value: "KY", label: "Kentucky (KY)" },
  { value: "LA", label: "Louisiana (LA)" },
  { value: "ME", label: "Maine (ME)" },
  { value: "MD", label: "Maryland (MD)" },
  { value: "MA", label: "Massachusetts (MA)" },
  { value: "MI", label: "Michigan (MI)" },
  { value: "MN", label: "Minnesota (MN)" },
  { value: "MS", label: "Mississippi (MS)" },
  { value: "MO", label: "Missouri (MO)" },
  { value: "MT", label: "Montana (MT)" },
  { value: "NE", label: "Nebraska (NE)" },
  { value: "NV", label: "Nevada (NV)" },
  { value: "NH", label: "New Hampshire (NH)" },
  { value: "NJ", label: "New Jersey (NJ)" },
  { value: "NM", label: "New Mexico (NM)" },
  { value: "NY", label: "New York (NY)" },
  { value: "NC", label: "North Carolina (NC)" },
  { value: "ND", label: "North Dakota (ND)" },
  { value: "OH", label: "Ohio (OH)" },
  { value: "OK", label: "Oklahoma (OK)" },
  { value: "OR", label: "Oregon (OR)" },
  { value: "PA", label: "Pennsylvania (PA)" },
  { value: "RI", label: "Rhode Island (RI)" },
  { value: "SC", label: "South Carolina (SC)" },
  { value: "SD", label: "South Dakota (SD)" },
  { value: "TN", label: "Tennessee (TN)" },
  { value: "TX", label: "Texas (TX)" },
  { value: "UT", label: "Utah (UT)" },
  { value: "VT", label: "Vermont (VT)" },
  { value: "VA", label: "Virginia (VA)" },
  { value: "WA", label: "Washington (WA)" },
  { value: "WV", label: "West Virginia (WV)" },
  { value: "WI", label: "Wisconsin (WI)" },
  { value: "WY", label: "Wyoming (WY)" },
  { value: "DC", label: "Washington D.C. (DC)" },
  { value: "INTL_AU", label: "Australia (INTL)" },
  { value: "INTL_OTHER", label: "International (Other)" },
];

export const GRADUATION_CLASSES: SelectOption[] = [
  { value: "2024", label: "Class of 2024" },
  { value: "2025", label: "Class of 2025" },
  { value: "2026", label: "Class of 2026" },
  { value: "2027", label: "Class of 2027" },
  { value: "2028", label: "Class of 2028" },
  { value: "2029", label: "Class of 2029" },
  { value: "2030", label: "Class of 2030" },
];

export const POSITIONS: SelectOption[] = [
  { value: "QB", label: "Quarterback (QB)" },
  { value: "RB", label: "Running Back (RB)" },
  { value: "WR", label: "Wide Receiver (WR)" },
  { value: "TE", label: "Tight End (TE)" },
  { value: "OT", label: "Offensive Tackle (OT)" },
  { value: "OG", label: "Offensive Guard (OG)" },
  { value: "C", label: "Center (C)" },
  { value: "OL", label: "Offensive Line (OL)" },
  { value: "DE", label: "Defensive End (DE)" },
  { value: "DT", label: "Defensive Tackle (DT)" },
  { value: "DL", label: "Defensive Line (DL)" },
  { value: "LB", label: "Linebacker (LB)" },
  { value: "MLB", label: "Middle Linebacker (MLB)" },
  { value: "OLB", label: "Outside Linebacker (OLB)" },
  { value: "CB", label: "Cornerback (CB)" },
  { value: "S", label: "Safety (S)" },
  { value: "DB", label: "Defensive Back (DB)" },
  { value: "ATH", label: "Athlete (ATH)" },
  { value: "K", label: "Kicker (K)" },
  { value: "P", label: "Punter (P)" },
  { value: "LS", label: "Long Snapper (LS)" },
  { value: "OTHER", label: "Other Position" },
];

export const SPORTS: { value: string; label: string; shortLabel: string; description: string }[] = [
  { value: "football", label: "American Football", shortLabel: "Football", description: "QB, RB, WR, OL, DL, LB, DB & Specialists" },
  { value: "flag_football", label: "Flag Football", shortLabel: "Flag Football", description: "High school & girls flag football prospects" },
  { value: "basketball", label: "Basketball", shortLabel: "Basketball", description: "PG, SG, SF, PF & Center prospects" },
  { value: "volleyball", label: "Volleyball", shortLabel: "Volleyball", description: "Setter, Outside, Middle, Libero & Opposite" },
  { value: "soccer", label: "Soccer", shortLabel: "Soccer", description: "Forward, Midfielder, Defender & Goalkeeper" },
  { value: "track", label: "Track & Field", shortLabel: "Track & Field", description: "Sprints, Distance, Jumps & Throws" },
  { value: "rugby", label: "Rugby League / Union", shortLabel: "Rugby", description: "Forwards, Backs & Elite Pacific pathway" },
  { value: "swimming", label: "Swimming", shortLabel: "Swimming", description: "Freestyle, Backstroke, Breaststroke & IM" },
  { value: "golf", label: "Golf", shortLabel: "Golf", description: "Collegiate tournament & junior tour prospects" },
  { value: "other", label: "Other Sports", shortLabel: "Other", description: "Multi-sport & additional athletic prospects" },
];

const BASKETBALL_POSITIONS: SelectOption[] = [
  { value: "PG", label: "Point Guard (PG)" },
  { value: "SG", label: "Shooting Guard (SG)" },
  { value: "SF", label: "Small Forward (SF)" },
  { value: "PF", label: "Power Forward (PF)" },
  { value: "C", label: "Center (C)" },
  { value: "G", label: "Guard (G)" },
  { value: "F", label: "Forward (F)" },
];

const SOCCER_POSITIONS: SelectOption[] = [
  { value: "GK", label: "Goalkeeper (GK)" },
  { value: "DEF", label: "Defender (DEF)" },
  { value: "MID", label: "Midfielder (MID)" },
  { value: "FWD", label: "Forward / Striker (FWD)" },
];

const VOLLEYBALL_POSITIONS: SelectOption[] = [
  { value: "S", label: "Setter (S)" },
  { value: "OH", label: "Outside Hitter (OH)" },
  { value: "MB", label: "Middle Blocker (MB)" },
  { value: "OPP", label: "Opposite Hitter (OPP)" },
  { value: "L", label: "Libero / DS (L)" },
];

export function getPositionsForSport(sport: string): SelectOption[] {
  const normalized = (sport || "").toLowerCase();
  if (normalized === "basketball") return BASKETBALL_POSITIONS;
  if (normalized === "soccer") return SOCCER_POSITIONS;
  if (normalized === "volleyball") return VOLLEYBALL_POSITIONS;
  return POSITIONS;
}

