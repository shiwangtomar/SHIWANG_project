import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDedupeHash,
  buildIcsCalendarEvent,
  computeOpportunityStatus,
  filterOpportunities,
  getPersonalizedRecommendations,
  isConfirmedFreeCertificate,
  sanitizeExternalUrl,
} from './opportunityLogic.ts';
import { isSafeExternalUrl } from './urlGuard.ts';
import type { Opportunity, StudentProfile } from '../types/opportunity.ts';

function makeOpp(overrides: Partial<Opportunity>): Opportunity {
  return {
    id: 1,
    type: 'certification',
    title: 'Sample Course',
    provider: 'Sample Org',
    category: 'Artificial Intelligence and Machine Learning',
    description: 'Hands-on AI and Python engineering course.',
    skills: ['Python', 'Machine Learning'],
    difficulty: 'Beginner',
    duration: '12 hours',
    isFreeLearning: true,
    certificateType: 'Free Certificate',
    certificateAvailable: true,
    mode: 'Online',
    location: 'Online',
    region: 'Global',
    startDate: null,
    deadline: '2027-01-15T18:30:00.000Z',
    timezone: 'IST (UTC+5:30)',
    eligibility: 'B.Tech CSE Students',
    participationType: 'Individual',
    teamSize: '1',
    themes: [],
    prizePool: null,
    fee: 'Free',
    sourcePlatform: 'Official',
    registrationUrl: 'https://example.org/course',
    sourceUrl: 'https://example.org/course',
    dedupeHash: 'sample-1',
    status: 'open',
    verificationStatus: 'demo',
    isDemo: true,
    linkStatus: 'unchecked',
    linkHttpCode: null,
    lastVerifiedAt: '2026-12-01T00:00:00.000Z',
    clickCount: 0,
    bookmarkCount: 0,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

test('isConfirmedFreeCertificate enforces strict truthfulness', () => {
  assert.equal(
    isConfirmedFreeCertificate({ certificateAvailable: true, certificateType: 'Free Certificate' }),
    true
  );
  assert.equal(
    isConfirmedFreeCertificate({ certificateAvailable: true, certificateType: 'Audit Free / Paid Cert' }),
    false
  );
  assert.equal(
    isConfirmedFreeCertificate({ certificateAvailable: true, certificateType: 'Paid Certificate' }),
    false
  );
  assert.equal(
    isConfirmedFreeCertificate({ certificateAvailable: false, certificateType: 'Free Certificate' }),
    false
  );
});

test('computeOpportunityStatus classifies expired, closing_soon, and open accurately', () => {
  const now = new Date('2026-12-10T10:00:00.000Z');
  assert.equal(computeOpportunityStatus('2026-12-09T10:00:00.000Z', null, now), 'expired');
  assert.equal(computeOpportunityStatus('2026-12-14T10:00:00.000Z', null, now), 'closing_soon');
  assert.equal(computeOpportunityStatus('2027-02-01T10:00:00.000Z', null, now), 'open');
  assert.equal(computeOpportunityStatus(null, null, now), 'open');
});

test('buildDedupeHash normalizes trailing slashes, www, and casing', () => {
  const h1 = buildDedupeHash('CS50P: Python!', 'HarvardX', 'https://www.edx.org/learn/python/');
  const h2 = buildDedupeHash('cs50p python', 'HarvardX', 'https://edx.org/learn/python');
  assert.equal(h1, h2);
});

test('personalization ranks AIML beginner opportunities highest for Year 2 CSE AIML student', () => {
  const profile: Pick<
    StudentProfile,
    'btechYear' | 'branch' | 'skillLevel' | 'interests' | 'preferredTypes'
  > = {
    btechYear: 2,
    branch: 'CSE (AI & ML)',
    skillLevel: 'Beginner',
    interests: ['AI & Machine Learning', 'Python'],
    preferredTypes: ['certification', 'hackathon'],
  };

  const aimlCert = makeOpp({
    id: 1,
    title: 'Intro to Machine Learning & Python',
    category: 'Artificial Intelligence and Machine Learning',
    difficulty: 'Beginner',
  });
  const advBlockchain = makeOpp({
    id: 2,
    type: 'event',
    title: 'Enterprise Solidity Consensus Seminar',
    category: 'Blockchain',
    description: 'Zero-knowledge rollup internals.',
    skills: ['Solidity', 'ZK'],
    difficulty: 'Advanced',
    certificateAvailable: false,
    certificateType: 'No Certificate',
  });

  const ranked = getPersonalizedRecommendations([advBlockchain, aimlCert], profile, 2);
  assert.equal(ranked[0].opportunity.id, 1);
  assert.ok(ranked[0].score > ranked[1].score);
});

test('filterOpportunities excludes paid-cert courses when freeCertificateOnly is true', () => {
  const now = new Date('2026-12-10T10:00:00.000Z');
  const freeCert = makeOpp({
    id: 1,
    certificateType: 'Free Certificate',
    certificateAvailable: true,
  });
  const paidCert = makeOpp({
    id: 2,
    certificateType: 'Audit Free / Paid Cert',
    certificateAvailable: true,
  });

  const result = filterOpportunities(
    [freeCert, paidCert],
    { type: 'certification', freeCertificateOnly: true },
    now
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 1);
});

test('buildIcsCalendarEvent generates valid RFC 5545 VCALENDAR output', () => {
  const ics = buildIcsCalendarEvent(makeOpp({ id: 42, title: 'Smart India Hackathon' }));
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('SUMMARY:Deadline: Smart India Hackathon'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('SSRF and XSS URL guards block unsafe targets and allow valid HTTPS URLs', () => {
  assert.equal(isSafeExternalUrl('https://devfolio.co/hackathons'), true);
  assert.equal(isSafeExternalUrl('http://127.0.0.1:3000/api'), false);
  assert.equal(isSafeExternalUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeExternalUrl('http://localhost/admin'), false);
  assert.equal(isSafeExternalUrl('http://10.0.0.5/internal'), false);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '#');
  assert.equal(sanitizeExternalUrl('https://unstop.com/hackathons'), 'https://unstop.com/hackathons');
});

test('studyMaterialLogic sorts highest rated first and updates ratings accurately', async () => {
  const { computeUpdatedRating, filterAndSortStudyMaterials } = await import('./studyMaterialLogic.ts');

  const updatedFirst = computeUpdatedRating(45, 10, 5, null);
  assert.equal(updatedFirst.ratingCount, 11);
  assert.equal(updatedFirst.ratingSum, 50);
  assert.equal(updatedFirst.averageRating, 4.5);

  const updatedChange = computeUpdatedRating(50, 11, 4, 5);
  assert.equal(updatedChange.ratingCount, 11);
  assert.equal(updatedChange.ratingSum, 49);

  const materials = [
    {
      id: 1,
      title: 'OSTEP Operating Systems',
      author: 'UW-Madison',
      subject: 'Operating Systems',
      format: 'Open Textbook (PDF/Web)',
      semesterTag: 'Sem 5–6',
      difficulty: 'Intermediate' as const,
      description: 'Virtualization, concurrency, persistence.',
      topics: ['OS', 'Concurrency'],
      ratingSum: 490,
      ratingCount: 100,
      averageRating: 4.9,
      resourceUrl: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
      sourcePlatform: 'UW-Madison',
      isFree: true,
      isDemo: true,
      slug: 'ostep',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 2,
      title: 'Networking Principles',
      author: 'Olivier Bonaventure',
      subject: 'Computer Networks',
      format: 'Open Textbook (PDF/Web)',
      semesterTag: 'Sem 5–6',
      difficulty: 'Beginner' as const,
      description: 'TCP/IP and routing protocols.',
      topics: ['TCP', 'DNS'],
      ratingSum: 450,
      ratingCount: 100,
      averageRating: 4.5,
      resourceUrl: 'https://www.computer-networking.info/',
      sourcePlatform: 'Open Book',
      isFree: true,
      isDemo: true,
      slug: 'networking',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const sorted = filterAndSortStudyMaterials(materials, { sortBy: 'highest_rated' });
  assert.equal(sorted[0].id, 1);

  const osOnly = filterAndSortStudyMaterials(materials, { subject: 'Operating Systems' });
  assert.equal(osOnly.length, 1);
  assert.equal(osOnly[0].id, 1);
});

test('authCrypto hashes passwords securely and signs/verifies session tokens', async () => {
  const { hashPassword, verifyPassword, signSessionToken, verifySessionToken } = await import(
    './authCrypto.ts'
  );

  const hashed = hashPassword('Str0ngPass!2026');
  assert.ok(hashed.includes(':'));
  assert.equal(verifyPassword('Str0ngPass!2026', hashed), true);
  assert.equal(verifyPassword('wrong-pass', hashed), false);

  const token = signSessionToken('local_123', 'student@btech.edu');
  const verified = verifySessionToken(token);
  assert.equal(verified?.uid, 'local_123');
  assert.equal(verified?.email, 'student@btech.edu');
  assert.equal(verifySessionToken(token + 'tampered'), null);
});

test('communityLogic validates basic profile details, team join rules, freelance filters, and safe CSV export', async () => {
  const { isBasicProfileComplete, canJoinTeam, filterFreelanceGigs, studentsToCsv } = await import(
    './communityLogic.ts'
  );

  assert.equal(
    isBasicProfileComplete({
      displayName: 'Ananya Verma',
      phone: '+91 9876543210',
      college: 'IIIT Allahabad',
      rollNumber: 'IIT2024042',
      city: 'Prayagraj',
    }),
    true
  );
  assert.equal(
    isBasicProfileComplete({
      displayName: 'Ananya Verma',
      phone: '123',
      college: '',
      rollNumber: '',
      city: '',
    }),
    false
  );

  const openTeam = {
    status: 'recruiting' as const,
    maxMembers: 4,
    members: [
      {
        id: 1,
        userId: 10,
        displayName: 'Lead',
        college: 'NIT Trichy',
        branch: 'CSE',
        btechYear: 3,
        skillLevel: 'Intermediate',
        githubUrl: null,
        linkedinUrl: null,
        memberRole: 'Full Stack Developer',
        isLeader: true,
        joinedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
  };
  assert.equal(canJoinTeam(openTeam, 10).allowed, false);
  assert.equal(canJoinTeam(openTeam, 22).allowed, true);
  assert.equal(canJoinTeam({ ...openTeam, maxMembers: 1 }, 22).allowed, false);
  assert.equal(canJoinTeam({ ...openTeam, status: 'closed' }, 22).allowed, false);

  const gigs = [
    {
      id: 1,
      title: 'React + Tailwind Dashboard Sprint',
      clientName: 'FinPulse Labs',
      clientType: 'SaaS Startup',
      category: 'Web & Full Stack',
      description: 'Build responsive analytics pages.',
      deliverables: ['Responsive UI', 'API integration'],
      skills: ['React', 'TypeScript', 'Tailwind CSS'],
      budget: '₹22,000 Fixed',
      paymentType: 'Fixed Price' as const,
      duration: '3 weeks',
      weeklyHours: '12 hrs/week',
      workMode: 'Remote' as const,
      location: 'Remote (India)',
      experienceLevel: 'Intermediate' as const,
      deadline: '2027-01-20T00:00:00.000Z',
      applyUrl: 'https://example.org/apply/1',
      contactEmail: 'founders@example.org',
      status: 'open' as const,
      isDemo: true,
      slug: 'react-dashboard',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 2,
      title: 'Python FastAPI Scraper Pipeline',
      clientName: 'AgroMetric',
      clientType: 'AgriTech Startup',
      category: 'Data & Scraping',
      description: 'Scheduled data pipeline.',
      deliverables: ['Python scripts'],
      skills: ['Python', 'FastAPI'],
      budget: '₹700 / hour',
      paymentType: 'Hourly' as const,
      duration: '2 weeks',
      weeklyHours: '10 hrs/week',
      workMode: 'Remote' as const,
      location: 'Remote (Bengaluru)',
      experienceLevel: 'Beginner' as const,
      deadline: null,
      applyUrl: 'https://example.org/apply/2',
      contactEmail: null,
      status: 'open' as const,
      isDemo: true,
      slug: 'python-scraper',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ];
  assert.equal(filterFreelanceGigs(gigs, { category: 'Web & Full Stack' }).length, 1);
  assert.equal(filterFreelanceGigs(gigs, { paymentType: 'Hourly', search: 'FastAPI' }).length, 1);

  const csv = studentsToCsv([
    {
      id: 1,
      displayName: '=CMD() Student',
      email: 'student@college.edu',
      phone: '+91 9876543210',
      college: 'DTU, Delhi',
      rollNumber: '2K24/CO/101',
      city: 'New Delhi',
      btechYear: 3,
      semester: 5,
      branch: 'CSE (Core)',
      skillLevel: 'Intermediate',
      interests: ['AI', 'Web'],
      githubUrl: 'https://github.com/student',
      linkedinUrl: '',
      bio: '',
      role: 'student',
      createdAt: '2026-12-10T00:00:00.000Z',
    },
  ]);
  assert.ok(csv.includes("'=CMD() Student"));
  assert.ok(csv.includes('"DTU, Delhi"'));
  assert.ok(csv.includes("'+91 9876543210"));
  assert.ok(csv.includes('Auth Method'));
});

test('hardened urlGuard blocks obfuscated IPs, credentials, .localhost, and unsafe redirects', async () => {
  const { isSafeExternalUrl: checkUrl, resolveSafeRedirectUrl } = await import('./urlGuard.ts');
  assert.equal(checkUrl('http://2130706433/admin'), false);
  assert.equal(checkUrl('http://0x7f000001/'), false);
  assert.equal(checkUrl('http://0177.0.0.1/'), false);
  assert.equal(checkUrl('http://foo.localhost/secret'), false);
  assert.equal(checkUrl('https://user:pass@example.com/'), false);
  assert.equal(checkUrl('http://[::ffff:7f00:1]/'), false);
  assert.equal(checkUrl('https://codeforces.com/contests/2000'), true);
  assert.equal(
    resolveSafeRedirectUrl('https://devfolio.co/a', '/b'),
    'https://devfolio.co/b'
  );
  assert.equal(
    resolveSafeRedirectUrl('https://devfolio.co/a', 'http://169.254.169.254/latest/meta-data/'),
    null
  );
});

test('learningHubData enforces certificate truthfulness, server-side quiz grading, and roadmap math', async () => {
  const {
    CSE_ROADMAPS,
    computeRoadmapProgress,
    gradeQuizSubmission,
    isValidRoadmapStep,
    normalizeCertificatePolicy,
  } = await import('./learningHubData.ts');

  // Coursera should never be labeled Free Certificate automatically
  const courseraPolicy = normalizeCertificatePolicy('Coursera', 'ML Specialization', 'Free Certificate', true);
  assert.equal(courseraPolicy.certificateType, 'Audit Free / Paid Cert');

  // freeCodeCamp confirmed free cert stays Free Certificate
  const fccPolicy = normalizeCertificatePolicy('freeCodeCamp', 'Responsive Web', 'Free Certificate', true);
  assert.equal(fccPolicy.certificateType, 'Free Certificate');
  assert.equal(fccPolicy.certificateAvailable, true);

  // No Certificate forces certificateAvailable to false
  const noCert = normalizeCertificatePolicy('Codeforces', 'Round 999', 'No Certificate', true);
  assert.equal(noCert.certificateAvailable, false);

  // Server-authoritative quiz grading (perfect 10/10 gets 200 + 25 bonus = 225 XP)
  const dsaTrack = (await import('./learningHubData.ts')).CSE_QUIZZES.find(
    (q) => q.slug === 'dsa-algorithms'
  );
  assert.ok(dsaTrack);
  const perfectQuizAnswers: Record<string, number> = {};
  for (const q of dsaTrack.questions) {
    perfectQuizAnswers[q.id] = q.correctIndex;
  }
  const perfectReport = gradeQuizSubmission('dsa-algorithms', perfectQuizAnswers);
  assert.ok(perfectReport);
  assert.equal(perfectReport.score, dsaTrack.questions.length);
  assert.equal(perfectReport.accuracyPercent, 100);
  assert.equal(perfectReport.xpEarned, dsaTrack.questions.length * 20 + 25);

  const partialReport = gradeQuizSubmission('dsa-algorithms', {
    'dsa-q1': 0,
    'dsa-q2': 0,
  });
  assert.ok(partialReport);
  assert.equal(partialReport.score, 1);
  assert.equal(partialReport.xpEarned, 20);
  assert.equal(gradeQuizSubmission('nonexistent-topic', {}), null);

  // Roadmap validation & progress math
  const dsaMap = CSE_ROADMAPS[0];
  assert.equal(isValidRoadmapStep(dsaMap.slug, dsaMap.steps[0].id), true);
  assert.equal(isValidRoadmapStep(dsaMap.slug, 'fake-step'), false);
  const progress = computeRoadmapProgress(dsaMap, [dsaMap.steps[0].id, dsaMap.steps[1].id, dsaMap.steps[2].id]);
  assert.equal(progress.completedCount, 3);
  assert.equal(progress.percent, 50);
});

test('typingGameLogic calculates WPM, accuracy, boss crit damage, ghost progress, and server XP accurately', async () => {
  const {
    computeTypingMetrics,
    computeBossDamage,
    evaluateGhostProgress,
    calculateTypingXp,
    isValidTypingMode,
    pickCodeRainWord,
  } = await import('./typingGameLogic.ts');

  // 300 correct chars in 60 seconds = 60 WPM, 100% accuracy
  const m1 = computeTypingMetrics(300, 0, 60000);
  assert.equal(m1.netWpm, 60);
  assert.equal(m1.grossWpm, 60);
  assert.equal(m1.accuracyPercent, 100);

  // 250 correct, 50 incorrect in 60s = 50 net WPM, 60 gross WPM, 83% accuracy
  const m2 = computeTypingMetrics(250, 50, 60000);
  assert.equal(m2.netWpm, 50);
  assert.equal(m2.grossWpm, 60);
  assert.equal(m2.accuracyPercent, 83);

  // Anti-spike floor at 1s and cap at 240 WPM
  const m3 = computeTypingMetrics(5000, 0, 100);
  assert.equal(m3.netWpm, 240);

  // Boss damage crits when accuracy >= 96% and combo >= 2
  const critHit = computeBossDamage({ promptLength: 40, accuracyPercent: 98, comboStreak: 3, wpm: 70 });
  const normalHit = computeBossDamage({ promptLength: 40, accuracyPercent: 86, comboStreak: 1, wpm: 45 });
  assert.equal(critHit.isCritical, true);
  assert.equal(normalHit.isCritical, false);
  assert.ok(critHit.damage > normalHit.damage);

  // Ghost racer pacing: 60 WPM = 5 chars/sec -> after 10s = 50 chars out of 200 = 25%
  assert.equal(evaluateGhostProgress(60, 10000, 200), 25);
  assert.equal(evaluateGhostProgress(60, 100000, 200), 100);

  // Server-authoritative XP calculation & mode guard
  assert.equal(isValidTypingMode('code-rain'), true);
  assert.equal(isValidTypingMode('hacked-mode'), false);
  const xpZero = calculateTypingXp({
    mode: 'speed-sprint',
    wpm: 2,
    accuracyPercent: 100,
    wordsTyped: 1,
    maxCombo: 0,
    outcome: 'completed',
  });
  assert.equal(xpZero, 0);

  const xpWin = calculateTypingXp({
    mode: 'boss-rush',
    wpm: 72,
    accuracyPercent: 97,
    wordsTyped: 48,
    maxCombo: 20,
    outcome: 'victory',
  });
  assert.ok(xpWin >= 80 && xpWin <= 180);

  // Word picker avoids already active words
  const picked = pickCodeRainWord(2, new Set(['async', 'mutex']));
  assert.ok(picked.text.length >= 2);
  assert.equal(picked.kind, 'normal');
});

test('interviewPrepData and careerToolsLogic grade aptitude mocks, parse voice commands, and enforce 1-hour meet expiry', async () => {
  const { APTITUDE_MOCK_TESTS, gradeAptitudeMockTest } = await import('./interviewPrepData.ts');
  const {
    parseVoiceNavigationCommand,
    computeMeetRoomRemaining,
    formatContestCountdown,
    buildContestAlertIcs,
    sanitizeResumeText,
  } = await import('./careerToolsLogic.ts');

  // Server-authoritative aptitude grading
  const quant = APTITUDE_MOCK_TESTS[0];
  const perfectAnswers: Record<string, number> = {};
  for (const q of quant.questions) {
    perfectAnswers[q.id] = q.correctIndex;
  }
  const report = gradeAptitudeMockTest(quant.slug, perfectAnswers);
  assert.ok(report);
  assert.equal(report.score, quant.questions.length);
  assert.equal(report.accuracyPercent, 100);
  assert.equal(report.xpEarned, quant.questions.length * 20 + 30);
  assert.equal(gradeAptitudeMockTest('unknown-mock', {}), null);

  // Voice navigation command parsing
  assert.equal(parseVoiceNavigationCommand('open resume analyzer')?.tab, 'resume');
  assert.equal(parseVoiceNavigationCommand('create a google meet link')?.tab, 'meet');
  assert.equal(parseVoiceNavigationCommand('show codeforces contests')?.tab, 'contests');
  assert.equal(parseVoiceNavigationCommand('start aptitude mock test')?.tab, 'interview-prep');
  assert.equal(parseVoiceNavigationCommand('open online interview opportunities')?.tab, 'interviews');
  assert.equal(parseVoiceNavigationCommand('explain binary search'), null);

  // 1-hour free Meet countdown & expiry enforcement
  const now = 1_700_000_000_000;
  const activeMeet = computeMeetRoomRemaining(new Date(now + 35 * 60 * 1000), false, now);
  assert.equal(activeMeet.isExpired, false);
  assert.equal(activeMeet.formattedCountdown, '35:00');
  const expiredMeet = computeMeetRoomRemaining(new Date(now - 1000), false, now);
  assert.equal(expiredMeet.isExpired, true);
  assert.equal(expiredMeet.remainingSeconds, 0);
  const endedMeet = computeMeetRoomRemaining(new Date(now + 50 * 60 * 1000), true, now);
  assert.equal(endedMeet.isExpired, true);

  // Contest countdown & ICS calendar alert
  const upcoming = formatContestCountdown(
    new Date(now + 90 * 60 * 1000).toISOString(),
    new Date(now + 210 * 60 * 1000).toISOString(),
    now
  );
  assert.equal(upcoming.status, 'upcoming');
  assert.ok(upcoming.label.includes('1h 30m'));
  const ics = buildContestAlertIcs({
    name: 'Codeforces Round 1010',
    platform: 'Codeforces',
    url: 'https://codeforces.com/contests',
    startTime: new Date(now + 3600000).toISOString(),
    endTime: new Date(now + 10800000).toISOString(),
    remindMinutesBefore: 30,
  });
  assert.ok(ics.includes('BEGIN:VALARM') && ics.includes('TRIGGER:-PT30M'));

  // Resume sanitizer strips null/control chars
  assert.equal(sanitizeResumeText('Hello\u0000World\x07!'), 'HelloWorld !');

  // PDF resume upload validation helpers
  const {
    detectResumeFileKind,
    extractBase64FromDataUrl,
    isValidPdfBase64,
    estimateBase64ByteLength,
    formatFileSizeKb,
  } = await import('./careerToolsLogic.ts');

  assert.equal(detectResumeFileKind('Aarav_Resume.PDF', 'application/pdf'), 'pdf');
  assert.equal(detectResumeFileKind('resume.pdf', ''), 'pdf');
  assert.equal(detectResumeFileKind('cv.tex', ''), 'text');
  assert.equal(detectResumeFileKind('notes.md', 'text/markdown'), 'text');
  assert.equal(detectResumeFileKind('photo.png', 'image/png'), 'unsupported');

  const samplePdfBase64 = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF').toString('base64');
  assert.equal(
    extractBase64FromDataUrl(`data:application/pdf;base64,${samplePdfBase64}`),
    samplePdfBase64
  );
  assert.equal(isValidPdfBase64(samplePdfBase64), true);
  assert.equal(isValidPdfBase64(Buffer.from('not-a-pdf-file-contents-at-all-here-1234567890').toString('base64')), false);
  assert.ok(estimateBase64ByteLength(samplePdfBase64) > 30);
  assert.equal(formatFileSizeKb(2048), '2 KB');
  assert.equal(formatFileSizeKb(1572864), '1.5 MB');
});

test('studentPerksData calculates claim totals, filters playbooks, sanitizes Reddit URLs, and parses voice nav', async () => {
  const {
    STUDENT_PERK_PLAYBOOKS,
    calculateStudentPerksSummary,
    filterStudentPerks,
    sanitizeRedditPermalink,
    buildRedditSearchQuery,
  } = await import('./studentPerksData.ts');
  const { parseVoiceNavigationCommand } = await import('./careerToolsLogic.ts');

  assert.ok(STUDENT_PERK_PLAYBOOKS.length >= 8);
  const summary = calculateStudentPerksSummary(STUDENT_PERK_PLAYBOOKS, [
    'github-student-developer-pack',
    'azure-for-students-100',
  ]);
  assert.equal(summary.claimedCount, 2);
  assert.equal(summary.claimedValueUsd, 2100);
  assert.ok(summary.totalEstimatedValueUsd >= 4000);
  assert.ok(summary.noCardCount >= 5);

  const noCardAi = filterStudentPerks(STUDENT_PERK_PLAYBOOKS, {
    category: 'ai-models',
    noCardOnly: true,
  });
  assert.ok(noCardAi.length >= 2);
  assert.ok(noCardAi.every((p) => p.category === 'ai-models' && !p.creditCardRequired));

  assert.equal(
    sanitizeRedditPermalink('/r/Btechtards/comments/abc/guide'),
    'https://www.reddit.com/r/Btechtards/comments/abc/guide'
  );
  assert.equal(
    sanitizeRedditPermalink('javascript:alert(1)'),
    'https://www.reddit.com/r/Btechtards/'
  );
  assert.equal(
    sanitizeRedditPermalink('https://evil.example.com/r/fake'),
    'https://www.reddit.com/r/Btechtards/'
  );

  assert.ok(buildRedditSearchQuery('Cursor Pro').includes('student discount'));
  assert.equal(parseVoiceNavigationCommand('open student perks')?.tab, 'student-perks');
});

test('expanded interview prep bank, practice problems, cheat sheets, guides, and quizzes satisfy data integrity invariants', async () => {
  const {
    APTITUDE_MOCK_TESTS,
    INTERVIEW_READY_QUESTIONS,
    INTERVIEW_PRACTICE_PROBLEMS,
    INTERVIEW_CHEAT_SHEETS,
    INTERVIEW_STUDY_GUIDES,
  } = await import('./interviewPrepData.ts');
  const { CSE_QUIZZES } = await import('./learningHubData.ts');

  // 1. Aptitude mock tests
  assert.ok(APTITUDE_MOCK_TESTS.length >= 6);
  const aptSlugs = new Set<string>();
  const aptQIds = new Set<string>();
  let totalAptQs = 0;
  for (const mock of APTITUDE_MOCK_TESTS) {
    assert.ok(!aptSlugs.has(mock.slug), `Duplicate aptitude slug: ${mock.slug}`);
    aptSlugs.add(mock.slug);
    assert.ok(mock.questions.length >= 10);
    for (const q of mock.questions) {
      assert.ok(!aptQIds.has(q.id), `Duplicate aptitude q id: ${q.id}`);
      aptQIds.add(q.id);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4, `Non-distinct options on ${q.id}`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      assert.ok(q.explanation.trim().length > 10);
      totalAptQs += 1;
    }
  }
  assert.ok(totalAptQs >= 60);

  // 2. Interview-ready Q&As
  assert.ok(INTERVIEW_READY_QUESTIONS.length >= 36);
  const iqIds = new Set(INTERVIEW_READY_QUESTIONS.map((q) => q.id));
  assert.equal(iqIds.size, INTERVIEW_READY_QUESTIONS.length);
  const iqCategories = new Set(INTERVIEW_READY_QUESTIONS.map((q) => q.category));
  assert.equal(iqCategories.size, 5);

  // 3. Hands-on coding & SQL practice problems
  assert.ok(INTERVIEW_PRACTICE_PROBLEMS.length >= 20);
  const ppIds = new Set(INTERVIEW_PRACTICE_PROBLEMS.map((p) => p.id));
  assert.equal(ppIds.size, INTERVIEW_PRACTICE_PROBLEMS.length);
  for (const p of INTERVIEW_PRACTICE_PROBLEMS) {
    assert.ok(p.hint.trim().length > 10);
    assert.ok(p.solutionCode.trim().length > 20);
    assert.ok(p.practiceUrl.startsWith('https://'));
  }

  // 4. Built-in cheat sheets & external study guides
  assert.ok(INTERVIEW_CHEAT_SHEETS.length >= 6);
  assert.ok(INTERVIEW_STUDY_GUIDES.length >= 16);
  assert.ok(INTERVIEW_STUDY_GUIDES.every((g) => g.url.startsWith('https://')));

  // 5. Practice quizzes
  assert.ok(CSE_QUIZZES.length >= 8);
  let totalQuizQs = 0;
  const quizQIds = new Set<string>();
  for (const track of CSE_QUIZZES) {
    assert.ok(track.questions.length >= 10);
    for (const q of track.questions) {
      assert.ok(!quizQIds.has(q.id), `Duplicate quiz q id: ${q.id}`);
      quizQIds.add(q.id);
      assert.equal(q.options.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      totalQuizQs += 1;
    }
  }
  assert.ok(totalQuizQs >= 80);
});

test('featureSlidesData exposes multi-photo albums for every feature with existing local assets and wrap/swipe math', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    FEATURE_PHOTO_ALBUMS,
    DASHBOARD_FEATURE_SLIDES,
    UTSARANG_PHOTOS,
    wrapSlideIndex,
    evaluateSwipeAction,
  } = await import('./featureSlidesData.ts');

  // Verify every image file referenced in UTSARANG_PHOTOS exists on disk
  for (const [key, relUrl] of Object.entries(UTSARANG_PHOTOS)) {
    const absPath = path.join(process.cwd(), relUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing image asset for ${key}: ${absPath}`);
  }

  // Every feature album must have >= 3 distinct photos
  const albumKeys = Object.keys(FEATURE_PHOTO_ALBUMS) as Array<keyof typeof FEATURE_PHOTO_ALBUMS>;
  assert.ok(albumKeys.length >= 18);
  for (const key of albumKeys) {
    const album = FEATURE_PHOTO_ALBUMS[key];
    assert.ok(album.length >= 3, `Album ${key} has fewer than 3 slides`);
    const uniqueUrls = new Set(album.map((s) => s.imageUrl));
    assert.equal(uniqueUrls.size, album.length, `Album ${key} should have distinct photos per slide`);
  }

  // Dashboard showcase carousel must expose 10 feature cards, each with >= 3 slides
  assert.equal(DASHBOARD_FEATURE_SLIDES.length, 10);
  for (const card of DASHBOARD_FEATURE_SLIDES) {
    assert.ok(card.slides.length >= 3);
  }

  // Slide index wrapping and swipe gesture thresholds
  assert.equal(wrapSlideIndex(0, 1, 3), 1);
  assert.equal(wrapSlideIndex(2, 1, 3), 0);
  assert.equal(wrapSlideIndex(0, -1, 3), 2);
  assert.equal(wrapSlideIndex(1, 0, 0), 0);
  assert.equal(evaluateSwipeAction(-55, 40), 'next');
  assert.equal(evaluateSwipeAction(55, 40), 'prev');
  assert.equal(evaluateSwipeAction(-18, 40), 'none');
});

test('Siri and Gemini assistant helpers parse workspace actions, sanitize speech text, and build stateless interaction steps', async () => {
  const {
    parseSiriWorkspaceAction,
    stripSpeechMarkdown,
    buildAssistantInteractionInput,
  } = await import('./careerToolsLogic.ts');

  assert.equal(parseSiriWorkspaceAction('Switch to dark mode')?.uiAction, 'set_dark');
  assert.equal(parseSiriWorkspaceAction('Turn on light theme')?.uiAction, 'set_light');
  assert.equal(parseSiriWorkspaceAction('Toggle theme')?.uiAction, 'toggle_theme');

  const navAction = parseSiriWorkspaceAction('Pull up Coding Contests');
  assert.equal(navAction?.navigateTab, 'contests');
  assert.equal(navAction?.uiAction, null);

  const searchAction = parseSiriWorkspaceAction('Find React internships');
  assert.equal(searchAction?.uiAction, 'search');
  assert.equal(searchAction?.actionQuery, 'React internships');
  assert.equal(searchAction?.navigateTab, 'home');

  // Conversational questions should flow directly to Gemini instead of getting hijacked
  assert.equal(parseSiriWorkspaceAction('Explain Dijkstra vs BFS simply'), null);
  assert.equal(parseSiriWorkspaceAction('What is a deadlock in OS?'), null);

  // Markdown cleanup for Siri SpeechSynthesis readout
  const cleanSpoken = stripSpeechMarkdown(
    '**BFS** uses a `Queue`. ```ts\nconst x = 1;\n```\n- Fast shortest path'
  );
  assert.equal(cleanSpoken.includes('**'), false);
  assert.equal(cleanSpoken.includes('`'), false);
  assert.ok(cleanSpoken.includes('BFS uses a Queue.'));
  assert.ok(cleanSpoken.includes('Code snippet shown on screen.'));

  // Stateless Interactions API input steps builder
  const steps = buildAssistantInteractionInput({
    message: 'Give me an example',
    history: [
      { role: 'user', text: 'What is BFS?' },
      { role: 'assistant', text: 'Breadth-First Search visits nodes level by level.' },
    ],
    audioBase64: 'ZmFrZUF1ZGlv',
    audioMimeType: 'audio/webm',
  });
  assert.equal(steps.length, 3);
  assert.equal(steps[0].type, 'user_input');
  assert.equal(steps[1].type, 'model_output');
  assert.equal(steps[2].type, 'user_input');
  assert.equal(steps[2].content[0].type, 'audio');
  assert.equal(steps[2].content[1].type, 'text');
});

test('aiStudioLogic enforces unlimited ask/build access, native output limits, provider consoles, and conversational build parsing', async () => {
  const {
    AI_STUDIO_BUILD_OUTPUT_TOKEN_LIMIT,
    AI_STUDIO_OUTPUT_TOKEN_LIMIT,
    GEMINI_CONTEXT_TOKEN_LIMIT,
    PROVIDER_KEY_CONSOLES,
    UNLIMITED_STUDIO_TOKENS,
    UTSARANG_LLM_MODELS,
    formatContextWindowLabel,
    formatOpenAiFriendlyError,
    getLlmModelSpec,
    getModelTokenCost,
    hasSufficientTokens,
    isOpenAiCreditsError,
    resolveOpenAiCandidateModels,
    resolveUpstreamModelId,
    usesMaxCompletionTokens,
    usesOpenAiResponsesApi,
    extractMiniAppHtml,
    parseBuildAssistantResponse,
  } = await import('./aiStudioLogic.ts');
  const { parseVoiceNavigationCommand } = await import('./careerToolsLogic.ts');

  assert.equal(UNLIMITED_STUDIO_TOKENS, true);
  assert.equal(GEMINI_CONTEXT_TOKEN_LIMIT, 1_000_000);
  assert.equal(AI_STUDIO_OUTPUT_TOKEN_LIMIT, 65_536);
  assert.equal(AI_STUDIO_BUILD_OUTPUT_TOKEN_LIMIT, 65_536);

  const providers = new Set(UTSARANG_LLM_MODELS.map((m) => m.provider));
  assert.ok(providers.has('gemini'));
  assert.ok(providers.has('openai'));
  assert.ok(providers.has('anthropic'));
  assert.ok(providers.has('groq'));
  assert.ok(UTSARANG_LLM_MODELS.length >= 18);
  assert.ok(UTSARANG_LLM_MODELS.every((m) => m.chatTokenCost === 0 && m.appTokenCost === 0));
  assert.equal(getLlmModelSpec('gemini-3.5-flash-lite').buildMaxOutputTokens, 65_536);
  assert.equal(getLlmModelSpec('claude-3-5-haiku-latest').buildMaxOutputTokens, 8_192);
  assert.equal(getLlmModelSpec('utsarang-model').provider, 'openai');
  assert.equal(getLlmModelSpec('utsarang-model').label, 'UTSARANG Model');
  assert.equal(resolveUpstreamModelId('utsarang-model'), 'gpt-6.3-astra');
  assert.deepEqual(resolveOpenAiCandidateModels('utsarang-model'), [
    'gpt-6.3-astra',
    'gpt-5.4',
    'gpt-4o',
    'gpt-6-luna',
  ]);
  assert.equal(resolveUpstreamModelId('gpt-4o-mini'), 'gpt-4o-mini');
  for (const chatGptId of [
    'gpt-6.3-astra',
    'gpt-6.2-sol',
    'gpt-6.1-terra',
    'gpt-6-luna',
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini',
    'gpt-5.3-codex',
    'gpt-4.1',
    'gpt-4o',
    'gpt-4o-mini',
  ]) {
    assert.equal(getLlmModelSpec(chatGptId).provider, 'openai', `Expected OpenAI provider for ${chatGptId}`);
  }
  assert.equal(usesMaxCompletionTokens('gpt-6.3-astra'), true);
  assert.equal(usesMaxCompletionTokens('gpt-6.1-terra'), true);
  assert.equal(usesMaxCompletionTokens('gpt-5.4'), true);
  assert.equal(usesMaxCompletionTokens('gpt-4o'), false);
  assert.equal(usesOpenAiResponsesApi('gpt-5.3-codex'), true);
  assert.equal(usesOpenAiResponsesApi('gpt-6.3-astra'), false);
  assert.equal(
    isOpenAiCreditsError(429, 'You have no credits remaining.'),
    true
  );
  assert.ok(
    formatOpenAiFriendlyError('GPT-6.3 Astra', 429, 'You have no credits remaining.').includes(
      'Settings → Secrets'
    )
  );

  assert.equal(PROVIDER_KEY_CONSOLES.length, 3);
  assert.ok(PROVIDER_KEY_CONSOLES.some((c) => c.keysUrl.startsWith('https://console.anthropic.com/settings/keys')));
  assert.ok(PROVIDER_KEY_CONSOLES.some((c) => c.keysUrl.startsWith('https://platform.openai.com/api-keys')));
  assert.ok(PROVIDER_KEY_CONSOLES.some((c) => c.keysUrl.startsWith('https://console.groq.com/keys')));
  assert.equal(formatContextWindowLabel(1_000_000), '1M ctx');
  assert.equal(formatContextWindowLabel(200_000), '200K ctx');

  assert.equal(getLlmModelSpec('gpt-4o').provider, 'openai');
  assert.equal(getLlmModelSpec('claude-3-7-sonnet-latest').provider, 'anthropic');
  assert.equal(getLlmModelSpec('deepseek-r1-distill-llama-70b').provider, 'groq');
  assert.equal(getModelTokenCost('gemini-3.5-flash-lite', 'chat'), 0);
  assert.equal(getModelTokenCost('gemini-4-hydrogen', 'app'), 0);

  assert.equal(hasSufficientTokens(0, 0), true);
  assert.equal(hasSufficientTokens(0, 10), false);

  const fenced =
    'Built Neon Snake! Use Arrow keys or the on-screen D-pad to steer.\n```html\n<!DOCTYPE html><html><body><h1>Hi</h1></body></html>\n```';
  const parsed = parseBuildAssistantResponse(fenced);
  assert.equal(
    parsed.assistantNote,
    'Built Neon Snake! Use Arrow keys or the on-screen D-pad to steer.'
  );
  assert.ok(parsed.htmlCode.startsWith('<!DOCTYPE html>'));
  assert.ok(parsed.htmlCode.includes('<h1>Hi</h1>'));

  const unclosedFence = '```html\n<!DOCTYPE html><html><body><main>Timer</main></body></html>';
  const extractedUnclosed = extractMiniAppHtml(unclosedFence);
  assert.ok(extractedUnclosed.startsWith('<!DOCTYPE html>'));
  assert.equal(extractedUnclosed.includes('```'), false);

  const fragment = extractMiniAppHtml('<div id="app">Hello</div>');
  assert.ok(fragment.includes('<!DOCTYPE html>'));
  assert.ok(fragment.includes('<div id="app">Hello</div>'));

  assert.equal(parseVoiceNavigationCommand('open ai studio')?.tab, 'ai-studio');
  assert.equal(parseVoiceNavigationCommand('launch chatbot')?.tab, 'ai-studio');

  // 1,000,000 Token Signup Bonus helpers
  const {
    SIGNUP_BONUS_UTSARANG_TOKENS,
    SIGNUP_BONUS_NOTIFICATION_TITLE,
    normalizeTokenDisplayBalance,
    shouldShowSignupBonusModal,
  } = await import('./aiStudioLogic.ts');

  assert.equal(SIGNUP_BONUS_UTSARANG_TOKENS, 1_000_000);
  assert.equal(normalizeTokenDisplayBalance(undefined), 1_000_000);
  assert.equal(normalizeTokenDisplayBalance(1_026_000), 1_000_000);
  assert.equal(normalizeTokenDisplayBalance(1_000_000), 1_000_000);
  assert.equal(normalizeTokenDisplayBalance(1_500_000), 1_500_000);

  const now = 1_750_000_000_000;
  assert.equal(shouldShowSignupBonusModal({ isNewAccount: true, alreadySeen: false }), true);
  assert.equal(shouldShowSignupBonusModal({ isNewAccount: true, alreadySeen: true }), false);
  assert.equal(
    shouldShowSignupBonusModal({
      alreadySeen: false,
      nowMs: now,
      notifications: [
        {
          title: SIGNUP_BONUS_NOTIFICATION_TITLE,
          isRead: false,
          createdAt: new Date(now - 30_000).toISOString(),
        },
      ],
    }),
    true
  );
  assert.equal(
    shouldShowSignupBonusModal({
      alreadySeen: false,
      nowMs: now,
      notifications: [
        {
          title: SIGNUP_BONUS_NOTIFICATION_TITLE,
          isRead: true,
          createdAt: new Date(now - 30_000).toISOString(),
        },
      ],
    }),
    false
  );

  // Reduced token balance & fast streaming build helpers
  const {
    calculateStudioTokensSpent,
    deriveStudioAppTitle,
    resolveGeminiBuildCandidates,
    STUDIO_QUICK_REFINE_ACTIONS,
    wrapPreviewHtmlWithErrorBridge,
  } = await import('./aiStudioLogic.ts');

  assert.equal(normalizeTokenDisplayBalance(0), 0);
  assert.equal(normalizeTokenDisplayBalance(998_540), 998_540);
  assert.equal(calculateStudioTokensSpent({ action: 'chat', inputChars: 40, outputChars: 120 }), 120);
  assert.equal(calculateStudioTokensSpent({ action: 'chat', inputChars: 400, outputChars: 1600 }), 500);
  assert.equal(calculateStudioTokensSpent({ action: 'app', inputChars: 100, outputChars: 400 }), 450);
  assert.equal(calculateStudioTokensSpent({ action: 'app', inputChars: 800, outputChars: 8000 }), 2200);

  const fastPlan = resolveGeminiBuildCandidates({
    requestedModelId: 'gemini-4-hydrogen',
    speedMode: 'fast',
    isHydrogenDegraded: false,
    action: 'build',
  });
  assert.equal(fastPlan.length, 1);
  assert.equal(fastPlan[0].model, 'gemini-3.5-flash-lite');
  assert.equal(fastPlan[0].thinkingLevel, 'minimal');

  const qualityPlan = resolveGeminiBuildCandidates({
    requestedModelId: 'gemini-4-hydrogen',
    speedMode: 'quality',
    isHydrogenDegraded: false,
    action: 'build',
  });
  assert.equal(qualityPlan[0].model, 'gemini-4-hydrogen');
  assert.equal(qualityPlan[0].thinkingLevel, 'low');
  assert.equal(qualityPlan[1].model, 'gemini-3.5-flash-lite');

  assert.equal(deriveStudioAppTitle('Build a Neon Snake arcade game'), 'Neon Snake arcade game');
  assert.equal(deriveStudioAppTitle('Build something', 'Custom App'), 'Custom App');

  const cleanDoc = '<!DOCTYPE html><html><head><title>App</title></head><body><h1>Play</h1></body></html>';
  const bridgedDoc = wrapPreviewHtmlWithErrorBridge(cleanDoc);
  assert.ok(bridgedDoc.includes('utsarang-preview'));
  assert.ok(bridgedDoc.includes('runtime-error'));
  assert.ok(STUDIO_QUICK_REFINE_ACTIONS.length >= 5);
});

test('featureResourcesData provides top-rated free HTTPS resources across every feature and computes ratings accurately', async () => {
  const {
    FEATURE_RESOURCE_LABELS,
    TOP_RATED_FEATURE_RESOURCES,
    applyLocalResourceRating,
    getTopRatedResourcesForFeature,
    sortFeatureResourcesByRating,
  } = await import('./featureResourcesData.ts');

  const featureKeys = Object.keys(FEATURE_RESOURCE_LABELS) as Array<keyof typeof FEATURE_RESOURCE_LABELS>;
  assert.equal(featureKeys.length, 19);

  const seenIds = new Set<string>();
  for (const key of featureKeys) {
    const resources = getTopRatedResourcesForFeature(key);
    assert.ok(resources.length >= 3, `Expected >= 3 top-rated resources for feature "${key}"`);
    for (let i = 0; i < resources.length; i += 1) {
      const r = resources[i];
      assert.ok(!seenIds.has(r.id), `Duplicate resource id: ${r.id}`);
      seenIds.add(r.id);
      assert.equal(r.isFree, true);
      assert.ok(r.rating >= 4.7 && r.rating <= 5.0, `Expected top-rated >= 4.7 for ${r.id}`);
      assert.ok(r.ratingCount >= 100);
      assert.ok(r.url.startsWith('https://'));
      assert.equal(isSafeExternalUrl(r.url), true);
      if (i > 0) {
        const prev = resources[i - 1];
        assert.ok(
          prev.rating > r.rating ||
            (prev.rating === r.rating && prev.ratingCount >= r.ratingCount),
          `Resources for ${key} should be sorted highest rated first`
        );
      }
    }
  }

  assert.equal(TOP_RATED_FEATURE_RESOURCES.length, seenIds.size);

  const sample = TOP_RATED_FEATURE_RESOURCES[0];
  const updated = applyLocalResourceRating(
    { ...sample, rating: 4.0, ratingCount: 9 },
    5
  );
  assert.equal(updated.ratingCount, 10);
  assert.equal(updated.rating, 4.1);

  const globalSorted = sortFeatureResourcesByRating(TOP_RATED_FEATURE_RESOURCES);
  assert.equal(globalSorted.length, TOP_RATED_FEATURE_RESOURCES.length);
  assert.ok(globalSorted[0].rating >= globalSorted[globalSorted.length - 1].rating);
});



