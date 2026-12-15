"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout";
import { PageHeader, Card, CardContent, Button, Input, Select } from "@/components/ui";
import {
  Search,
  Filter,
  MapPin,
  School,
  Calendar,
  ArrowRight,
  Loader2,
  UserCheck,
  Shield,
  Lock,
  User,
  ArrowLeft,
  X,
  LogIn,
  UserPlus,
  LayoutGrid,
  List,
  Video,
  Star,
  Trophy,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { US_STATES, SPORTS, getPositionsForSport } from "@/lib/constants";

interface SearchAthlete {
  id: string;
  slug: string;
  schoolClub: string | null;
  graduationYear: number | null;
  location: string | null;
  state?: string | null;
  sport: string | null;
  position: string | null;
  bio: string | null;
  profilePhoto: string | null;
  xUrl?: string | null;
  instagramUrl?: string | null;
  collegeOffers?: string | null;
  height?: string | null;
  weight?: string | null;
  gpa?: string | null;
  highlightVideoUrl?: string | null;
  ratingSpeed?: number | null;
  ratingExplosiveness?: number | null;
  ratingAgility?: number | null;
  ratingStrength?: number | null;
  ratingToughness?: number | null;
  ratingProduction?: number | null;
  ratingTechnique?: number | null;
  profileCompleteness: number;
  potentialDivision?: string | null;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    name: string | null;
    badges?: Array<{
      badge: {
        title: string;
        key: string;
      };
    }>;
  };
}

function getAvgStaffRating(a: SearchAthlete): string | null {
  const ratings = [
    a.ratingSpeed,
    a.ratingExplosiveness,
    a.ratingAgility,
    a.ratingStrength,
    a.ratingToughness,
    a.ratingProduction,
    a.ratingTechnique,
  ].filter((r): r is number => r != null && r > 0);
  if (ratings.length === 0) return null;
  return (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1);
}

function RecruitSearchContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = React.useState(() => searchParams.get("q") || "");
  const [sport, setSport] = React.useState(() => searchParams.get("sport") || "");
  const [gradYear, setGradYear] = React.useState(() => searchParams.get("graduationYear") || "");
  const [location, setLocation] = React.useState(() => searchParams.get("location") || "");
  const [selectedState, setSelectedState] = React.useState(() => searchParams.get("state") || "");
  const [selectedPosition, setSelectedPosition] = React.useState(() => searchParams.get("position") || "");
  const [level, setLevel] = React.useState(() => searchParams.get("level") || "");
  const [athleteType, setAthleteType] = React.useState(() => searchParams.get("athleteType") || "");
  const [sort, setSort] = React.useState(() => searchParams.get("sort") || "newest");
  const [viewMode, setViewMode] = React.useState<"grid" | "table">("grid");

  const [athletes, setAthletes] = React.useState<SearchAthlete[]>([]);
  const [sportCounts, setSportCounts] = React.useState<Record<string, number>>({});
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(() => parseInt(searchParams.get("page") || "1", 10) || 1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [accessError, setAccessError] = React.useState<string | null>(null);
  const [isPublicPreview, setIsPublicPreview] = React.useState(false);
  const [signInModalSlug, setSignInModalSlug] = React.useState<string | null>(null);

  const hasAnyFilter = Boolean(
    query.trim() ||
      sport ||
      gradYear ||
      location ||
      selectedState ||
      selectedPosition ||
      level ||
      athleteType
  );

  // Sync filters to URL so browser Back preserves exact search state
  React.useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (sport) params.set("sport", sport);
    if (gradYear) params.set("graduationYear", gradYear);
    if (location) params.set("location", location);
    if (selectedState) params.set("state", selectedState);
    if (selectedPosition) params.set("position", selectedPosition);
    if (level) params.set("level", level);
    if (athleteType) params.set("athleteType", athleteType);
    if (sort && sort !== "newest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    router.replace(qs ? `/recruiting/search?${qs}` : "/recruiting/search", { scroll: false });
  }, [query, sport, gradYear, location, selectedState, selectedPosition, level, athleteType, sort, page, router]);

  const fetchAthletes = React.useCallback(async () => {
    // Authenticated non-recruiter/coach/admin: skip querying
    if (
      user &&
      user.role !== "RECRUITER" &&
      user.role !== "COACHES_ACADEMY_PRESENTER" &&
      user.role !== "ADMIN" &&
      user.role !== "SUPER_ADMIN"
    ) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (sport) params.set("sport", sport);
    if (gradYear) params.set("graduationYear", gradYear);
    if (location) params.set("location", location);
    if (selectedState) params.set("state", selectedState);
    if (selectedPosition) params.set("position", selectedPosition);
    if (level) params.set("level", level);
    if (athleteType) params.set("athleteType", athleteType);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));

    try {
      const res = await fetch(`/api/recruiting/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAthletes(data.athletes || []);
        setSportCounts(data.sportCounts || {});
        setIsPublicPreview(!!data.isPublicPreview);
        if (data.pagination) {
          setTotal(data.pagination.total);
          setTotalPages(data.pagination.totalPages);
        }
      } else if (res.status === 403) {
        const err = await res.json().catch(() => ({}));
        setAccessError(err.error || "Access Denied: The recruit database is reserved for college recruiters.");
      }
    } catch {
      // Ignore network errors
    } finally {
      setLoading(false);
    }
  }, [user, query, sport, gradYear, location, selectedState, selectedPosition, level, athleteType, sort, page]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      fetchAthletes();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchAthletes]);

  const positionOptions = React.useMemo(() => getPositionsForSport(sport), [sport]);

  const handleSelectSport = (selectedSportValue: string) => {
    setSport(selectedSportValue);
    setSelectedPosition("");
    setPage(1);
  };

  const clearAllFilters = () => {
    setQuery("");
    setSport("");
    setGradYear("");
    setLocation("");
    setSelectedState("");
    setSelectedPosition("");
    setLevel("");
    setAthleteType("");
    setSort("newest");
    setPage(1);
  };

  // Recruits/Athletes can ONLY access their own page
  if (!isLoading && user?.role === "ATHLETE") {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto shadow-lg shadow-amber-500/10">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest bg-amber-400/10 border border-amber-400/20 px-3 py-1 rounded-full">
              RECRUITS ACCESS RESTRICTED
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Recruits Cannot Access the Recruiter Database
            </h2>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              As an athlete recruit, your access is focused on your personal athlete showcase profile, highlight reels, and training. The college scouting database is reserved strictly for verified college scouts and recruiters.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link href="/profile">
              <Button className="bg-[#F21717] hover:bg-[#D90F0F] text-white font-bold gap-2">
                <User className="w-4 h-4" /> Go to My Athlete Profile
              </Button>
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  // Coaches enrolled in Coaches Academy (members) cannot access recruit database
  if (!isLoading && user?.role === "COACHES_ACADEMY_MEMBER") {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#F21717]/10 border border-[#F21717]/30 flex items-center justify-center text-[#F21717] mx-auto shadow-lg shadow-[#F21717]/10">
            <Shield className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-[#F21717] uppercase tracking-widest bg-[#F21717]/10 border border-[#F21717]/20 px-3 py-1 rounded-full">
              COACHES ACADEMY
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Recruit Database Reserved for College Scouts
            </h2>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              Coaches enrolled in the Coaches Academy cannot access the athlete recruit scouting database. Please return to the Coaches Academy to access live classrooms, chalk-talk whiteboards, and coaching playbooks.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link href="/coaches-academy">
              <Button className="bg-[#F21717] hover:bg-[#D90F0F] text-white font-bold gap-2">
                <ArrowLeft className="w-4 h-4" /> Back to Coaches Academy
              </Button>
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  if (accessError) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
          <Shield className="w-12 h-12 text-[#F21717] mx-auto" />
          <h2 className="text-xl font-bold text-white">Access Restricted</h2>
          <p className="text-sm text-[#A3A3A3]">{accessError}</p>
        </div>
      </AppShell>
    );
  }

  const activeSportObj = SPORTS.find((s) => s.value === sport);
  const totalAllSports = Object.values(sportCounts).reduce((sum, c) => sum + c, 0);

  return (
    <AppShell>
      <PageHeader
        eyebrow="RECRUITING DATABASE"
        title="Athlete Recruiter Search"
        description="Select a sport to focus your recruiting board, or search directly across verified high school and college prospects."
      />

      {/* Sign-In / Sign-Up Gate Modal for Public Preview */}
      {signInModalSlug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111111] border border-white/15 rounded-2xl max-w-md w-full p-6 sm:p-8 space-y-6 relative shadow-2xl">
            <button
              onClick={() => setSignInModalSlug(null)}
              className="absolute top-4 right-4 text-[#737373] hover:text-white transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#F21717]/15 border border-[#F21717]/30 flex items-center justify-center text-[#F21717] mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="font-display uppercase text-2xl font-black text-white tracking-tight">
                Recruiter Access Required
              </h3>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">
                Full athlete profiles — including verified combine metrics, GPA, highlight film, and contact info — are exclusively available to verified college coaches and scouts.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <Link href={`/login?callbackUrl=/athletes/${signInModalSlug}`} className="w-full">
                <Button className="w-full gap-2 bg-[#F21717] hover:bg-[#D01414] text-white font-bold text-sm py-3 rounded-xl">
                  <LogIn className="w-4 h-4" /> Sign In to Recruiter Account
                </Button>
              </Link>
              <Link href={`/signup?plan=recruiter&callbackUrl=/athletes/${signInModalSlug}`} className="w-full">
                <Button variant="outline" className="w-full gap-2 border-white/20 hover:border-[#F21717] text-white font-semibold text-sm py-3 rounded-xl">
                  <UserPlus className="w-4 h-4" /> Create Free Account
                </Button>
              </Link>
            </div>

            <p className="text-[11px] text-[#737373] text-center">
              Already scouting? Sign in to unlock the full REP 1 recruit database.
            </p>
          </div>
        </div>
      )}

      {/* Public Preview Banner */}
      {isPublicPreview && (
        <div className="mb-4 rounded-2xl bg-gradient-to-r from-[#F21717]/10 via-[#F21717]/5 to-transparent border border-[#F21717]/25 px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0">
              <Shield className="w-5 h-5 text-[#F21717]" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Recruit Database Preview</p>
              <p className="text-xs text-[#A3A3A3] leading-relaxed">
                You&apos;re viewing a public preview. Sign in or create a free recruiter account to access full profiles, combine metrics, GPA, highlight reels, and contact info.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/login?callbackUrl=/recruiting/search">
              <Button size="sm" variant="outline" className="border-white/20 text-white hover:border-[#F21717] text-xs font-semibold px-4">
                Sign In
              </Button>
            </Link>
            <Link href="/signup?plan=recruiter&callbackUrl=/recruiting/search">
              <Button size="sm" className="bg-[#F21717] hover:bg-[#D01414] text-white text-xs font-bold px-4">
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      )}

      <div className="space-y-6 pb-16">
        {/* Search & Filters Toolbar */}
        <Card className="bg-[#111111] border-white/10 p-4 sm:p-5">
          <div className="space-y-4">
            {/* Quick Search Input Row */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex-1">
                <Input
                  leftIcon={<Search className="w-4 h-4 text-[#A3A3A3]" />}
                  rightIcon={
                    query ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setPage(1);
                        }}
                        className="p-1 hover:text-white transition-colors cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    ) : undefined
                  }
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Quick search by athlete name, high school, club team, or position..."
                  className="w-full bg-[#171717]"
                />
              </div>

              {hasAnyFilter && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearAllFilters}
                  className="h-11 px-4 border-white/15 hover:border-[#F21717] text-xs font-semibold shrink-0 gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Change Sport
                </Button>
              )}
            </div>

            {/* Filter Dropdowns Grid — Shown once a sport or filter is active */}
            {hasAnyFilter && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 w-full">
                  <Select
                    value={sport}
                    onChange={(e) => handleSelectSport(e.target.value)}
                    options={[
                      { value: "all", label: "All Sports" },
                      ...SPORTS.map((s) => ({ value: s.value, label: s.label })),
                    ]}
                    className="w-full bg-[#171717]"
                  />

                  <Select
                    value={selectedPosition}
                    onChange={(e) => {
                      setSelectedPosition(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: "", label: "All Positions" },
                      ...positionOptions,
                    ]}
                    className="w-full bg-[#171717]"
                  />

                  <Select
                    value={selectedState}
                    onChange={(e) => {
                      setSelectedState(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: "", label: "All States" },
                      ...US_STATES,
                    ]}
                    className="w-full bg-[#171717]"
                  />

                  <Select
                    value={gradYear}
                    onChange={(e) => {
                      setGradYear(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: "", label: "All Class Years" },
                      { value: "2024", label: "Class of 2024" },
                      { value: "2025", label: "Class of 2025" },
                      { value: "2026", label: "Class of 2026" },
                      { value: "2027", label: "Class of 2027" },
                      { value: "2028", label: "Class of 2028" },
                    ]}
                    className="w-full bg-[#171717]"
                  />

                  <Select
                    value={level}
                    onChange={(e) => {
                      setLevel(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: "", label: "All Program Levels" },
                      { value: "power_4", label: "Power 4" },
                      { value: "division_1", label: "Division 1 (D1)" },
                      { value: "division_2", label: "Division 2 (D2)" },
                      { value: "division_3", label: "Division 3 (D3)" },
                      { value: "juco", label: "JUCO (NJCAA)" },
                      { value: "hbcu", label: "HBCU" },
                      { value: "naia", label: "NAIA" },
                    ]}
                    className="w-full bg-[#171717]"
                  />

                  <Select
                    value={athleteType}
                    onChange={(e) => {
                      setAthleteType(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: "", label: "All Regions" },
                      { value: "us", label: "🇺🇸 US Athletes" },
                      { value: "international", label: "🌏 International" },
                    ]}
                    className="w-full bg-[#171717]"
                  />
                </div>

                {/* Active Filter Chips + Sort + View Toggle */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-white/90 mr-1">
                      <Filter className="w-3.5 h-3.5 text-[#F21717]" />
                      {total} {activeSportObj ? `${activeSportObj.shortLabel} ` : ""}Prospects
                    </span>

                    {sport && (
                      <button
                        onClick={() => handleSelectSport("")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F21717]/15 border border-[#F21717]/30 text-[#F21717] text-[11px] font-bold hover:bg-[#F21717]/25 cursor-pointer"
                      >
                        Sport: {sport === "all" ? "All Sports" : activeSportObj?.shortLabel || sport} <X className="w-3 h-3" />
                      </button>
                    )}
                    {selectedPosition && (
                      <button
                        onClick={() => { setSelectedPosition(""); setPage(1); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-semibold hover:bg-white/20 cursor-pointer"
                      >
                        Pos: {selectedPosition} <X className="w-3 h-3" />
                      </button>
                    )}
                    {selectedState && (
                      <button
                        onClick={() => { setSelectedState(""); setPage(1); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-semibold hover:bg-white/20 cursor-pointer"
                      >
                        State: {selectedState} <X className="w-3 h-3" />
                      </button>
                    )}
                    {gradYear && (
                      <button
                        onClick={() => { setGradYear(""); setPage(1); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-semibold hover:bg-white/20 cursor-pointer"
                      >
                        Class: {gradYear} <X className="w-3 h-3" />
                      </button>
                    )}
                    {level && (
                      <button
                        onClick={() => { setLevel(""); setPage(1); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-semibold hover:bg-white/20 cursor-pointer"
                      >
                        Level: {level.replace(/_/g, " ")} <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <div className="w-44">
                      <Select
                        value={sort}
                        onChange={(e) => {
                          setSort(e.target.value);
                          setPage(1);
                        }}
                        options={[
                          { value: "newest", label: "Sort: Newest Added" },
                          { value: "grad_asc", label: "Sort: Class (Earliest)" },
                          { value: "grad_desc", label: "Sort: Class (Latest)" },
                          { value: "completeness", label: "Sort: Most Complete" },
                        ]}
                        className="h-9 text-xs bg-[#171717]"
                      />
                    </div>

                    <div className="inline-flex rounded-lg bg-[#171717] border border-white/10 p-0.5">
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          viewMode === "grid" ? "bg-[#F21717] text-white" : "text-[#A3A3A3] hover:text-white"
                        }`}
                        title="Card Grid View"
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("table")}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          viewMode === "table" ? "bg-[#F21717] text-white" : "text-[#A3A3A3] hover:text-white"
                        }`}
                        title="Compact Roster Table View"
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </Card>

        {/* STEP 1: SPORT-FIRST SELECTOR SCREEN (When no sport or filter is selected) */}
        {!hasAnyFilter ? (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display uppercase text-xl font-black text-white tracking-tight flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#F21717]" /> Select a Sport to Browse Prospects
                </h2>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Choose a sport below to populate matching athletes and sport-specific position filters.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSelectSport("all")}
                className="border-white/15 hover:border-[#F21717] text-xs font-bold gap-1.5 self-start sm:self-auto"
              >
                View All Sports ({totalAllSports}) <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SPORTS.map((s) => {
                const count = sportCounts[s.value.toLowerCase()] || 0;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => handleSelectSport(s.value)}
                    className="group text-left p-5 rounded-2xl bg-[#111111] border border-white/10 hover:border-[#F21717]/60 hover:bg-[#151515] transition-all flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display uppercase text-lg font-black text-white group-hover:text-[#F21717] transition-colors">
                          {s.label}
                        </h3>
                      </div>
                      <p className="text-xs text-[#A3A3A3] line-clamp-1">{s.description}</p>
                      <div className="pt-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-white/90">
                          {loading ? "..." : `${count} ${count === 1 ? "Prospect" : "Prospects"}`}
                        </span>
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-white/5 group-hover:bg-[#F21717] border border-white/10 group-hover:border-[#F21717] flex items-center justify-center text-[#A3A3A3] group-hover:text-white transition-all shrink-0">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : loading ? (
          <div className="py-20 text-center text-[#A3A3A3]">
            <Loader2 className="w-8 h-8 animate-spin text-[#F21717] mx-auto mb-3" />
            <p className="text-xs uppercase tracking-widest font-semibold">Searching Recruiter Database...</p>
          </div>
        ) : athletes.length === 0 ? (
          <Card className="bg-[#111111] border-white/10 p-12 text-center space-y-3">
            <UserCheck className="w-12 h-12 text-[#737373] mx-auto" />
            <h3 className="font-display uppercase text-xl font-bold text-white">No Athletes Match Search</h3>
            <p className="text-xs text-[#A3A3A3]">Try adjusting your position, state, or class year filter.</p>
            <div className="pt-2">
              <Button variant="outline" size="sm" onClick={clearAllFilters}>
                Reset Filters &amp; Choose Another Sport
              </Button>
            </div>
          </Card>
        ) : viewMode === "table" ? (
          /* COMPACT ROSTER TABLE VIEW */
          <Card className="bg-[#111111] border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#171717] text-[#A3A3A3] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Prospect</th>
                    <th className="py-3 px-3">Pos</th>
                    <th className="py-3 px-3">Class</th>
                    <th className="py-3 px-3">Ht / Wt</th>
                    <th className="py-3 px-3">State</th>
                    <th className="py-3 px-3">Level</th>
                    <th className="py-3 px-3">Rating</th>
                    <th className="py-3 px-3">Film</th>
                    <th className="py-3 px-4 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {athletes.map((a) => {
                    const avgRating = getAvgStaffRating(a);
                    const fullName = a.user.name || `${a.user.firstName || ""} ${a.user.lastName || ""}`.trim();
                    return (
                      <tr key={a.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#F21717]/20 border border-[#F21717]/30 flex items-center justify-center font-bold text-white overflow-hidden shrink-0">
                              {a.profilePhoto ? (
                                <img src={a.profilePhoto} alt={fullName} className="w-full h-full object-cover" />
                              ) : (
                                a.user.firstName?.[0] || "A"
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">{fullName}</p>
                              <p className="text-[11px] text-[#A3A3A3] truncate">{a.schoolClub || a.sport || "Prospect"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-bold text-[#F21717]">{a.position || "—"}</td>
                        <td className="py-3 px-3 text-white">{a.graduationYear || "—"}</td>
                        <td className="py-3 px-3 text-[#D4D4D4]">
                          {a.height || a.weight ? `${a.height || "—"} / ${a.weight || "—"}` : "—"}
                        </td>
                        <td className="py-3 px-3 text-[#D4D4D4]">{a.state || a.location || "—"}</td>
                        <td className="py-3 px-3">
                          {a.potentialDivision ? (
                            <span className="px-2 py-0.5 rounded bg-[#F21717]/15 text-[#F21717] border border-[#F21717]/30 text-[10px] font-bold uppercase">
                              {a.potentialDivision.replace(/_/g, " ")}
                            </span>
                          ) : (
                            <span className="text-[#737373]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {avgRating ? (
                            <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {avgRating}
                            </span>
                          ) : (
                            <span className="text-[#737373]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {a.highlightVideoUrl ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                              <Video className="w-3.5 h-3.5" /> Yes
                            </span>
                          ) : (
                            <span className="text-[#737373]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isPublicPreview ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSignInModalSlug(a.slug)}
                              className="h-8 text-[11px] gap-1"
                            >
                              <Lock className="w-3 h-3 text-[#F21717]" /> View
                            </Button>
                          ) : (
                            <Link href={`/athletes/${a.slug}`}>
                              <Button size="sm" variant="outline" className="h-8 text-[11px] hover:border-[#F21717]">
                                View <ArrowRight className="w-3 h-3 ml-1" />
                              </Button>
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          /* CARD GRID VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {athletes.map((a) => {
              const avgRating = getAvgStaffRating(a);
              return (
                <Card key={a.id} hoverEffect className="bg-[#111111] border-white/10 flex flex-col justify-between">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-xl bg-[#F21717]/20 border border-[#F21717]/40 flex items-center justify-center font-display font-black text-white text-xl flex-shrink-0 overflow-hidden">
                        {a.profilePhoto ? (
                          <img src={a.profilePhoto} alt={a.user.name || "Athlete"} className="w-full h-full object-cover" />
                        ) : (
                          a.user.firstName?.[0] || a.user.name?.[0] || "A"
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#F21717]">
                          {a.sport || "ATHLETE"} • {a.position || "PROSPECT"}
                        </span>
                        <h4 className="font-display uppercase text-lg font-bold text-white leading-tight truncate">
                          {a.user.name || `${a.user.firstName} ${a.user.lastName}`}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {a.potentialDivision && (
                            <span className="px-2 py-0.5 rounded bg-[#F21717]/10 text-[#F21717] border border-[#F21717]/20 text-[10px] font-bold uppercase tracking-wider">
                              {a.potentialDivision.replace(/_/g, " ")}
                            </span>
                          )}
                          {avgRating && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {avgRating}
                            </span>
                          )}
                          {a.highlightVideoUrl && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                              <Video className="w-2.5 h-2.5" /> Film
                            </span>
                          )}
                        </div>
                        {a.user.badges && a.user.badges.length > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <Shield className="w-3 h-3 text-emerald-400" />
                            <span className="text-[10px] font-semibold text-emerald-400">Academy Graduate</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-[#A3A3A3] pt-2 border-t border-white/5">
                      {a.schoolClub && (
                        <div className="flex items-center gap-2">
                          <School className="w-3.5 h-3.5 text-[#F21717]" />
                          <span className="truncate">{a.schoolClub}</span>
                        </div>
                      )}
                      {a.graduationYear && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#F21717]" />
                          <span>Class of {a.graduationYear}</span>
                        </div>
                      )}
                      {(a.location || a.state) && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#F21717]" />
                          <span>{a.location || a.state}</span>
                          {a.state && a.location && !a.location.includes(a.state) && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white font-bold">
                              {a.state}
                            </span>
                          )}
                        </div>
                      )}
                      {(a.height || a.weight || a.gpa) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#D4D4D4]">
                          {a.height && <span className="px-2 py-0.5 rounded bg-white/5">{a.height}</span>}
                          {a.weight && <span className="px-2 py-0.5 rounded bg-white/5">{a.weight}</span>}
                          {a.gpa && <span className="px-2 py-0.5 rounded bg-white/5">GPA {a.gpa}</span>}
                        </div>
                      )}
                    </div>

                    {a.collegeOffers && (
                      <div className="p-2.5 rounded-lg bg-[#F21717]/10 border border-[#F21717]/25 space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#F21717] block">
                          College Offers
                        </span>
                        <p className="text-xs text-white font-medium line-clamp-2">
                          {a.collegeOffers}
                        </p>
                      </div>
                    )}

                    {(a.instagramUrl || a.xUrl) && (
                      <div className="flex items-center gap-3 text-[11px] text-[#A3A3A3] pt-1">
                        {a.instagramUrl && (
                          <span className="text-pink-400 font-semibold">📸 Instagram</span>
                        )}
                        {a.xUrl && (
                          <span className="text-sky-400 font-semibold">𝕏 Profile</span>
                        )}
                      </div>
                    )}
                  </CardContent>

                  <div className="p-6 pt-0">
                    {isPublicPreview ? (
                      <button
                        onClick={() => setSignInModalSlug(a.slug)}
                        className="w-full flex items-center justify-center gap-1.5 text-sm py-2 px-3 rounded-lg border border-white/15 hover:border-[#F21717] text-[#A3A3A3] hover:text-white font-semibold transition-colors cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#F21717]" /> View Full Profile
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <Link href={`/athletes/${a.slug}`}>
                        <Button variant="outline" size="sm" className="w-full gap-1.5 hover:border-[#F21717]">
                          View Athlete Profile <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {hasAnyFilter && totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <Button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              variant="outline"
              size="sm"
            >
              Previous Page
            </Button>
            <span className="text-xs text-[#A3A3A3]">
              Page {page} of {totalPages}
            </span>
            <Button
              disabled={page === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              variant="outline"
              size="sm"
            >
              Next Page
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function RecruitSearchPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <div className="py-20 text-center text-[#A3A3A3]">
            <Loader2 className="w-8 h-8 animate-spin text-[#F21717] mx-auto mb-3" />
            <p className="text-xs uppercase tracking-widest font-semibold">Loading Recruiter Database...</p>
          </div>
        </AppShell>
      }
    >
      <RecruitSearchContent />
    </React.Suspense>
  );
}
