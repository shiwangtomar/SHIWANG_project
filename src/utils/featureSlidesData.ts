export type FeatureAlbumKey =
  | 'auth'
  | 'dashboard'
  | 'student-perks'
  | 'certifications'
  | 'hackathons'
  | 'events'
  | 'internships'
  | 'interviews'
  | 'study-materials'
  | 'resume'
  | 'interview-prep'
  | 'contests'
  | 'roadmaps'
  | 'quizzes'
  | 'typing'
  | 'meet'
  | 'teams'
  | 'freelance';

export interface FeatureSlideItem {
  id: string;
  imageUrl: string;
  imageAlt: string;
  kicker: string;
  title: string;
  caption: string;
  targetTab?: FeatureAlbumKey;
  actionLabel?: string;
}

export interface FeatureShowcaseCard {
  id: string;
  tab: Exclude<FeatureAlbumKey, 'auth' | 'dashboard'>;
  eyebrow: string;
  title: string;
  description: string;
  slides: FeatureSlideItem[];
}

export const UTSARANG_PHOTOS = {
  heroCampus: '/src/assets/images/utsarang_hero_campus_1796963858741.jpg',
  certWorkspace: '/src/assets/images/utsarang_cert_workspace_1796963860291.jpg',
  hackathonStudio: '/src/assets/images/utsarang_hackathon_studio_1796963860819.jpg',
  aiCloudServer: '/src/assets/images/utsarang_ai_cloud_server_1797386941864.jpg',
  interviewResumeDesk: '/src/assets/images/utsarang_interview_resume_desk_1797386940781.jpg',
  contestCodingArena: '/src/assets/images/utsarang_contest_coding_arena_1797386943497.jpg',
  studyMeetCall: '/src/assets/images/utsarang_study_meet_call_1797386944820.jpg',
  libraryStudyBooks: '/src/assets/images/utsarang_library_study_books_1797386942837.jpg',
  freelanceRemoteStudio: '/src/assets/images/utsarang_freelance_remote_studio_1797386943056.jpg',
} as const;

