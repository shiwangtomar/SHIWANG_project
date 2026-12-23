export type StudentPerkCategory =
  | 'ai-models'
  | 'cloud-servers'
  | 'dev-tools'
  | 'hosting-domains';

export interface StudentPerkPlaybook {
  slug: string;
  title: string;
  provider: string;
  category: StudentPerkCategory;
  benefitHeadline: string;
  estimatedValueUsd: number;
  creditCardRequired: boolean;
  eduEmailRequired: boolean;
  verificationMethod: string;
  officialUrl: string;
  summary: string;
  includedModelsOrResources: string[];
  eligibilityRequirements: string[];
  claimSteps: string[];
  setupAndBillingGuardSteps: string[];
  redditCommunityTips: string[];
  recommendedSubreddits: string[];
  lastVerifiedLabel: string;
}

export interface RedditPerkThreadItem {
  redditId: string;
  subreddit: string;
  title: string;
  excerpt: string;
  permalink: string;
  upvotes: number;
  commentCount: number;
  topicTag: string;
  fetchedAt?: string;
}

export const STUDENT_PERK_PLAYBOOKS: StudentPerkPlaybook[] = [
  {
    slug: 'github-student-developer-pack',
    title: 'GitHub Student Developer Pack + Copilot Pro',
    provider: 'GitHub Education',
    category: 'ai-models',
    benefitHeadline: 'Free GitHub Copilot Pro + $2,000+ Cloud & Dev Credits',
    estimatedValueUsd: 2000,
    creditCardRequired: false,
    eduEmailRequired: false,
    verificationMethod: 'College Email (.edu / .ac.in) OR Dated Student ID + Fee Receipt',
    officialUrl: 'https://education.github.com/pack',
    summary:
      'The single highest-value gateway for B.Tech CSE students. Unlocks free GitHub Copilot Pro (accessing paid frontier coding models in VS Code & JetBrains), DigitalOcean $200, Azure $100, JetBrains All Products, Namecheap .me domain, MongoDB Atlas $50, and Heroku credits.',
    includedModelsOrResources: [
      'GitHub Copilot Pro (Paid AI Coding Assistant & Chat)',
      'DigitalOcean $200 Cloud Credit',
      'Microsoft Azure $100 Student Credit',
      'JetBrains All Products Pack',
      'Namecheap Free .me Domain + SSL',
      'MongoDB Atlas $50 Credit + Termius Pro',
    ],
    eligibilityRequirements: [
      'Currently enrolled in a degree-granting college or B.Tech university (13+ years old).',
      'GitHub account with Two-Factor Authentication (2FA) enabled and full real name matching your college ID.',
      'Either a college email (.ac.in / .edu.in) OR a clear photo of your dated College ID card / current semester fee receipt.',
    ],
    claimSteps: [
      'Open github.com/settings/billing and fill your exact Full Name (matching your college ID) and college address.',
      'Enable 2FA under Settings -> Password and Authentication (GitHub auto-rejects applications without 2FA).',
      'Visit education.github.com/pack -> click "Sign up for Student Developer Pack" -> select "Student".',
      'If you have a college email, add it under GitHub Emails first and select it. If not, upload a crisp live camera capture of your dated ID card or Bonafide/Fee Receipt showing the current academic year.',
      'Wait 1–72 hours for approval email. Once approved, open github.com/settings/copilot to activate Copilot Pro for $0/month.',
    ],
    setupAndBillingGuardSteps: [
      'Install the "GitHub Copilot" & "GitHub Copilot Chat" extensions in VS Code and sign in with your verified GitHub account.',
      'Enable multi-model selection in Copilot settings to switch between top reasoning and coding models inside your IDE.',
      'Use your GitHub Student Pack dashboard to generate one-click partner codes for DigitalOcean, JetBrains, and Namecheap.',
    ],
    redditCommunityTips: [
      'r/Btechtards tip: Turn on browser GPS location while on campus (or disable VPNs/ad-blockers) before submitting your ID photo—GitHub flags mismatched IP vs. college city.',
      'r/GithubStudentPack tip: If your college ID has no expiry year printed, combine your ID + current semester fee receipt / enrollment letter into one clear top-down photo.',
    ],
    recommendedSubreddits: ['r/GithubStudentPack', 'r/Btechtards', 'r/developersIndia'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'oracle-cloud-always-free-vps',
    title: 'Oracle Cloud Always Free ARM VPS (4 OCPU · 24 GB RAM)',
    provider: 'Oracle Cloud Infrastructure (OCI)',
    category: 'cloud-servers',
    benefitHeadline: 'Lifetime Free Linux Cloud Server (24 GB RAM, 200 GB SSD)',
    estimatedValueUsd: 600,
    creditCardRequired: true,
    eduEmailRequired: false,
    verificationMethod: 'Identity & Card Verification ($1 temporary refundable hold)',
    officialUrl: 'https://www.oracle.com/cloud/free/',
    summary:
      'Widely regarded on r/selfhosted and r/developersIndia as the most generous permanent free server tier online. Run Docker, PostgreSQL, self-hosted LLMs, Discord bots, or full-stack B.Tech projects 24/7 with zero monthly server cost.',
    includedModelsOrResources: [
      'Up to 4 Ampere A1 ARM OCPUs + 24 GB RAM (Always Free)',
      '2 AMD Micro VMs (1/8 OCPU, 1 GB RAM each)',
      '200 GB Block Volume SSD Storage',
      '10 TB/month Free Outbound Bandwidth',
    ],
    eligibilityRequirements: [
      'Valid personal email and phone number.',
      'International-enabled debit or credit card for identity verification (small authorization hold is refunded automatically; prepaid cards usually fail).',
    ],
    claimSteps: [
      'Register at oracle.com/cloud/free and select your closest Home Region (e.g. Mumbai or Hyderabad for India—this cannot be changed later).',
      'Complete card verification (ensure international transactions are enabled on your bank app).',
      'Go to Compute -> Instances -> Create Instance -> Change Shape -> Ampere -> VM.Standard.A1.Flex -> set up to 4 OCPUs and 24 GB RAM (stay strictly within "Always Free-eligible" badge).',
      'Download the generated SSH private key (.key) before clicking Create.',
    ],
    setupAndBillingGuardSteps: [
      'Famous r/selfhosted tip: If you get "Out of host capacity" on Free Tier, upgrade your account to Pay-As-You-Go (PAYG) AND strictly stay within 4 OCPU / 24 GB RAM / 200 GB boot volume—OCI guarantees $0 billing on Always Free resources while unlocking priority capacity.',
      'Immediately create a Budget Alert at $1/month under Billing & Cost Management -> Budgets so you get emailed if any paid resource is ever added.',
      'Open ports 80 & 443 in BOTH the OCI VCN Security List AND inside Ubuntu via `sudo iptables` or `ufw`, then install Caddy for automatic HTTPS.',
    ],
    redditCommunityTips: [
      'r/selfhosted tip: Use 2 separate 2 OCPU / 12 GB RAM instances or 1 full 4 OCPU / 24 GB RAM node—never exceed 200 GB total boot volumes across all instances.',
      'r/developersIndia tip: Keep your instance lightly active (e.g., running an uptime health endpoint or web service) because OCI reclaims idle Free-Tier instances with <20% CPU/network utilization over 7 days.',
    ],
    recommendedSubreddits: ['r/selfhosted', 'r/developersIndia', 'r/oraclecloud'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'azure-for-students-100',
    title: 'Microsoft Azure for Students ($100 Free Cloud Credits)',
    provider: 'Microsoft Azure',
    category: 'cloud-servers',
    benefitHeadline: '$100 Free Cloud & AI Credits · Zero Credit Card Needed',
    estimatedValueUsd: 100,
    creditCardRequired: false,
    eduEmailRequired: true,
    verificationMethod: 'College Email (.ac.in / .edu) OR GitHub Student Pack Sign-In',
    officialUrl: 'https://azure.microsoft.com/en-us/free/students/',
    summary:
      'Best cloud server & AI playground for Indian B.Tech students without an international credit card. Deploy Linux VMs, Azure App Service, PostgreSQL, OpenAI/AI Foundry endpoints, and Kubernetes labs with automatic hard cap at $100.',
    includedModelsOrResources: [
      '$100 Azure Credit valid for 12 months (renewable yearly while student)',
      '12 months free B1s Linux/Windows VM (750 hrs/mo)',
      'Azure AI Foundry / Cognitive Services free tiers',
      'Azure Database for PostgreSQL & Cosmos DB free tier',
    ],
    eligibilityRequirements: [
      'Full-time student (18+) at an accredited university.',
      'Verified academic email OR linked GitHub Student Developer Pack account.',
      'No credit or debit card required.',
    ],
    claimSteps: [
      'Open azure.microsoft.com/free/students and click "Start Free".',
      'Sign in with a personal Microsoft account, then verify academic status using your college email OR choose "Verify with GitHub" if your GitHub Student Pack is already approved.',
      'Complete phone SMS verification and accept the student subscription agreement.',
      'Open portal.azure.com -> Cost Management -> Confirm your "Azure for Students" $100 credit balance.',
    ],
    setupAndBillingGuardSteps: [
      'Because no card is attached, Azure automatically pauses services when $100 runs out—zero surprise bills.',
      'For Linux VMs, select B1s or B2ats_v2 and enable "Auto-shutdown" at night so your $100 credit lasts the entire academic year.',
      'Delete unattached Public IPs and Managed Disks when removing test VMs—idle disks still consume credit.',
    ],
    redditCommunityTips: [
      'r/Btechtards tip: If your college email is not recognized directly by Azure, claim GitHub Student Pack first and click "Sign in with GitHub" on the Azure Education portal.',
      'r/azure tip: Use Azure Container Apps (scale-to-zero) instead of always-on VMs for student projects—costs near $0/month.',
    ],
    recommendedSubreddits: ['r/Btechtards', 'r/azure', 'r/developersIndia'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'google-ai-studio-gcp-credits',
    title: 'Google AI Studio Free API + Google Cloud $300 Credits',
    provider: 'Google AI & Cloud',
    category: 'ai-models',
    benefitHeadline: 'Free Gemini API Tier (No Card) + $300 Cloud Trial',
    estimatedValueUsd: 300,
    creditCardRequired: false,
    eduEmailRequired: false,
    verificationMethod: 'Google Account (No Card for AI Studio Free Tier; Card for GCP $300)',
    officialUrl: 'https://aistudio.google.com/',
    summary:
      'Instant free access to frontier Gemini models for student apps, RAG chatbots, and hackathons via Google AI Studio—plus $300 in Google Cloud credits for Cloud Run, Cloud SQL, and Vertex AI deployment.',
    includedModelsOrResources: [
      'Google AI Studio Free Gemini API Tier (No credit card required)',
      'Google Cloud $300 Free Trial (90 days for Cloud Run, VMs, Vertex AI)',
      'Cloud Run Always Free 2M requests/month',
      'Google Colab Free T4 GPU Notebooks for ML/DL',
    ],
    eligibilityRequirements: [
      'Any personal or university Google account.',
      'Google Cloud $300 trial requires a card for identity verification (no automatic charge after trial unless you manually upgrade).',
    ],
    claimSteps: [
      'Visit aistudio.google.com -> sign in -> click "Get API key" -> "Create API key" (works immediately with zero billing setup).',
      'For cloud servers & Vertex AI, visit cloud.google.com/free -> click "Get started for free" to activate the $300 credit.',
      'Watch Google Cloud Skills Boost / GDG on Campus events for additional free monthly lab credits and Arcade swag.',
    ],
    setupAndBillingGuardSteps: [
      'NEVER paste your Gemini API key into client-side React code or public GitHub repos—store it in server `.env` and call from Express/Next.js backend.',
      'Set a GCP Budget Alert at 25%, 50%, and 80% of your $300 credit.',
      'Use Cloud Run with `--min-instances=0` so student web apps scale to zero when idle and consume almost zero credit.',
    ],
    redditCommunityTips: [
      'r/developersIndia tip: For hackathons, Google AI Studio free tier + Cloud Run free tier lets you ship a live AI SaaS app for ₹0.',
      'r/LocalLLaMA tip: Pair Google Colab T4 (free) or Kaggle (30 hrs/week dual T4 GPUs) with Hugging Face Hub for fine-tuning LoRA adapters.',
    ],
    recommendedSubreddits: ['r/developersIndia', 'r/GoogleCloud', 'r/LocalLLaMA'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'free-paid-models-github-groq-openrouter',
    title: 'Free Paid-Model APIs: GitHub Models, Groq & OpenRouter',
    provider: 'GitHub · Groq · OpenRouter · Kaggle',
    category: 'ai-models',
    benefitHeadline: 'Run Frontier Paid Models & Open-Weight LLMs Free via API',
    estimatedValueUsd: 240,
    creditCardRequired: false,
    eduEmailRequired: false,
    verificationMethod: 'Free Developer Account Sign-Up (No Credit Card)',
    officialUrl: 'https://github.com/marketplace/models',
    summary:
      'The complete Reddit-backed playbook for B.Tech students to legally access top paid & large open-weight AI models (GPT-4o, Llama 3.3 70B, DeepSeek-R1, Qwen 2.5 Coder) for free during projects, coding, and hackathons.',
    includedModelsOrResources: [
      'GitHub Models Marketplace (Free prototyping tier for GPT-4o, DeepSeek-R1, Llama 3.3)',
      'Groq Cloud Free API (Ultra-fast Llama 3.3 / Mixtral / Whisper inference)',
      'OpenRouter Free Model Endpoints (`:free` suffix models)',
      'Kaggle 30 hrs/week Free GPU (2× T4 / P100) for local inference',
    ],
    eligibilityRequirements: [
      'GitHub account (for GitHub Models) and free developer accounts on Groq Console / OpenRouter.',
      'Zero credit card required across all four platforms.',
    ],
    claimSteps: [
      'GitHub Models: Visit github.com/marketplace/models -> pick a model -> click "Use this model" -> generate a Personal Access Token (PAT) with `models:read` scope.',
      'Groq Cloud: Open console.groq.com -> create a free API key -> use the OpenAI-compatible base URL `https://api.groq.com/openai/v1`.',
      'OpenRouter: Open openrouter.ai/models?q=:free -> create a free API key -> call any `:free` model via standard OpenAI SDK.',
      'Local IDE setup: Install Cline or Continue.dev in VS Code and plug in your GitHub Models, Gemini AI Studio, or Groq key for a $0 AI coding agent.',
    ],
    setupAndBillingGuardSteps: [
      'Store all API keys in `.env` (and add `.env` to `.gitignore`) before pushing to GitHub.',
      'Add simple request caching and rate-limit retries (HTTP 429 exponential backoff) so free-tier quotas never break during live demos.',
      'On OpenRouter, check model pricing shows `$0/M input & output` before running batch scripts.',
    ],
    redditCommunityTips: [
      'r/LocalLLaMA tip: Combining Cline/Roo Code in VS Code with Gemini free tier + OpenRouter `:free` models replicates a $20/mo paid AI IDE workflow for free.',
      'r/learnprogramming tip: GitHub Models uses standard OpenAI SDK syntax—swap only `baseURL` and `apiKey` to test different frontier models side by side.',
    ],
    recommendedSubreddits: ['r/LocalLLaMA', 'r/developersIndia', 'r/learnprogramming'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'digitalocean-200-student-credit',
    title: 'DigitalOcean $200 Cloud Server Credit',
    provider: 'DigitalOcean (via GitHub Pack)',
    category: 'cloud-servers',
    benefitHeadline: '$200 Cloud Hosting Credit Valid for 1 Full Year',
    estimatedValueUsd: 200,
    creditCardRequired: true,
    eduEmailRequired: false,
    verificationMethod: 'GitHub Student Developer Pack Promo Code',
    officialUrl: 'https://www.digitalocean.com/github-students',
    summary:
      'Deploy clean Ubuntu Droplets, Managed PostgreSQL/Redis databases, Spaces object storage, or App Platform containers with $200 in free credit for 12 months.',
    includedModelsOrResources: [
      '$200 DigitalOcean platform credit (valid 1 year)',
      'Ubuntu Linux Droplets (starting at $4–$6/mo)',
      'Managed Databases & App Platform PaaS',
      'One-click Docker, Node.js, and NGINX droplets',
    ],
    eligibilityRequirements: [
      'Approved GitHub Student Developer Pack.',
      'New DigitalOcean account with debit/credit card or PayPal ($5 refundable verification deposit).',
    ],
    claimSteps: [
      'Log into education.github.com/pack/offers -> search "DigitalOcean" -> copy your unique promo code.',
      'Create a new DigitalOcean account using your GitHub login.',
      'Complete billing verification (card or $5 PayPal deposit) and paste your GitHub Pack promo code under Billing -> Promo Code.',
      'Confirm "$200.00 credit remaining (expires in 12 months)" appears in Billing.',
    ],
    setupAndBillingGuardSteps: [
      'Add a calendar reminder 10 days before the 12-month expiry date to destroy droplets or downgrade so your card is never billed afterward.',
      'Disable root password login, use SSH keys (`ssh-keygen -t ed25519`), and enable DigitalOcean Cloud Firewall (only allow ports 22, 80, 443).',
      'Enable Billing Alerts at $10 and $25/month to spot runaway bandwidth or accidental GPU droplets.',
    ],
    redditCommunityTips: [
      'r/webdev tip: Pair DigitalOcean $200 credit with Coolify (open-source self-hosted Vercel/Heroku alternative) on a $12/mo Droplet to host unlimited student projects.',
      'r/Btechtards tip: PayPal $5 verification works reliably with Indian debit cards when direct card verification fails.',
    ],
    recommendedSubreddits: ['r/webdev', 'r/Btechtards', 'r/GithubStudentPack'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'perplexity-cursor-ai-student-discounts',
    title: 'Perplexity Pro, Cursor & AI Workspace Student Offers',
    provider: 'Perplexity · Cursor · Notion · Figma',
    category: 'ai-models',
    benefitHeadline: 'Student Discounts & Free Pro Tiers on Paid AI Assistants',
    estimatedValueUsd: 320,
    creditCardRequired: false,
    eduEmailRequired: true,
    verificationMethod: 'SheerID / College Email (.edu / .ac.in) Verification',
    officialUrl: 'https://www.perplexity.ai/',
    summary:
      'Consolidated guide to claiming official academic discounts and free Pro student access on AI research engines (Perplexity Pro), AI-first IDEs (Cursor / Windsurf), Notion Plus Education, and Figma Education.',
    includedModelsOrResources: [
      'Perplexity Pro Student Discounts & Campus Referral Months',
      'Cursor Student Pricing & Free Hobby Tier + GitHub Copilot Pro Alternative',
      'Notion Plus Education Plan (Free for students, discounted AI add-on)',
      'Figma Professional Education Plan (100% Free for students)',
    ],
    eligibilityRequirements: [
      'Active university email address (.edu, .ac.in, .edu.in) or SheerID academic verification.',
      'Valid student status (renewed annually).',
    ],
    claimSteps: [
      'Perplexity: Check perplexity.ai student campus offers & SheerID discount portal using your college email, or stack verified campus referral months with classmates.',
      'Cursor: Sign up with your university email and check cursor.com/students (SheerID verification) for current regional student eligibility; if your country is outside a promo window, use VS Code + GitHub Copilot Pro (free globally via GitHub Pack).',
      'Notion Education: Open notion.so/product/notion-for-education -> enter your college email -> upgrade workspace to Plus for $0.',
      'Figma Education: Open figma.com/education -> verify via SheerID -> unlock unlimited team files and Dev Mode.',
    ],
    setupAndBillingGuardSteps: [
      'Always check the renewal date in Billing settings for any time-limited student promo (such as 1-year Pro trials) and cancel auto-renew immediately after activating if you still keep the full year.',
      'Use your personal email as a recovery email on Notion/Figma so you never lose portfolio work after graduation.',
    ],
    redditCommunityTips: [
      'r/Btechtards tip: SheerID accepts Indian college fee receipts & bonafide letters when your college domain is not in their auto-list—upload a crisp PDF under 2 MB.',
      'r/developersIndia tip: If Cursor student promo is region-restricted, VS Code + GitHub Copilot Pro (free with GitHub Pack) gives Claude & GPT coding access with zero billing.',
    ],
    recommendedSubreddits: ['r/Btechtards', 'r/developersIndia', 'r/perplexity_ai'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'jetbrains-all-products-student',
    title: 'JetBrains All Products Pack (IntelliJ, PyCharm, WebStorm)',
    provider: 'JetBrains Education',
    category: 'dev-tools',
    benefitHeadline: '100% Free Pro IDEs Worth $649/Year · No Card Needed',
    estimatedValueUsd: 649,
    creditCardRequired: false,
    eduEmailRequired: false,
    verificationMethod: 'GitHub Student Pack, College Email, ISIC, or Official Document',
    officialUrl: 'https://www.jetbrains.com/community/education/#students',
    summary:
      'Every flagship JetBrains IDE—IntelliJ IDEA Ultimate, PyCharm Professional, WebStorm, CLion, DataGrip, and GoLand—100% free while studying B.Tech, plus a 40% graduation discount.',
    includedModelsOrResources: [
      'IntelliJ IDEA Ultimate (Java / Spring Boot / Kotlin)',
      'PyCharm Professional (Python / Django / Data Science)',
      'WebStorm, CLion (C/C++), DataGrip (SQL) & GoLand',
      'JetBrains Academy / Educational plugin support',
    ],
    eligibilityRequirements: [
      'Enrolled B.Tech / university student.',
      'Instant approval via linked GitHub Student Pack OR college email.',
    ],
    claimSteps: [
      'Visit jetbrains.com/shop/eform/students.',
      'Choose "GitHub" tab for instant 1-click approval (if you have GitHub Student Pack) OR "University email address" OR "Official document".',
      'Click the confirmation link in your email to bind the 1-year Educational License to your JetBrains account.',
      'Install JetBrains Toolbox App, sign in, and install IntelliJ IDEA Ultimate, PyCharm Pro, or CLion.',
    ],
    setupAndBillingGuardSteps: [
      'Renew every 12 months using the reminder email—no credit card is ever asked.',
      'Pair JetBrains IDEs with the free GitHub Copilot plugin for full AI autocomplete and inline code review.',
    ],
    redditCommunityTips: [
      'r/learnprogramming tip: DataGrip (included free) is incredible for DBMS labs and visual PostgreSQL query profiling.',
    ],
    recommendedSubreddits: ['r/learnprogramming', 'r/Jetbrains', 'r/Btechtards'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'zero-cost-fullstack-hosting-stack',
    title: 'Zero-Cost Production Stack: Domain, SSL, Hosting & DB',
    provider: 'Namecheap · Cloudflare · Vercel · MongoDB · Neon',
    category: 'hosting-domains',
    benefitHeadline: 'Free .me Domain + SSL + Serverless Hosting + $50 Atlas Credit',
    estimatedValueUsd: 220,
    creditCardRequired: false,
    eduEmailRequired: false,
    verificationMethod: 'GitHub Student Pack + Free Developer Tiers',
    officialUrl: 'https://nc.me/',
    summary:
      'Host your personal CSE portfolio, SaaS capstone, and hackathon demos on a real custom domain with enterprise HTTPS, CDN, PostgreSQL/MongoDB, and automated GitHub CI/CD—completely free.',
    includedModelsOrResources: [
      '1-Year Free `.me` Domain + Free SSL (Namecheap via GitHub Pack)',
      'Cloudflare Free DNS, DDoS Protection, Pages & Workers (100k req/day)',
      'Vercel Hobby / Render / Railway Free Deployment Tiers',
      'MongoDB Atlas $50 Credit + Neon / Supabase Free PostgreSQL',
    ],
    eligibilityRequirements: [
      'GitHub Student Pack (for the free `.me` domain & MongoDB $50 credit).',
      'Standard GitHub account for Cloudflare Pages, Vercel, and Neon.',
    ],
    claimSteps: [
      'Claim your free `.me` domain at nc.me using your GitHub Student Pack login.',
      'Add your new domain to Cloudflare (Free plan) and copy Cloudflare nameservers into Namecheap DNS.',
      'Connect your GitHub repository to Cloudflare Pages or Vercel for instant HTTPS deployment on every push.',
      'Claim MongoDB Atlas $50 code from GitHub Pack (or create a free Neon PostgreSQL database) and add the connection string to your backend environment variables.',
    ],
    setupAndBillingGuardSteps: [
      'Turn OFF auto-renew on Namecheap immediately after claiming your free `.me` domain so you are not charged in year 2 unless you choose to renew.',
      'Use Cloudflare Proxy (orange cloud) for free SSL, caching, and hiding your origin server IP.',
    ],
    redditCommunityTips: [
      'r/webdev tip: Putting your `.me` portfolio on Cloudflare Pages gives unlimited bandwidth and global edge latency for $0.',
      'r/developersIndia tip: Recruiters notice custom domains (`yourname.me`) with live working projects way more than raw GitHub links.',
    ],
    recommendedSubreddits: ['r/webdev', 'r/developersIndia', 'r/GithubStudentPack'],
    lastVerifiedLabel: 'Verified 2026',
  },
  {
    slug: 'aws-educate-activate-student-credits',
    title: 'AWS Educate, Cloud Clubs & AWS Activate ($1,000 Credits)',
    provider: 'Amazon Web Services (AWS)',
    category: 'cloud-servers',
    benefitHeadline: 'Free Hands-On AWS Labs + Up to $1,000 Startup/Project Credits',
    estimatedValueUsd: 1000,
    creditCardRequired: false,
    eduEmailRequired: false,
    verificationMethod: 'AWS Educate Account / AWS Activate Founders Application',
    officialUrl: 'https://aws.amazon.com/education/awseducate/',
    summary:
      'Learn EC2, S3, Lambda, and Bedrock inside free sandbox labs without a credit card via AWS Educate, plus claim $1,000 in real AWS Activate Founders credits when building a college startup or hackathon product.',
    includedModelsOrResources: [
      'AWS Educate Free Self-Paced Cloud Labs (No card required)',
      'AWS Free Tier (12 months EC2 t2.micro/t3.micro, S3, RDS)',
      'AWS Cloud Clubs Student Community Vouchers & Exam Discounts',
      'AWS Activate Founders ($1,000 credits for student builders/startups)',
    ],
    eligibilityRequirements: [
      'AWS Educate: Open to learners 13+ with zero credit card needed.',
      'AWS Activate Founders: Self-funded student startup/project with a public website and AWS account.',
    ],
    claimSteps: [
      'Start with aws.amazon.com/education/awseducate to access free sandbox labs and cloud badges with zero billing risk.',
      'Join a nearby AWS Cloud Club on Meetup for periodic AWS credit codes and 50% certification vouchers.',
      'If building a live product/capstone startup, launch a clean landing page on your free `.me` domain and apply for AWS Activate Founders ($1,000 credit).',
    ],
    setupAndBillingGuardSteps: [
      'On standard AWS Free Tier, ALWAYS enable "AWS Free Tier Usage Alerts" and a Zero-Spend Budget (`$0.01`) before launching EC2/RDS.',
      'Avoid NAT Gateways (`~$32/mo`—NOT free tier!) and Elastic IPs left unattached.',
      'Enable MFA on the AWS root account and work inside a least-privilege IAM user.',
    ],
    redditCommunityTips: [
      'r/aws tip: If you ever get an accidental student bill from a forgotten EC2/NAT Gateway, delete the resource immediately and open an AWS Billing Support ticket—AWS routinely grants a one-time goodwill waiver to students.',
    ],
    recommendedSubreddits: ['r/aws', 'r/Btechtards', 'r/developersIndia'],
    lastVerifiedLabel: 'Verified 2026',
  },
];

export const FALLBACK_REDDIT_PERK_THREADS: RedditPerkThreadItem[] = [
  {
    redditId: 'curated_gh_pack_india',
    subreddit: 'r/Btechtards',
    title: 'How to get GitHub Student Developer Pack approved in India without a .edu email',
    excerpt:
      'Turn on campus GPS, disable VPN, set your exact ID-card name in GitHub Billing, enable 2FA, and capture your dated college ID + current semester fee receipt together.',
    permalink: 'https://www.reddit.com/r/Btechtards/search/?q=github+student+developer+pack&sort=top',
    upvotes: 842,
    commentCount: 164,
    topicTag: 'GitHub Pack',
  },
  {
    redditId: 'curated_oci_free_vps',
    subreddit: 'r/selfhosted',
    title: 'Oracle Cloud Always Free 4 OCPU / 24GB RAM ARM VPS — Upgrade to PAYG to fix Out of Capacity',
    excerpt:
      'Upgrading Free Tier to Pay-As-You-Go keeps all Always Free limits ($0/month for up to 4 Ampere OCPUs, 24GB RAM, 200GB storage) while instantly solving Mumbai/Hyderabad capacity errors.',
    permalink: 'https://www.reddit.com/r/selfhosted/search/?q=oracle+cloud+always+free+payg&sort=top',
    upvotes: 1420,
    commentCount: 318,
    topicTag: 'Cloud Servers',
  },
  {
    redditId: 'curated_free_llm_stack',
    subreddit: 'r/LocalLLaMA',
    title: 'Best zero-cost paid-model API stack for students: GitHub Models + Gemini AI Studio + Groq + OpenRouter :free',
    excerpt:
      'Combine VS Code + Cline/Continue with Google AI Studio free tier, GitHub Models PAT, and Groq API to build full AI projects and coding workflows with zero monthly subscription.',
    permalink: 'https://www.reddit.com/r/LocalLLaMA/search/?q=free+api+student+openrouter+groq&sort=top',
    upvotes: 965,
    commentCount: 207,
    topicTag: 'AI Models',
  },
  {
    redditId: 'curated_azure_no_card',
    subreddit: 'r/developersIndia',
    title: 'Free cloud servers for Indian college students without international credit cards (Azure $100 + Render + Cloudflare)',
    excerpt:
      'Verify GitHub Student Pack first, then sign into Azure for Students via GitHub to claim $100 credit with zero credit card, paired with Cloudflare Pages & Neon Postgres.',
    permalink: 'https://www.reddit.com/r/developersIndia/search/?q=azure+students+free+credits+cloud&sort=top',
    upvotes: 615,
    commentCount: 112,
    topicTag: 'No-Card Cloud',
  },
];

export interface StudentPerksSummary {
  totalPerks: number;
  totalEstimatedValueUsd: number;
  claimedCount: number;
  claimedValueUsd: number;
  noCardCount: number;
  aiModelsCount: number;
  cloudServersCount: number;
}

export function calculateStudentPerksSummary(
  perks: StudentPerkPlaybook[],
  claimedSlugs: ReadonlySet<string> | string[]
): StudentPerksSummary {
  const claimedSet = claimedSlugs instanceof Set ? claimedSlugs : new Set(claimedSlugs);
  let totalEstimatedValueUsd = 0;
  let claimedValueUsd = 0;
  let claimedCount = 0;
  let noCardCount = 0;
  let aiModelsCount = 0;
  let cloudServersCount = 0;

  for (const perk of perks) {
    totalEstimatedValueUsd += perk.estimatedValueUsd;
    if (!perk.creditCardRequired) noCardCount += 1;
    if (perk.category === 'ai-models') aiModelsCount += 1;
    if (perk.category === 'cloud-servers') cloudServersCount += 1;
    if (claimedSet.has(perk.slug)) {
      claimedCount += 1;
      claimedValueUsd += perk.estimatedValueUsd;
    }
  }

  return {
    totalPerks: perks.length,
    totalEstimatedValueUsd,
    claimedCount,
    claimedValueUsd,
    noCardCount,
    aiModelsCount,
    cloudServersCount,
  };
}

export function filterStudentPerks(
  perks: StudentPerkPlaybook[],
  filters: {
    category?: 'all' | StudentPerkCategory;
    noCardOnly?: boolean;
    noEduOnly?: boolean;
    search?: string;
  }
): StudentPerkPlaybook[] {
  const q = (filters.search || '').trim().toLowerCase();
  return perks.filter((p) => {
    if (filters.category && filters.category !== 'all' && p.category !== filters.category) {
      return false;
    }
    if (filters.noCardOnly && p.creditCardRequired) {
      return false;
    }
    if (filters.noEduOnly && p.eduEmailRequired) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      p.title,
      p.provider,
      p.benefitHeadline,
      p.summary,
      p.verificationMethod,
      ...p.includedModelsOrResources,
      ...p.redditCommunityTips,
      ...p.recommendedSubreddits,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function sanitizeRedditPermalink(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'https://www.reddit.com/r/Btechtards/';
  if (trimmed.startsWith('/r/')) {
    return `https://www.reddit.com${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (host === 'www.reddit.com' || host === 'reddit.com' || host === 'old.reddit.com')
    ) {
      return `https://www.reddit.com${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Fall through to safe default
  }
  return 'https://www.reddit.com/r/Btechtards/';
}

export function buildRedditSearchQuery(topic: string): string {
  const cleaned = String(topic || '')
    .replace(/[^a-zA-Z0-9\s.+_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  if (!cleaned) {
    return 'student discount free credits AI cloud server';
  }
  const hasStudentWord = /\b(student|free|credit|discount|edu|pack)\b/i.test(cleaned);
  return hasStudentWord ? cleaned : `${cleaned} student discount free credits setup`;
}
