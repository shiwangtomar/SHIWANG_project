import type {
  AdminStudentRecord,
  FreelanceFilters,
  FreelanceGig,
  HackathonTeam,
  StudentProfile,
} from '../types/opportunity.ts';

export const HACKATHON_ROLES = [
  'Full Stack Developer',
  'Frontend / UI Engineer',
  'Backend / Cloud Engineer',
  'AI / ML Engineer',
  'Mobile App Developer',
  'UI/UX & Pitch Lead',
  'DevOps & Cybersecurity',
  'DSA / Systems Specialist',
] as const;

export const FREELANCE_CATEGORIES = [
  'Web & Full Stack',
  'AI & Automation',
  'Mobile Apps',
  'UI/UX & Frontend',
  'Backend & APIs',
  'Data & Scraping',
  'DevOps & Cloud',
  'Security & Testing',
] as const;

export function isBasicProfileComplete(profile: Partial<StudentProfile> | null | undefined): boolean {
  if (!profile) return false;
  const name = (profile.displayName || '').trim();
  const phoneDigits = (profile.phone || '').replace(/\D/g, '');
  const college = (profile.college || '').trim();
  const roll = (profile.rollNumber || '').trim();
  const city = (profile.city || '').trim();

  return (
    name.length >= 2 &&
    phoneDigits.length >= 7 &&
    college.length >= 2 &&
    roll.length >= 2 &&
    city.length >= 2
  );
}

export function canJoinTeam(
  team: Pick<HackathonTeam, 'status' | 'maxMembers' | 'members'>,
  currentUserId?: number
): { allowed: boolean; reason?: string } {
  if (currentUserId !== undefined && team.members.some((m) => m.userId === currentUserId)) {
    return { allowed: false, reason: 'Already in team' };
  }
  if (team.members.length >= team.maxMembers) {
    return { allowed: false, reason: 'Team is full' };
  }
  if (team.status !== 'recruiting') {
    return { allowed: false, reason: 'Recruitment closed' };
  }
  return { allowed: true };
}

export function filterFreelanceGigs(
  gigs: FreelanceGig[],
  filters: FreelanceFilters
): FreelanceGig[] {
  const q = (filters.search || '').trim().toLowerCase();

  return gigs.filter((gig) => {
    if (!filters.includeClosed && gig.status === 'closed') {
      return false;
    }
    if (filters.category && filters.category !== 'all' && gig.category !== filters.category) {
      return false;
    }
    if (
      filters.paymentType &&
      filters.paymentType !== 'all' &&
      gig.paymentType !== filters.paymentType
    ) {
      return false;
    }
    if (
      filters.experienceLevel &&
      filters.experienceLevel !== 'all' &&
      gig.experienceLevel !== filters.experienceLevel
    ) {
      return false;
    }
    if (filters.workMode && filters.workMode !== 'all' && gig.workMode !== filters.workMode) {
      return false;
    }
    if (q) {
      const haystack = [
        gig.title,
        gig.clientName,
        gig.clientType,
        gig.category,
        gig.description,
        gig.location,
        gig.budget,
        ...gig.skills,
        ...gig.deliverables,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function studentsToCsv(students: AdminStudentRecord[]): string {
  const headers = [
    'Name',
    'Email',
    'Auth Method',
    'Phone',
    'College',
    'Roll Number',
    'City',
    'B.Tech Year',
    'Semester',
    'Graduation Year',
    'Branch',
    'Skill Level',
    'Profile Status',
    'Interests',
    'Preferred Types',
    'Bio',
    'GitHub URL',
    'LinkedIn URL',
    'Bookmarks',
    'Teams',
    'Quizzes Taken',
    'Quiz XP',
    'Roadmap Steps',
    'Role',
    'Last Login',
    'Registered At',
  ];

  const rows = students.map((s) =>
    [
      s.displayName || '',
      s.email || '',
      s.authProvider === 'google' ? 'Google' : 'Email',
      s.phone || '',
      s.college || '',
      s.rollNumber || '',
      s.city || '',
      s.btechYear ?? '',
      s.semester ?? '',
      s.graduationYear ?? '',
      s.branch || '',
      s.skillLevel || '',
      s.profileComplete ? 'Complete' : 'Incomplete',
      (s.interests || []).join('; '),
      (s.preferredTypes || []).join('; '),
      s.bio || '',
      s.githubUrl || '',
      s.linkedinUrl || '',
      s.bookmarksCount ?? 0,
      s.teamsCount ?? 0,
      s.quizzesTaken ?? 0,
      s.quizXp ?? 0,
      s.roadmapStepsDone ?? 0,
      s.role,
      s.lastLoginAt ? new Date(s.lastLoginAt).toISOString().slice(0, 10) : '',
      s.createdAt ? new Date(s.createdAt).toISOString().slice(0, 10) : '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