export const FEATURE_PHOTO_ALBUMS: Record<FeatureAlbumKey, FeatureSlideItem[]> = {
  auth: [
    {
      id: 'auth-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'CSE B.Tech students collaborating with laptops in a sunlit university studio',
      kicker: 'Weekly Discovery · Mondays 08:00 IST',
      title: 'Verified Campus Opportunities & Credits',
      caption: 'One workspace uniting official hackathons, certifications, student AI credits, and study guides.',
    },
    {
      id: 'auth-perks',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Dual monitor engineering lab workstation running cloud servers and terminal tools',
      kicker: 'Student Perks · $5,000+ Free Value',
      title: 'AI Models, Cloud Servers & Reddit Playbooks',
      caption: 'Step-by-step setup guides for GitHub Pack, Oracle ARM VPS, Azure $100, and free model APIs.',
    },
    {
      id: 'auth-interview',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'Student desk with software engineering resume and system design notebook',
      kicker: 'Placement Suite · ATS & Mock Interviews',
      title: 'AI Resume Audit & Interview-Ready Bank',
      caption: 'Benchmark your resume against SDE roles, drill 36+ Q&As, and solve 24 DSA & SQL practice problems.',
    },
    {
      id: 'auth-meet',
      imageUrl: UTSARANG_PHOTOS.studyMeetCall,
      imageAlt: 'B.Tech student on a live peer study call with shared code and headphones',
      kicker: 'Peer Collaboration · Free 60-Min Rooms',
      title: '1-Hr Study Meet & Hackathon Team Rooms',
      caption: 'Launch instant video study rooms with screen sharing and coordinate hackathon builds together.',
    },
  ],
  dashboard: [
    {
      id: 'dash-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'University engineering students collaborating in campus studio',
      kicker: 'Workspace Overview · CSE B.Tech',
      title: 'Personalized Career & Opportunity Feed',
      caption: 'Tailored recommendations tuned to your B.Tech year, branch, and skill level.',
      targetTab: 'certifications',
      actionLabel: 'Explore Certifications',
    },
    {
      id: 'dash-perks',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Developer workstation monitoring cloud instances and AI models',
      kicker: 'Zero-Cost Infrastructure · Reddit Verified',
      title: 'Unlock Free Cloud VPS & AI API Credits',
      caption: 'Claim student discounts on Copilot Pro, Gemini API, Oracle Cloud ARM, and JetBrains IDEs.',
      targetTab: 'student-perks',
      actionLabel: 'Open AI & Server Perks',
    },
    {
      id: 'dash-prep',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'Interview prep notebook with system design diagrams and resume sheet',
      kicker: 'Placement Readiness · 6 Mocks & 24 Problems',
      title: 'Aptitude Mocks, Coding Practice & ATS Resume Review',
      caption: 'Timed campus OA tests, DSA & SQL practice problems, and AI STAR bullet rewrites.',
      targetTab: 'interview-prep',
      actionLabel: 'Open Interview Prep',
    },
    {
      id: 'dash-contests',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Students competing in algorithmic programming contest with graph visualizations',
      kicker: 'Competitive Programming & Speed',
      title: 'Live Contest Radar & 4-Mode Typing Arena',
      caption: 'Get 30-minute Codeforces, LeetCode & CodeChef reminders or challenge Syntax Boss Rush.',
      targetTab: 'contests',
      actionLabel: 'View Contests',
    },
  ],
  'student-perks': [
    {
      id: 'perks-servers',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Dual-display developer terminal connected to Linux cloud servers and metrics',
      kicker: 'Cloud VPS & Compute · No Card Options',
      title: 'Oracle Always Free 24GB ARM & Azure $100 Credits',
      caption: 'Deploy 4 OCPU Ubuntu servers, PostgreSQL backends, and Docker clusters free with student verification.',
    },
    {
      id: 'perks-ai',
      imageUrl: UTSARANG_PHOTOS.freelanceRemoteStudio,
      imageAlt: 'Software developer coding in a minimalist studio with modern AI tooling',
      kicker: 'Frontier AI Models · Legal Student Tiers',
      title: 'GitHub Copilot Pro, Gemini API & Groq Inference',
      caption: 'Complete claim checklists with fallback workarounds when your college lacks a .edu email.',
    },
    {
      id: 'perks-reddit',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Clean CSE desk displaying cloud credits and engineering setup notes',
      kicker: 'Live Community Lookup · r/Btechtards & r/developersIndia',
      title: 'Reddit-Verified Approval Tips & Promo Tricks',
      caption: 'Search any paid AI model or VPS provider and pull live student discussions in seconds.',
    },
  ],
  certifications: [
    {
      id: 'cert-desk',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Minimalist CSE student study desk with laptop and technical diagrams',
      kicker: '15 CSE Tracks · Free Certificate Clarity',
      title: 'Verified Free Certifications Without Hidden Paywalls',
      caption: 'Distinguishes courses with genuinely free certificates from audit-only learning tracks.',
    },
    {
      id: 'cert-books',
      imageUrl: UTSARANG_PHOTOS.libraryStudyBooks,
      imageAlt: 'Computer science textbooks and dynamic programming lecture slides in library',
      kicker: 'University MOOCs · NPTEL, Harvard & Stanford',
      title: 'Foundations in Algorithms, Systems & AI/ML',
      caption: 'Curated free certificate tracks spanning Cloud, Cybersecurity, Full-Stack, and GenAI.',
    },
    {
      id: 'cert-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'Students studying engineering modules together at campus desk',
      kicker: 'Semester Aligned · Sem 1 to Sem 8',
      title: 'Track Bookmarks & Add Exam Deadlines to Calendar',
      caption: 'Save upcoming certification cohorts and export ICS reminders directly.',
    },
  ],
  hackathons: [
    {
      id: 'hack-studio',
      imageUrl: UTSARANG_PHOTOS.hackathonStudio,
      imageAlt: 'University engineering team building software together during a hackathon',
      kicker: 'India & Global · SIH, Devfolio, Unstop & MLH',
      title: 'Live Engineering Hackathons & Prize Tracks',
      caption: 'Every hackathon highlights official platform links, registration fees, and verified prize pools.',
    },
    {
      id: 'hack-arena',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Engineering teams solving algorithmic challenges and building prototypes',
      kicker: '48-Hour Builds · Hardware & Software Tracks',
      title: 'Form Balanced Squads & Ship Working Prototypes',
      caption: 'Pair backend, frontend, ML, and UI builders in UTSARANG Team Rooms before registration closes.',
    },
    {
      id: 'hack-remote',
      imageUrl: UTSARANG_PHOTOS.freelanceRemoteStudio,
      imageAlt: 'Developer building full-stack hackathon frontend and API endpoints',
      kicker: 'Remote & Hybrid · Student Friendly',
      title: 'Zero-Cost Cloud Hosting for Your Hackathon Demo',
      caption: 'Pair your hackathon entry with free student VPS and AI credits for live deployment.',
    },
  ],
  events: [
    {
      id: 'events-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'Students attending collaborative technical workshop on laptops',
      kicker: 'GDG, AWS & Microsoft Student Summits',
      title: 'Free Technical Workshops & Hands-On Bootcamps',
      caption: 'Discover community tech meetups, cloud labs, and university engineering symposiums.',
    },
    {
      id: 'events-cloud',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Developer lab screens with live cloud architecture telemetry',
      kicker: 'Live Architecture Labs · Free Registration',
      title: 'Kubernetes, Security & GenAI Build Sessions',
      caption: 'Filter virtual and in-person technical sessions across India and international chapters.',
    },
    {
      id: 'events-meet',
      imageUrl: UTSARANG_PHOTOS.studyMeetCall,
      imageAlt: 'Student joining live engineering webinar and workshop discussion',
      kicker: 'Weekly Sync · Never Miss Cohort Dates',
      title: 'Bookmark Events & Export ICS Calendar Reminders',
      caption: 'Keep track of weekend developer conferences and hands-on coding sessions.',
    },
  ],
  internships: [
    {
      id: 'intern-studio',
      imageUrl: UTSARANG_PHOTOS.freelanceRemoteStudio,
      imageAlt: 'Engineering intern building production web code in sunlit studio',
      kicker: 'GSoC, LFX & Summer Research Fellowships',
      title: 'Verified Student Internships & Open-Source Programs',
      caption: 'Explore IIT/IIIT summer research fellowships, Linux Foundation mentorships, and SDE intern tracks.',
    },
    {
      id: 'intern-resume',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'Resume checklist and system design notebook prepared for internship applications',
      kicker: 'Application Ready · STAR Bullets & Portfolio',
      title: 'Pair Internship Applications with ATS Audits',
      caption: 'Audit your resume for target intern roles before submitting to official portals.',
    },
    {
      id: 'intern-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'CSE undergraduates preparing internship applications together',
      kicker: 'B.Tech Year 1–4 · Remote & On-Campus',
      title: 'Transparent Eligibility & Stipend Clarity',
      caption: 'Only official career pages and verified student fellowships are listed.',
    },
  ],
  interviews: [
    {
      id: 'interviews-desk',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'Student desk setup with resume and system design whiteboard diagram',
      kicker: 'Auto-Updated Mondays · Virtual Hiring Drives',
      title: 'Online Hiring Challenges & Campus Placement Drives',
      caption: 'Track TCS NQT, Infosys HackWithInfy, Amazon WoW, and open virtual OA rounds.',
    },
    {
      id: 'interviews-call',
      imageUrl: UTSARANG_PHOTOS.studyMeetCall,
      imageAlt: 'Student doing a live virtual technical interview with headphones and code editor',
      kicker: 'Mock & Live Rounds · Screen Share Ready',
      title: 'Practice Live Technical Rounds with Peer Rooms',
      caption: 'Launch a free 1-hour Study Meet link for live whiteboard mock interviews before your drive.',
    },
    {
      id: 'interviews-arena',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Algorithm graphs and code editor during online assessment practice',
      kicker: 'Online Assessment Prep · DSA + Core CS',
      title: 'Stay Ahead of Closing Assessment Windows',
      caption: 'Save upcoming hiring assessments and jump straight into timed practice sprints.',
    },
  ],
  'study-materials': [
    {
      id: 'study-library',
      imageUrl: UTSARANG_PHOTOS.libraryStudyBooks,
      imageAlt: 'Classic computer science textbooks and algorithm notes in sunlit university library',
      kicker: '28 Curated Resources · Zero Paywalls',
      title: 'Open-Access CSE Textbooks & University Lectures',
      caption: 'CLRS, OSTEP, MIT 6.824, Harvard CS50x, Beej Networking, and PortSwigger Security—all 100% free.',
    },
    {
      id: 'study-workspace',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Structured DSA practice roadmap and study sheet on clean desk',
      kicker: 'Community Ranked · Student Ratings',
      title: 'Striver A2Z, NeetCode 150 & CSES Problem Sets',
      caption: 'Filter by B.Tech semester, subject, or format and rate guides that helped your batch.',
    },
    {
      id: 'study-systems',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Linux systems and database performance lab workstation',
      kicker: 'OS, DBMS, SQL & Distributed Systems',
      title: 'Deep Engineering References for Interviews & GATE',
      caption: 'Explore PGExercises, Use The Index Luke, xv6 OS book, and Awesome LLD repositories.',
    },
  ],
  resume: [
    {
      id: 'resume-studio',
      imageUrl: UTSARANG_PHOTOS.freelanceRemoteStudio,
      imageAlt: 'Engineer refining full-stack project metrics at minimalist studio desk',
      kicker: 'STAR Bullet Rewriter · Quantified Impact',
      title: 'Transform Project Descriptions into Recruiter-Grade Bullets',
      caption: 'Copy rewritten STAR bullets directly into your LaTeX or Word resume template.',
    },
    {
      id: 'resume-desk',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'Printed software engineering resume beside laptop and system architecture notes',
      kicker: 'AI ATS Audit · Keyword & Impact Scoring',
      title: 'Score Your CSE Resume for Target Engineering Roles',
      caption: 'Check ATS compatibility, identify missing stack keywords, and strengthen weak bullets.',
    },
    {
      id: 'resume-campus',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Clean technical portfolio workstation with verified credentials',
      kicker: 'Saved Audit History · Compare Versions',
      title: 'Track Score Gains Across Every Iteration',
      caption: 'Review previous audits saved to your account as you tailor resumes for SDE, AI/ML, or Cloud roles.',
    },
  ],
  'interview-prep': [
    {
      id: 'prep-desk',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'System design notebook and interview preparation desk',
      kicker: '36 Interview Q&As · 24 Coding & SQL Problems',
      title: 'Complete OA, Coding, SQL & Core CS Preparation',
      caption: 'Master Data Structures, System Design, OS/DBMS/CN internals, and behavioral rounds in one view.',
    },
    {
      id: 'prep-books',
      imageUrl: UTSARANG_PHOTOS.libraryStudyBooks,
      imageAlt: 'Algorithm textbooks and dynamic programming notes on library table',
      kicker: '6 Timed Aptitude Mocks · 6 Built-In Cheat Sheets',
      title: 'Server-Graded Placement Mocks & Quick Revision Notes',
      caption: 'Practice 62 timed aptitude questions and last-minute formula sheets without external logins.',
    },
    {
      id: 'prep-arena',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Algorithm graph visualization and code editor during problem solving',
      kicker: 'Progressive Hints · Clean Optimal Solutions',
      title: 'Solve 24 Curated DSA & SQL Interview Problems',
      caption: 'Reveal hints only when stuck, study complexity tradeoffs, and mark solved problems.',
    },
  ],
  contests: [
    {
      id: 'contests-arena',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Competitive programmers racing Codeforces and ICPC style algorithmic problems',
      kicker: 'Codeforces · LeetCode · CodeChef',
      title: 'Live Contest Radar with 30-Minute Alerts',
      caption: 'Enable automatic platform notifications or export single-click .ics calendar alarms.',
    },
    {
      id: 'contests-lab',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Dual monitor setup running test cases and runtime metrics',
      kicker: 'Automated Schedule Sync · Rated Rounds',
      title: 'Track Weekly Starters, Biweekly & Div. 2/3 Rounds',
      caption: 'Never miss rating-boosting contests during busy college exam weeks.',
    },
    {
      id: 'contests-library',
      imageUrl: UTSARANG_PHOTOS.libraryStudyBooks,
      imageAlt: 'Algorithms textbook and contest scratchpad notebooks',
      kicker: 'CP-Algorithms & CSES Companion',
      title: 'Upsolve Faster with Editorial & Pattern Links',
      caption: 'Pair contest reminders with UTSARANG DSA sheets and graph theory study references.',
    },
  ],
  roadmaps: [
    {
      id: 'roadmap-books',
      imageUrl: UTSARANG_PHOTOS.libraryStudyBooks,
      imageAlt: 'CS core textbooks and structured semester study notes',
      kicker: '5 B.Tech Tracks · Cloud-Synced Checklists',
      title: 'Structured Milestones from Year 1 to Placement',
      caption: 'Follow curated roadmaps for SDE/DSA, Full-Stack, AI/ML, Cloud/DevOps, and Cybersecurity.',
    },
    {
      id: 'roadmap-desk',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Minimalist student workstation mapping architectural modules',
      kicker: 'Linked Resources · Free Courses & Textbooks',
      title: 'Every Milestone Connects to Verified Free Material',
      caption: 'Click any roadmap track to surface matching open courses and top-rated books.',
    },
    {
      id: 'roadmap-studio',
      imageUrl: UTSARANG_PHOTOS.freelanceRemoteStudio,
      imageAlt: 'Full-stack engineer implementing portfolio projects in studio',
      kicker: 'Build-First Approach · Real Engineering Projects',
      title: 'Measure Concrete Readiness Across Your Degree',
      caption: 'Persistent progress tracking keeps your multi-semester roadmap organized.',
    },
  ],
  quizzes: [
    {
      id: 'quiz-arena',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Dual screen engineering workstation for timed technical testing',
      kicker: '8 Technical Sprints · 80 Server-Graded MCQs',
      title: 'Test DSA, OS, DBMS, SQL, OOP, CN & System Design',
      caption: 'Instant explanations, difficulty tagging, and Readiness XP scored cleanly on the server.',
    },
    {
      id: 'quiz-library',
      imageUrl: UTSARANG_PHOTOS.libraryStudyBooks,
      imageAlt: 'Operating systems and algorithms textbooks for GATE and interview sprints',
      kicker: 'GATE & Interview Depth · Campus Leaderboard',
      title: 'Compete on Accuracy & Speed Across Your Campus',
      caption: 'Review full attempt history and focus revision on weaker CS fundamentals.',
    },
    {
      id: 'quiz-desk',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Clean study environment for rapid 10-minute technical quizzes',
      kicker: '10-Question Sprints · Up to 225 XP',
      title: 'Short Daily Sprints Built Around Class Schedules',
      caption: 'Complete a 10-minute quiz between lectures with immediate solution walkthroughs.',
    },
  ],
  typing: [
    {
      id: 'typing-desk',
      imageUrl: UTSARANG_PHOTOS.certWorkspace,
      imageAlt: 'Minimalist coding laptop setup ready for timed code typing drills',
      kicker: '4 Interactive Modes · Canvas Arcade + Boss Rush',
      title: 'Train Real Code Syntax Speed & Muscle Memory',
      caption: 'Practice brackets, pointers, SQL, and TypeScript syntax in Speed Sprint or Ghost Racer.',
    },
    {
      id: 'typing-arena',
      imageUrl: UTSARANG_PHOTOS.contestCodingArena,
      imageAlt: 'Mechanical keyboard and code syntax editor during speed coding challenge',
      kicker: 'Code Rain Defense · Syntax Boss Rush',
      title: 'Defend Your Server & Defeat Algorithmic Bosses',
      caption: 'Combo multipliers, critical hits, live WPM gauges, and synthesized mechanical audio feedback.',
    },
    {
      id: 'typing-lab',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Engineering workstation with dark terminal and telemetry metrics',
      kicker: 'Campus WPM Leaderboard · Saved Sessions',
      title: 'Track Net WPM, Accuracy & Personal Best Combos',
      caption: 'Climb the B.Tech campus leaderboard across 30s and 60s code typing sprints.',
    },
  ],
  meet: [
    {
      id: 'meet-call',
      imageUrl: UTSARANG_PHOTOS.studyMeetCall,
      imageAlt: 'Student wearing headphones in a quiet pod during a peer video study call',
      kicker: 'Free 60-Minute Rooms · WebRTC Video & Screen Share',
      title: 'Instant Study Meet Links with Zero Setup',
      caption: 'Create a shareable room code in one click for mock interviews, debugging, and DSA sprints.',
    },
    {
      id: 'meet-team',
      imageUrl: UTSARANG_PHOTOS.hackathonStudio,
      imageAlt: 'Students reviewing shared engineering architecture together',
      kicker: 'Live Chat, Hand Raise & Screen Sharing',
      title: 'Built-In Countdown Timer & Peer Participant Roster',
      caption: 'Stay focused with a transparent 60-minute session timer and integrated room chat.',
    },
    {
      id: 'meet-desk',
      imageUrl: UTSARANG_PHOTOS.interviewResumeDesk,
      imageAlt: 'Mock interview preparation setup with system architecture sketch',
      kicker: 'Peer Mock Interviews · Pair Programming',
      title: 'Run Live Whiteboard & Resume Walkthroughs',
      caption: 'Share your screen to practice system design or live coding with campus batchmates.',
    },
  ],
  teams: [
    {
      id: 'teams-hackathon',
      imageUrl: UTSARANG_PHOTOS.hackathonStudio,
      imageAlt: 'Hackathon teammates collaborating around laptops on a software build',
      kicker: 'Role-Based Squads · SIH, Devfolio & MLH',
      title: 'Recruit Frontend, Backend, ML & Design Teammates',
      caption: 'Create a hackathon squad listing, specify open seats, and review member profiles.',
    },
    {
      id: 'teams-chat',
      imageUrl: UTSARANG_PHOTOS.studyMeetCall,
      imageAlt: 'Remote engineering teammate coordinating standup tasks via video and chat',
      kicker: 'Private Team Chat Rooms · Real-Time Sync',
      title: 'Coordinate Architecture & Submissions Inside Team Chat',
      caption: 'Every joined squad gets a dedicated persistent chat room to align on deliverables.',
    },
    {
      id: 'teams-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'Engineering classmates collaborating across campus tables',
      kicker: 'Campus Verified · Open & Closed Controls',
      title: 'Toggle Recruiting Status as Your Roster Fills',
      caption: 'Team leaders can lock rosters once complete or invite additional builders anytime.',
    },
  ],
  freelance: [
    {
      id: 'freelance-studio',
      imageUrl: UTSARANG_PHOTOS.freelanceRemoteStudio,
      imageAlt: 'Software developer building a paid client web app at a minimalist studio desk',
      kicker: 'Paid CSE Projects · Transparent Budgets & Hours',
      title: 'Scoped Student Freelance Work Built for College Schedules',
      caption: 'Filter React, Next.js, FastAPI, Flutter, AI/RAG, and DevOps projects with clear deliverables.',
    },
    {
      id: 'freelance-cloud',
      imageUrl: UTSARANG_PHOTOS.aiCloudServer,
      imageAlt: 'Full-stack engineer inspecting production backend dashboards and terminal',
      kicker: 'Fixed Price, Milestone & Hourly Clarity',
      title: 'Inspect Exact Stack, Deliverables & Weekly Commitment',
      caption: 'Open full project briefs before applying directly to verified student-friendly clients.',
    },
    {
      id: 'freelance-campus',
      imageUrl: UTSARANG_PHOTOS.heroCampus,
      imageAlt: 'Student engineer shipping remote client code from university workspace',
      kicker: 'Beginner to Intermediate Friendly',
      title: 'Turn Campus Projects into Real Paid Experience',
      caption: 'Build verifiable production engineering work while completing your B.Tech semesters.',
    },
  ],
};

export const DASHBOARD_FEATURE_SLIDES: FeatureShowcaseCard[] = [
  {
    id: 'feat-perks',
    tab: 'student-perks',
    eyebrow: '01 · AI & Cloud Perks',
    title: 'AI Models, Cloud Servers & Reddit Credits',
    description: 'Claim $5,000+ in student Copilot Pro, Gemini API, Oracle ARM VPS & Azure credits.',
    slides: FEATURE_PHOTO_ALBUMS['student-perks'],
  },
  {
    id: 'feat-study',
    tab: 'study-materials',
    eyebrow: '02 · Study Library',
    title: '28 Free Most-Rated CSE Resources',
    description: 'Open textbooks, Striver A2Z, NeetCode 150, MIT lectures & community ratings.',
    slides: FEATURE_PHOTO_ALBUMS['study-materials'],
  },
  {
    id: 'feat-prep',
    tab: 'interview-prep',
    eyebrow: '03 · Interview Prep',
    title: '62 Aptitude MCQs, 24 Problems & 36 Q&As',
    description: 'Timed OA mocks, coding/SQL problems with hints & solutions, plus 6 cheat sheets.',
    slides: FEATURE_PHOTO_ALBUMS['interview-prep'],
  },
  {
    id: 'feat-resume',
    tab: 'resume',
    eyebrow: '04 · Resume Analyzer',
    title: 'AI Resume ATS Audit & STAR Bullets',
    description: 'Get instant ATS scoring, missing CSE keywords, and rewritten engineering bullets.',
    slides: FEATURE_PHOTO_ALBUMS['resume'],
  },
  {
    id: 'feat-contests',
    tab: 'contests',
    eyebrow: '05 · Contest Radar',
    title: 'Codeforces, LeetCode & CodeChef Alerts',
    description: 'Subscribe to 30-minute contest reminders and export calendar alarms.',
    slides: FEATURE_PHOTO_ALBUMS['contests'],
  },
  {
    id: 'feat-typing',
    tab: 'typing',
    eyebrow: '06 · Typing Arena',
    title: '4-Mode Coding Typing & Arcade Games',
    description: 'Speed Sprint, Code Rain Defense, Syntax Boss Rush & Ghost Racer Duel.',
    slides: FEATURE_PHOTO_ALBUMS['typing'],
  },
  {
    id: 'feat-meet',
    tab: 'meet',
    eyebrow: '07 · 1-Hr Study Meet',
    title: 'Free 60-Min Video & Screen Share Rooms',
    description: 'Instant Google Meet-style rooms for peer mock interviews and squad standups.',
    slides: FEATURE_PHOTO_ALBUMS['meet'],
  },
  {
    id: 'feat-teams',
    tab: 'teams',
    eyebrow: '08 · Hackathon Squads',
    title: 'Hackathon Teams & Private Room Chat',
    description: 'Recruit engineers by role for SIH, Devfolio & MLH and collaborate live.',
    slides: FEATURE_PHOTO_ALBUMS['teams'],
  },
  {
    id: 'feat-freelance',
    tab: 'freelance',
    eyebrow: '09 · Freelance Gigs',
    title: 'Scoped Paid Remote CSE Projects',
    description: 'Transparent budgets, hourly commitments, deliverables & required stacks.',
    slides: FEATURE_PHOTO_ALBUMS['freelance'],
  },
  {
    id: 'feat-quizzes',
    tab: 'quizzes',
    eyebrow: '10 · Practice Quizzes',
    title: '8 Technical Sprints (80 Server-Graded MCQs)',
    description: 'DSA, OS, DBMS, SQL, OOP/C++, Networks, AI/ML & System Design leaderboards.',
    slides: FEATURE_PHOTO_ALBUMS['quizzes'],
  },
];

export function wrapSlideIndex(current: number, delta: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const safeCurrent = Number.isFinite(current) ? Math.trunc(current) : 0;
  const safeDelta = Number.isFinite(delta) ? Math.trunc(delta) : 0;
  return (((safeCurrent + safeDelta) % total) + total) % total;
}

export function getFeatureAlbum(key: FeatureAlbumKey): FeatureSlideItem[] {
  return FEATURE_PHOTO_ALBUMS[key] || FEATURE_PHOTO_ALBUMS.dashboard;
}

export function getDashboardFeatureSlides(): FeatureShowcaseCard[] {
  return DASHBOARD_FEATURE_SLIDES;
}

export function evaluateSwipeAction(
  deltaX: number,
  thresholdPx = 42
): 'prev' | 'next' | 'none' {
  if (!Number.isFinite(deltaX)) return 'none';
  if (deltaX <= -Math.abs(thresholdPx)) return 'next';
  if (deltaX >= Math.abs(thresholdPx)) return 'prev';
  return 'none';
}
