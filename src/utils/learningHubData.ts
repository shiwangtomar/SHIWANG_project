import type { CertificateType } from '../types/opportunity.ts';

export interface RoadmapStep {
  id: string;
  title: string;
  phase: 'Foundation' | 'Core Engineering' | 'Projects & Practice' | 'Placement Ready';
  estimatedWeeks: number;
  summary: string;
  deliverable: string;
  skills: string[];
}

export interface CareerRoadmap {
  slug: string;
  title: string;
  subtitle: string;
  accent: 'indigo' | 'emerald' | 'amber' | 'cyan' | 'rose';
  targetYears: string;
  totalWeeks: number;
  matchKeywords: string[];
  steps: RoadmapStep[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface QuizTrack {
  slug: string;
  title: string;
  category: string;
  description: string;
  estimatedMinutes: number;
  accent: 'indigo' | 'emerald' | 'amber' | 'cyan' | 'rose' | 'violet';
  questions: QuizQuestion[];
}

export const CSE_ROADMAPS: CareerRoadmap[] = [
  {
    slug: 'dsa-placements',
    title: 'DSA & Product Placement Track',
    subtitle: 'Master algorithmic problem-solving, core CS fundamentals, and online assessment speed for campus drives.',
    accent: 'indigo',
    targetYears: '2nd – 4th Year',
    totalWeeks: 18,
    matchKeywords: ['dsa', 'algorithm', 'competitive', 'c++', 'java', 'interview', 'os', 'dbms'],
    steps: [
      {
        id: 'dsa-complexity-arrays',
        title: 'Time Complexity, Arrays, Strings & Hashing',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'Two pointers, sliding window, prefix sums, and hash map frequency patterns.',
        deliverable: 'Solve 40 curated easy/medium array & string problems cleanly.',
        skills: ['Big-O Analysis', 'Sliding Window', 'Hash Maps'],
      },
      {
        id: 'dsa-linked-stacks',
        title: 'Recursion, Linked Lists, Stacks & Queues',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'Pointer manipulation, monotonic stacks, recursion trees, and backtracking templates.',
        deliverable: 'Implement LRU Cache & N-Queens from scratch.',
        skills: ['Monotonic Stack', 'Backtracking', 'Pointers'],
      },
      {
        id: 'dsa-trees-heaps',
        title: 'Binary Trees, BSTs, Tries & Priority Queues',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'DFS/BFS traversals, LCA, top-K heap problems, and autocomplete tries.',
        deliverable: 'Build a prefix-search engine with Trie + Min-Heap.',
        skills: ['Trees', 'Heaps', 'Tries'],
      },
      {
        id: 'dsa-graphs',
        title: 'Graphs: BFS/DFS, Dijkstra, Union-Find & Topo Sort',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'Shortest paths, cycle detection, MST (Kruskal/Prim), and connected components.',
        deliverable: 'Solve 25 graph modeling questions on LeetCode / Codeforces.',
        skills: ['Graphs', 'Shortest Paths', 'Disjoint Set Union'],
      },
      {
        id: 'dsa-dp-greedy',
        title: 'Dynamic Programming & Greedy Strategies',
        phase: 'Projects & Practice',
        estimatedWeeks: 4,
        summary: '1D/2D DP, knapsack, LCS/LIS, DP on trees/grids, and state compression.',
        deliverable: 'Complete 30 classical DP patterns with memoization and tabulation.',
        skills: ['Dynamic Programming', 'Greedy', 'State Optimization'],
      },
      {
        id: 'dsa-core-cs-mocks',
        title: 'OS, DBMS, CN Revision & Timed Mock OAs',
        phase: 'Placement Ready',
        estimatedWeeks: 2,
        summary: 'Deadlocks, normalization, TCP/IP, SQL queries, and 90-minute timed assessments.',
        deliverable: 'Score 80%+ across 5 UTSARANG Practice Quizzes and 3 live contests.',
        skills: ['OS', 'DBMS', 'Computer Networks', 'Mock OAs'],
      },
    ],
  },
  {
    slug: 'ai-ml-genai',
    title: 'AI, Machine Learning & GenAI Engineer',
    subtitle: 'Go from Python & linear algebra to PyTorch deep learning, RAG pipelines, and deployed LLM applications.',
    accent: 'emerald',
    targetYears: '2nd – 4th Year',
    totalWeeks: 20,
    matchKeywords: ['ai', 'machine learning', 'generative ai', 'python', 'data science', 'deep learning', 'llm'],
    steps: [
      {
        id: 'ai-python-math',
        title: 'Python, NumPy, Pandas & Applied Math',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'Vectorized NumPy operations, Pandas cleaning, probability, gradients, and matrix calculus.',
        deliverable: 'Exploratory Data Analysis notebook on a real public dataset.',
        skills: ['Python', 'NumPy', 'Pandas', 'Linear Algebra'],
      },
      {
        id: 'ai-classical-ml',
        title: 'Supervised & Unsupervised ML with Scikit-Learn',
        phase: 'Foundation',
        estimatedWeeks: 4,
        summary: 'Regression, trees, XGBoost, clustering, cross-validation, and feature engineering.',
        deliverable: 'Submit a top-30% baseline pipeline on a Kaggle competition.',
        skills: ['Scikit-Learn', 'XGBoost', 'Cross-Validation'],
      },
      {
        id: 'ai-deep-learning',
        title: 'Neural Networks, CNNs & PyTorch Training Loops',
        phase: 'Core Engineering',
        estimatedWeeks: 4,
        summary: 'Backpropagation, regularization, transfer learning, and GPU batching in PyTorch.',
        deliverable: 'Fine-tune an image or text classifier with tracked validation metrics.',
        skills: ['PyTorch', 'Deep Learning', 'CNNs'],
      },
      {
        id: 'ai-transformers-nlp',
        title: 'Transformers, Embeddings & Hugging Face Ecosystem',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'Self-attention, tokenization, LoRA/PEFT fine-tuning, and semantic vector search.',
        deliverable: 'Build a semantic search engine over B.Tech lecture notes.',
        skills: ['Transformers', 'Embeddings', 'Hugging Face'],
      },
      {
        id: 'ai-rag-agents',
        title: 'Generative AI, RAG & Structured Tool Calling',
        phase: 'Projects & Practice',
        estimatedWeeks: 3,
        summary: 'Chunking, hybrid retrieval, grounding, prompt evaluation, and function calling.',
        deliverable: 'Ship a full-stack RAG assistant with grounded citations.',
        skills: ['RAG', 'Prompt Engineering', 'Tool Calling'],
      },
      {
        id: 'ai-mlops-eval',
        title: 'Model Evaluation, Serving & Hackathon Portfolio',
        phase: 'Placement Ready',
        estimatedWeeks: 3,
        summary: 'Latency optimization, evaluation harnesses, FastAPI serving, and live demos.',
        deliverable: 'Publish 2 deployed AI projects + complete 2 verified ML certifications.',
        skills: ['MLOps', 'FastAPI', 'Evaluation'],
      },
    ],
  },
  {
    slug: 'fullstack-web',
    title: 'Full Stack Web Engineering (TypeScript)',
    subtitle: 'Build production React, Node.js, PostgreSQL, and cloud-deployed SaaS products ready for startups & internships.',
    accent: 'cyan',
    targetYears: '1st – 4th Year',
    totalWeeks: 16,
    matchKeywords: ['web', 'full stack', 'javascript', 'typescript', 'react', 'node', 'database', 'sql'],
    steps: [
      {
        id: 'fs-html-css-ts',
        title: 'Modern HTML5, Tailwind CSS & TypeScript Core',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'Semantic accessibility, Flexbox/Grid, responsive layouts, and strict TypeScript types.',
        deliverable: 'Build a responsive developer portfolio with dark/light mode.',
        skills: ['HTML5', 'Tailwind CSS', 'TypeScript'],
      },
      {
        id: 'fs-react-state',
        title: 'React 19 Architecture, Hooks & Client State',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'Component composition, custom hooks, optimistic updates, forms, and error boundaries.',
        deliverable: 'Create an interactive dashboard with live search and filters.',
        skills: ['React', 'Custom Hooks', 'Accessibility'],
      },
      {
        id: 'fs-node-api',
        title: 'Node.js, Express REST APIs & Input Validation',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'REST design, middleware, error handling, pagination, rate limiting, and testing.',
        deliverable: 'Ship a documented REST API with automated route tests.',
        skills: ['Node.js', 'Express', 'REST APIs'],
      },
      {
        id: 'fs-postgres-orm',
        title: 'PostgreSQL Schema Design, Joins & Transactions',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'Normalization, indexes, foreign keys, Drizzle/Prisma ORM, and ACID transactions.',
        deliverable: 'Design a multi-table relational backend with zero N+1 queries.',
        skills: ['PostgreSQL', 'SQL', 'Drizzle ORM'],
      },
      {
        id: 'fs-auth-security',
        title: 'Authentication, RBAC & OWASP Web Security',
        phase: 'Projects & Practice',
        estimatedWeeks: 2,
        summary: 'Password hashing (scrypt/Argon2), OAuth/JWT, CSRF/XSS defense, and SSRF guards.',
        deliverable: 'Add role-based access control and audit all API inputs.',
        skills: ['Auth', 'RBAC', 'Web Security'],
      },
      {
        id: 'fs-deploy-ci',
        title: 'Docker, CI/CD, Performance & Live Internship App',
        phase: 'Placement Ready',
        estimatedWeeks: 2,
        summary: 'Production builds, caching, observability, and writing crisp engineering READMEs.',
        deliverable: 'Deploy a live full-stack app and submit to 1 hackathon + 5 internships.',
        skills: ['Docker', 'CI/CD', 'Deployment'],
      },
    ],
  },
  {
    slug: 'cloud-devops',
    title: 'Cloud Computing & DevOps Engineer',
    subtitle: 'Learn Linux internals, Docker, Kubernetes, Terraform, and CI/CD automation across AWS & Google Cloud.',
    accent: 'amber',
    targetYears: '2nd – 4th Year',
    totalWeeks: 16,
    matchKeywords: ['cloud', 'devops', 'linux', 'docker', 'kubernetes', 'aws', 'gcp', 'networking'],
    steps: [
      {
        id: 'cd-linux-bash',
        title: 'Linux Administration, Shell Scripting & Git Workflows',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'Processes, systemd, permissions, SSH, Bash automation, and trunk-based Git.',
        deliverable: 'Write automated backup & log-parsing Bash scripts on Linux.',
        skills: ['Linux', 'Bash', 'SSH', 'Git'],
      },
      {
        id: 'cd-networking-dns',
        title: 'Networking Fundamentals: DNS, TLS, Proxies & Firewalls',
        phase: 'Foundation',
        estimatedWeeks: 2,
        summary: 'CIDR/VPC subnets, load balancers, Nginx reverse proxy, and HTTPS certificates.',
        deliverable: 'Configure Nginx reverse proxy with TLS termination.',
        skills: ['VPC', 'DNS', 'Nginx', 'TLS'],
      },
      {
        id: 'cd-docker-containers',
        title: 'Docker Multi-Stage Builds & Container Networking',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'Minimal base images, Docker Compose, health checks, and non-root security.',
        deliverable: 'Containerize a full-stack React + API + PostgreSQL stack.',
        skills: ['Docker', 'Docker Compose', 'Container Security'],
      },
      {
        id: 'cd-cicd-actions',
        title: 'CI/CD Pipelines with GitHub Actions',
        phase: 'Core Engineering',
        estimatedWeeks: 2,
        summary: 'Automated lint/test/build workflows, artifact signing, and zero-downtime deploys.',
        deliverable: 'Set up automated PR checks and deployment pipeline on GitHub.',
        skills: ['GitHub Actions', 'CI/CD', 'Automation'],
      },
      {
        id: 'cd-k8s-iac',
        title: 'Kubernetes & Infrastructure as Code (Terraform)',
        phase: 'Projects & Practice',
        estimatedWeeks: 4,
        summary: 'Pods, Deployments, Ingress, ConfigMaps, autoscaling, and declarative Terraform.',
        deliverable: 'Provision a reproducible staging environment with Terraform.',
        skills: ['Kubernetes', 'Terraform', 'IaC'],
      },
      {
        id: 'cd-observability',
        title: 'Monitoring, Logging & Cloud Certification Prep',
        phase: 'Placement Ready',
        estimatedWeeks: 2,
        summary: 'Prometheus/Grafana metrics, structured logs, SLOs, and AWS/GCP badge completion.',
        deliverable: 'Complete a verified Cloud/DevOps free certification + architecture case study.',
        skills: ['Observability', 'SRE', 'Cloud Architecture'],
      },
    ],
  },
  {
    slug: 'cybersecurity-appsec',
    title: 'Cybersecurity & Ethical Hacking Track',
    subtitle: 'Master network defense, OWASP Top 10, Linux security, CTF problem-solving, and secure code auditing.',
    accent: 'rose',
    targetYears: '1st – 4th Year',
    totalWeeks: 16,
    matchKeywords: ['cybersecurity', 'ethical hacking', 'networking', 'security', 'linux', 'owasp'],
    steps: [
      {
        id: 'sec-net-linux',
        title: 'TCP/IP Packet Analysis, Wireshark & Linux Hardening',
        phase: 'Foundation',
        estimatedWeeks: 3,
        summary: 'OSI layers, HTTP/TLS handshakes, Wireshark filters, and Linux file/user permissions.',
        deliverable: 'Analyze 5 sample PCAP captures to identify suspicious traffic.',
        skills: ['TCP/IP', 'Wireshark', 'Linux Security'],
      },
      {
        id: 'sec-crypto-auth',
        title: 'Applied Cryptography, PKI & Auth Protocols',
        phase: 'Foundation',
        estimatedWeeks: 2,
        summary: 'Symmetric/asymmetric encryption, hashing, salting, JWT pitfalls, and OAuth 2.0.',
        deliverable: 'Audit an auth flow for weak tokens and password storage flaws.',
        skills: ['Cryptography', 'PKI', 'OAuth 2.0'],
      },
      {
        id: 'sec-owasp-web',
        title: 'OWASP Top 10 Web Vulnerabilities & Defense',
        phase: 'Core Engineering',
        estimatedWeeks: 4,
        summary: 'SQLi, XSS, CSRF, IDOR, SSRF, broken access control, and parameterized remediation.',
        deliverable: 'Complete 15 PortSwigger Web Security Academy labs.',
        skills: ['OWASP Top 10', 'AppSec', 'Secure Coding'],
      },
      {
        id: 'sec-ctf-labs',
        title: 'TryHackMe / PicoCTF Hands-On Labs & Recon',
        phase: 'Core Engineering',
        estimatedWeeks: 3,
        summary: 'Enumeration, Burp Suite basics, privilege escalation fundamentals, and writeups.',
        deliverable: 'Publish 5 ethical CTF writeups demonstrating root-cause fixes.',
        skills: ['CTF', 'Burp Suite', 'Enumeration'],
      },
      {
        id: 'sec-soc-siem',
        title: 'Blue Team Detection, Log Triage & Threat Modeling',
        phase: 'Projects & Practice',
        estimatedWeeks: 2,
        summary: 'STRIDE threat modeling, SIEM alert triage, and incident response playbooks.',
        deliverable: 'Write a STRIDE threat model for a student web application.',
        skills: ['Threat Modeling', 'Blue Team', 'Incident Response'],
      },
      {
        id: 'sec-cert-ready',
        title: 'Cisco NetAcad / ISC2 Prep & Security Portfolio',
        phase: 'Placement Ready',
        estimatedWeeks: 2,
        summary: 'Complete a verified cybersecurity free certification and contribute to open-source security.',
        deliverable: 'Earn Cisco Junior Cybersecurity or ISC2 CC prep badge.',
        skills: ['Security Auditing', 'Compliance', 'Certifications'],
      },
    ],
  },
];

export const CSE_QUIZZES: QuizTrack[] = [
  {
    slug: 'dsa-algorithms',
    title: 'DSA & Algorithms Sprint',
    category: 'DSA & Competitive Programming',
    description:
      'Placement-level questions on complexity, graphs, trees, heaps, tries, sliding window, and dynamic programming.',
    estimatedMinutes: 10,
    accent: 'indigo',
    questions: [
      {
        id: 'dsa-q1',
        prompt:
          'What is the worst-case time complexity of inserting n elements one by one into an initially empty binary heap vs. building a heap bottom-up with Floyd’s algorithm?',
        options: [
          'O(n log n) for repeated insertion; O(n) for bottom-up build',
          'O(n) for repeated insertion; O(n log n) for bottom-up build',
          'O(n log n) for both approaches',
          'O(n) for both approaches',
        ],
        correctIndex: 0,
        explanation:
          'Each single insertion can sift up O(log n) levels so n insertions take O(n log n), while bottom-up heapify sums n/2^h * h = O(n).',
        difficulty: 'Intermediate',
      },
      {
        id: 'dsa-q2',
        prompt:
          'Which graph algorithm correctly finds shortest paths from a single source when negative edge weights exist (with no negative cycles)?',
        options: [
          'Dijkstra’s algorithm with a min-heap',
          'Bellman-Ford algorithm',
          'Prim’s algorithm',
          'Breadth-First Search (BFS)',
        ],
        correctIndex: 1,
        explanation:
          'Dijkstra assumes greedy finalized distances are optimal and fails on negative edges; Bellman-Ford relaxes all edges V-1 times and handles negative weights.',
        difficulty: 'Beginner',
      },
      {
        id: 'dsa-q3',
        prompt:
          'What is the amortized time complexity per operation of Disjoint Set Union (Union-Find) using both path compression and union by rank?',
        options: ['O(log n)', 'O(sqrt(n))', 'O(α(n)) — inverse Ackermann', 'O(log log n)'],
        correctIndex: 2,
        explanation:
          'Combining path compression and union by rank yields O(α(n)) amortized time, which is <= 4 for all practical input sizes.',
        difficulty: 'Intermediate',
      },
      {
        id: 'dsa-q4',
        prompt:
          'Which traversal of a Binary Search Tree (BST) always produces keys in non-decreasing sorted order?',
        options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
        correctIndex: 1,
        explanation:
          'Inorder traversal visits Left -> Root -> Right, visiting every smaller key before the root and every larger key after.',
        difficulty: 'Beginner',
      },
      {
        id: 'dsa-q5',
        prompt:
          'In the 0/1 Knapsack problem with n items and capacity W, how can standard O(nW) space DP be reduced to O(W) space?',
        options: [
          'Iterate capacity w from 0 to W in the inner loop',
          'Iterate capacity w from W down to weight[i] in the inner loop',
          'Sort items by value/weight ratio and use a greedy array',
          'Use two queues instead of an array',
        ],
        correctIndex: 1,
        explanation:
          'Iterating w backwards from W down to weight[i] ensures dp[w - weight[i]] still holds the previous row value (0/1 choice, not unbounded).',
        difficulty: 'Advanced',
      },
      {
        id: 'dsa-q6',
        prompt:
          'What is the optimal time complexity to find the Next Greater Element for every element in an array of size n?',
        options: ['O(n^2)', 'O(n log n)', 'O(n) using a Monotonic Stack', 'O(log n)'],
        correctIndex: 2,
        explanation:
          'Every element is pushed onto and popped from the monotonic decreasing stack at most once, yielding O(n) total time.',
        difficulty: 'Intermediate',
      },
      {
        id: 'dsa-q7',
        prompt:
          'Which algorithm computes the Minimum Spanning Tree (MST) by sorting all edges by weight and adding non-cycle edges via Union-Find?',
        options: ['Dijkstra’s algorithm', 'Kruskal’s algorithm', 'Floyd-Warshall', 'Kahn’s algorithm'],
        correctIndex: 1,
        explanation:
          'Kruskal’s greedy algorithm sorts edges in O(E log E) and uses Disjoint Set Union to reject cycle-forming edges.',
        difficulty: 'Beginner',
      },
      {
        id: 'dsa-q8',
        prompt:
          'Why does a standard variable-size Sliding Window fail when finding the longest subarray with sum = K if the array contains negative integers?',
        options: [
          'Negative numbers cannot be stored in prefix arrays',
          'Shrinking the left pointer no longer monotonically decreases the window sum',
          'Sliding window only works on sorted strings',
          'Two pointers require O(n^2) memory for negatives',
        ],
        correctIndex: 1,
        explanation:
          'Removing a negative number from the left actually INCREASES the window sum, breaking monotonicity; use Prefix Sum + HashMap instead.',
        difficulty: 'Intermediate',
      },
      {
        id: 'dsa-q9',
        prompt:
          'What is the time complexity of finding the Longest Increasing Subsequence (LIS) using Patience Sorting + Binary Search?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)'],
        correctIndex: 1,
        explanation:
          'Maintaining a sorted `tails` array and binary searching `lower_bound` for each of the n elements takes O(n log n).',
        difficulty: 'Intermediate',
      },
      {
        id: 'dsa-q10',
        prompt:
          'What data structure combination powers an LRU Cache with O(1) `get` and O(1) `put`?',
        options: [
          'Min-Heap + Singly Linked List',
          'Hash Map + Doubly Linked List',
          'Balanced BST + Stack',
          'Trie + Circular Queue',
        ],
        correctIndex: 1,
        explanation:
          'The Hash Map locates nodes in O(1), while the Doubly Linked List detaches and moves nodes to the head/tail in O(1).',
        difficulty: 'Beginner',
      },
    ],
  },
  {
    slug: 'operating-systems',
    title: 'Operating Systems Core',
    category: 'Core CSE Fundamentals',
    description:
      'GATE & SDE interview questions on scheduling, virtual memory, deadlocks, paging, IPC, and concurrency.',
    estimatedMinutes: 10,
    accent: 'emerald',
    questions: [
      {
        id: 'os-q1',
        prompt:
          'Which of the following is NOT one of the four Coffman necessary conditions for a deadlock?',
        options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'],
        correctIndex: 2,
        explanation:
          'Deadlock requires NO Preemption (resources cannot be forcibly taken away), along with Mutual Exclusion, Hold and Wait, and Circular Wait.',
        difficulty: 'Beginner',
      },
      {
        id: 'os-q2',
        prompt: 'What is Belady’s Anomaly in virtual memory page replacement?',
        options: [
          'Increasing page frames causes an increase in page faults for FIFO replacement',
          'TLB misses increase when page size grows',
          'LRU uses more disk I/O than Optimal under high locality',
          'Thrashing disappears when multiprogramming degree increases',
        ],
        correctIndex: 0,
        explanation:
          'Because FIFO does not satisfy the stack inclusion property, allocating more frames can counterintuitively produce more page faults.',
        difficulty: 'Intermediate',
      },
      {
        id: 'os-q3',
        prompt:
          'What is the primary architectural difference between a process and a thread within the same process?',
        options: [
          'Threads share heap, code, and open files, while each thread keeps its own stack and registers',
          'Threads have completely isolated virtual address spaces',
          'Processes cannot communicate with each other via IPC',
          'Threads cannot run concurrently on multi-core CPUs',
        ],
        correctIndex: 0,
        explanation:
          'Threads inside one process share address space (code, data, heap, file descriptors) but maintain independent program counters, registers, and stacks.',
        difficulty: 'Beginner',
      },
      {
        id: 'os-q4',
        prompt:
          'Why does a Translation Lookaside Buffer (TLB) dramatically speed up virtual-to-physical address translation?',
        options: [
          'It compresses page frames in swap space',
          'It caches recent virtual-to-physical page table mappings in fast associative hardware',
          'It replaces RAM with CPU registers',
          'It eliminates the need for page tables completely',
        ],
        correctIndex: 1,
        explanation:
          'On a TLB hit, address translation avoids an extra memory access to the page table in RAM.',
        difficulty: 'Intermediate',
      },
      {
        id: 'os-q5',
        prompt:
          'Which synchronization issue occurs when a high-priority task waits for a lock held by a low-priority task that keeps getting preempted by medium-priority tasks?',
        options: ['Livelock', 'Priority Inversion', 'False Sharing', 'Context Thrashing'],
        correctIndex: 1,
        explanation:
          'Priority Inversion can be mitigated via Priority Inheritance, temporarily boosting the lock-holding low-priority task.',
        difficulty: 'Advanced',
      },
      {
        id: 'os-q6',
        prompt: 'Which CPU scheduling algorithm minimizes the average waiting time for a given set of ready processes?',
        options: ['First-Come First-Served (FCFS)', 'Shortest Job First (SJF / SRTF)', 'Round Robin', 'Random Scheduling'],
        correctIndex: 1,
        explanation:
          'SJF (and its preemptive variant SRTF) is provably optimal for minimizing average waiting time, though it can starve long jobs.',
        difficulty: 'Beginner',
      },
      {
        id: 'os-q7',
        prompt: 'What is a "Zombie Process" in Unix/Linux?',
        options: [
          'A process consuming 100% CPU in an infinite loop',
          'A terminated child process whose exit status has not yet been reaped by its parent via wait()',
          'A background daemon running as root',
          'A process swapped out to disk permanently',
        ],
        correctIndex: 1,
        explanation:
          'A zombie retains only its PID and exit code entry in the process table until the parent calls `wait()` / `waitpid()`.',
        difficulty: 'Intermediate',
      },
      {
        id: 'os-q8',
        prompt: 'How does Copy-on-Write (CoW) optimize the Unix `fork()` system call?',
        options: [
          'It skips allocating a new PID for the child',
          'Parent and child share physical memory pages read-only until either writes, copying only modified pages',
          'It writes all RAM pages to disk before returning',
          'It disables virtual memory translation in child processes',
        ],
        correctIndex: 1,
        explanation:
          'Copy-on-Write avoids duplicating the entire parent address space when `fork()` is immediately followed by `exec()`.',
        difficulty: 'Intermediate',
      },
      {
        id: 'os-q9',
        prompt: 'What causes Thrashing in a virtual memory operating system?',
        options: [
          'Too few processes in the ready queue',
          'Combined working sets of active processes exceed physical RAM, causing continuous page swapping',
          'Disk sectors being fragmented sequentially',
          'Using an SSD instead of an HDD',
        ],
        correctIndex: 1,
        explanation:
          'When active processes lack enough frames for their working sets, page faults spike and CPU utilization collapses.',
        difficulty: 'Beginner',
      },
      {
        id: 'os-q10',
        prompt: 'What is the key conceptual difference between a Mutex and a Binary Semaphore?',
        options: [
          'A Mutex has ownership (only the acquiring thread should unlock it), whereas a Semaphore can be signaled by another thread',
          'Semaphores can only run in kernel mode',
          'Mutexes cannot block sleeping threads',
          'Binary semaphores allow 2 threads in a critical section simultaneously',
        ],
        correctIndex: 0,
        explanation:
          'Mutexes enforce mutual exclusion with ownership (enabling priority inheritance), while semaphores are general signaling/counting primitives.',
        difficulty: 'Intermediate',
      },
    ],
  },
  {
    slug: 'dbms-sql',
    title: 'DBMS & SQL Mastery',
    category: 'Database Management',
    description:
      'Test indexing, ACID transactions, normalization, MVCC, and PostgreSQL query behavior.',
    estimatedMinutes: 10,
    accent: 'cyan',
    questions: [
      {
        id: 'db-q1',
        prompt:
          'Which ACID property guarantees that a committed transaction’s changes survive a sudden power loss or server crash?',
        options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
        correctIndex: 3,
        explanation:
          'Durability ensures committed data is persisted to non-volatile storage (typically via Write-Ahead Logging / WAL).',
        difficulty: 'Beginner',
      },
      {
        id: 'db-q2',
        prompt:
          'Why do relational databases like PostgreSQL default to B+ Trees (or B-Trees) rather than Hash Indexes for general-purpose indexing?',
        options: [
          'Hash indexes cannot store strings',
          'B-Trees efficiently support range queries (<, >, BETWEEN) and ORDER BY in addition to equality lookups',
          'B-Trees always take O(1) disk reads regardless of table size',
          'Hash indexes are forbidden in SQL-99',
        ],
        correctIndex: 1,
        explanation:
          'B-Tree indexes keep keys ordered, making range scans, prefix LIKE searches, and sorted reads fast.',
        difficulty: 'Intermediate',
      },
      {
        id: 'db-q3',
        prompt:
          'A relation is in 3NF, and every determinant is a candidate key. Which normal form does this strictly define?',
        options: ['1NF', '2NF', 'BCNF (Boyce-Codd Normal Form)', '4NF'],
        correctIndex: 2,
        explanation:
          'BCNF strengthens 3NF by requiring that for every non-trivial functional dependency X -> Y, X must be a superkey.',
        difficulty: 'Intermediate',
      },
      {
        id: 'db-q4',
        prompt: 'In SQL, what is the key difference between WHERE and HAVING clauses?',
        options: [
          'WHERE filters rows before GROUP BY aggregation; HAVING filters grouped results after aggregation',
          'HAVING is faster than WHERE for indexed columns',
          'WHERE can use COUNT(*) directly, while HAVING cannot',
          'They are identical aliases in PostgreSQL',
        ],
        correctIndex: 0,
        explanation:
          'WHERE eliminates individual rows prior to grouping, whereas HAVING filters groups based on aggregate functions like COUNT() or AVG().',
        difficulty: 'Beginner',
      },
      {
        id: 'db-q5',
        prompt:
          'What anomaly happens when Transaction A reads a set of rows matching a WHERE condition, Transaction B inserts a new matching row and commits, and Transaction A re-runs the same query seeing the extra row?',
        options: ['Dirty Read', 'Phantom Read', 'Lost Update', 'Write Skew'],
        correctIndex: 1,
        explanation:
          'A Phantom Read occurs when newly inserted/deleted rows appear in repeated range queries inside the same transaction.',
        difficulty: 'Advanced',
      },
      {
        id: 'db-q6',
        prompt:
          'A table has a composite B-Tree index on `(department_id, salary)`. Which query CANNOT efficiently use the leftmost prefix of this index?',
        options: [
          'WHERE department_id = 5',
          'WHERE department_id = 5 AND salary > 80000',
          'WHERE salary > 80000',
          'WHERE department_id = 5 ORDER BY salary DESC',
        ],
        correctIndex: 2,
        explanation:
          'Because the index is ordered first by `department_id`, filtering solely on `salary` skips the leading key and typically falls back to a sequential scan.',
        difficulty: 'Intermediate',
      },
      {
        id: 'db-q7',
        prompt: 'What is a "Covering Index" (enabling an Index-Only Scan) in PostgreSQL?',
        options: [
          'An index automatically created on every column in the table',
          'An index that contains all columns needed by a query so the engine avoids fetching heap table pages',
          'An index encrypted with AES-256',
          'A temporary index dropped at transaction commit',
        ],
        correctIndex: 1,
        explanation:
          'When every filtered and selected column is present in the index (or `INCLUDE` clause), the DB answers directly from the index.',
        difficulty: 'Intermediate',
      },
      {
        id: 'db-q8',
        prompt: 'How does MVCC (Multi-Version Concurrency Control) improve read/write concurrency in PostgreSQL?',
        options: [
          'It locks the entire table on every SELECT statement',
          'It maintains row snapshots so readers do not block writers and writers do not block readers',
          'It stores all tables strictly in browser memory',
          'It disables ACID isolation checks',
        ],
        correctIndex: 1,
        explanation:
          'Each transaction sees a consistent snapshot of committed row versions, avoiding shared read locks against concurrent writers.',
        difficulty: 'Intermediate',
      },
      {
        id: 'db-q9',
        prompt: 'What is the difference between `DELETE FROM logs;` and `TRUNCATE TABLE logs;`?',
        options: [
          'TRUNCATE deletes rows one by one firing per-row triggers; DELETE drops the table schema',
          'DELETE removes rows individually (supports WHERE & row triggers); TRUNCATE rapidly deallocates table data pages and resets storage',
          'TRUNCATE cannot be rolled back inside a PostgreSQL transaction',
          'They execute identically under the hood',
        ],
        correctIndex: 1,
        explanation:
          'DELETE scans and logs every row deletion; TRUNCATE quickly reclaims all pages (and in PostgreSQL, TRUNCATE is actually transactional!).',
        difficulty: 'Beginner',
      },
      {
        id: 'db-q10',
        prompt: 'Which isolation level is the default in PostgreSQL?',
        options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
        correctIndex: 1,
        explanation:
          'PostgreSQL defaults to Read Committed, preventing dirty reads while giving each statement a fresh committed snapshot.',
        difficulty: 'Beginner',
      },
    ],
  },
  {
    slug: 'computer-networks',
    title: 'Computer Networks & Security',
    category: 'Computer Networking',
    description: 'TCP/UDP, HTTP/TLS, DNS, CIDR subnetting, routing, and OWASP security essentials.',
    estimatedMinutes: 10,
    accent: 'amber',
    questions: [
      {
        id: 'cn-q1',
        prompt: 'What is the exact three-way handshake sequence used to establish a TCP connection?',
        options: [
          'ACK -> SYN -> FIN',
          'SYN -> SYN-ACK -> ACK',
          'HELLO -> TLS -> READY',
          'SYN -> ACK -> SYN-ACK',
        ],
        correctIndex: 1,
        explanation:
          'The client sends SYN, the server replies SYN-ACK, and the client confirms with ACK to synchronize sequence numbers.',
        difficulty: 'Beginner',
      },
      {
        id: 'cn-q2',
        prompt:
          'Which HTTP status code specifically indicates the client is authenticated, but lacks permission to perform the requested action?',
        options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '409 Conflict'],
        correctIndex: 1,
        explanation:
          '401 means missing or invalid authentication; 403 means identity is known but authorization (e.g. admin role) is denied.',
        difficulty: 'Beginner',
      },
      {
        id: 'cn-q3',
        prompt: 'How many usable host IPv4 addresses exist in a /26 subnet?',
        options: ['64', '62', '30', '126'],
        correctIndex: 1,
        explanation:
          'A /26 subnet has 32 - 26 = 6 host bits -> 2^6 = 64 total addresses minus network and broadcast addresses = 62 usable hosts.',
        difficulty: 'Intermediate',
      },
      {
        id: 'cn-q4',
        prompt:
          'Which defense is the primary mitigation against Server-Side Request Forgery (SSRF) when a backend fetches user-supplied URLs?',
        options: [
          'Base64-encoding the URL string before fetching',
          'Restricting protocol to http/https and blocking loopback, link-local (169.254.169.254), and private IP ranges on every request and redirect',
          'Using HTTP POST instead of GET',
          'Setting CORS headers on the API response',
        ],
        correctIndex: 1,
        explanation:
          'SSRF happens server-side (CORS does not stop it); validating schemes and rejecting private/metadata IP ranges prevents internal network access.',
        difficulty: 'Intermediate',
      },
      {
        id: 'cn-q5',
        prompt:
          'Why does HTTPS/TLS use asymmetric cryptography during the handshake and symmetric cryptography for the rest of the session?',
        options: [
          'Symmetric keys cannot encrypt JSON payloads',
          'Asymmetric crypto safely authenticates & establishes a shared session key, while symmetric crypto encrypts bulk traffic orders of magnitude faster',
          'Browsers only support RSA for payloads under 1 MB',
          'Symmetric crypto is only used by UDP',
        ],
        correctIndex: 1,
        explanation:
          'Hybrid TLS combines safe key exchange (ECDHE/RSA) with fast symmetric ciphers (AES-GCM/ChaCha20) for high-throughput data transfer.',
        difficulty: 'Intermediate',
      },
      {
        id: 'cn-q6',
        prompt: 'Which transport protocol does HTTP/3 (QUIC) run on top of to eliminate TCP head-of-line blocking?',
        options: ['ICMP', 'UDP', 'SCTP', 'ARP'],
        correctIndex: 1,
        explanation:
          'QUIC builds encrypted, multiplexed independent streams on top of UDP so one dropped packet only stalls its own stream.',
        difficulty: 'Intermediate',
      },
      {
        id: 'cn-q7',
        prompt: 'Which DNS record maps a domain name directly to an IPv4 address vs an alias to another domain name?',
        options: [
          'MX for IPv4; TXT for alias',
          'A for IPv4; CNAME for domain alias',
          'AAAA for IPv4; PTR for alias',
          'NS for IPv4; SRV for alias',
        ],
        correctIndex: 1,
        explanation:
          '`A` records map hostnames to IPv4 (`AAAA` for IPv6), while `CNAME` aliases one hostname to another canonical hostname.',
        difficulty: 'Beginner',
      },
      {
        id: 'cn-q8',
        prompt: 'What does the `HttpOnly` flag on a session cookie specifically protect against?',
        options: [
          'Sending the cookie over HTTPS',
          'Client-side JavaScript (`document.cookie`) reading the cookie during an XSS attack',
          'SQL injection in login forms',
          'DNS cache poisoning',
        ],
        correctIndex: 1,
        explanation:
          'Setting `HttpOnly` prevents browser JavaScript from accessing session cookies even if an XSS payload executes.',
        difficulty: 'Beginner',
      },
      {
        id: 'cn-q9',
        prompt: 'At which layer of the OSI model do IP routing and ARP/MAC switching operate respectively?',
        options: [
          'Layer 4 (Transport) and Layer 7 (Application)',
          'Layer 3 (Network) for IP routing; Layer 2 (Data Link) for MAC switching',
          'Layer 1 (Physical) for IP; Layer 3 (Network) for MAC',
          'Both operate at Layer 5 (Session)',
        ],
        correctIndex: 1,
        explanation:
          'Routers forward IP packets at OSI Layer 3 (Network), whereas Ethernet switches forward MAC frames at OSI Layer 2 (Data Link).',
        difficulty: 'Beginner',
      },
      {
        id: 'cn-q10',
        prompt: 'In TCP Congestion Control, how does the congestion window (`cwnd`) grow during Slow Start vs Congestion Avoidance?',
        options: [
          'Linearly in Slow Start; exponentially in Congestion Avoidance',
          'Exponentially (doubles every RTT) in Slow Start until ssthresh; linearly (+1 MSS per RTT) in Congestion Avoidance',
          'Stays fixed at 64 KB throughout',
          'Halves every RTT in Slow Start',
        ],
        correctIndex: 1,
        explanation:
          'Slow Start probes available bandwidth exponentially up to `ssthresh`, then switches to additive linear increase in Congestion Avoidance.',
        difficulty: 'Advanced',
      },
    ],
  },
  {
    slug: 'python-ai-ml',
    title: 'Python, AI & GenAI Readiness',
    category: 'Artificial Intelligence and Machine Learning',
    description:
      'Evaluate ML generalization, transformers, RAG accuracy, evaluation metrics, and Python engineering.',
    estimatedMinutes: 10,
    accent: 'violet',
    questions: [
      {
        id: 'ai-q1',
        prompt:
          'Your neural network achieves 99.2% training accuracy but only 68.4% validation accuracy. What is the primary issue and best immediate remedy?',
        options: [
          'Underfitting — increase model depth and remove regularization',
          'Overfitting — add regularization/dropout, gather more data, or use early stopping',
          'Vanishing gradient — decrease batch size to 1',
          'Data leakage — train for 10x more epochs',
        ],
        correctIndex: 1,
        explanation:
          'A large gap between training and validation accuracy is classic overfitting; regularization, data augmentation, or early stopping improves generalization.',
        difficulty: 'Beginner',
      },
      {
        id: 'ai-q2',
        prompt:
          'For a highly imbalanced binary classifier (e.g. 0.5% fraud cases), why is Accuracy a misleading metric compared to Precision/Recall or PR-AUC?',
        options: [
          'A trivial model predicting "not fraud" for every input still achieves 99.5% accuracy while catching 0% of fraud',
          'Accuracy cannot be computed on binary labels',
          'Precision always equals Accuracy on imbalanced datasets',
          'Recall ignores false negatives',
        ],
        correctIndex: 0,
        explanation:
          'Class imbalance inflates accuracy; Precision, Recall, F1, and PR-AUC reveal whether the minority positive class is actually detected.',
        difficulty: 'Beginner',
      },
      {
        id: 'ai-q3',
        prompt:
          'In Retrieval-Augmented Generation (RAG), what is the primary purpose of retrieving top-k grounded chunks before generating an answer?',
        options: [
          'To retrain the LLM weights on every user request',
          'To supply up-to-date, verifiable external context so the model reduces hallucinations and cites real sources',
          'To compress images into audio tokens',
          'To disable temperature sampling permanently',
        ],
        correctIndex: 1,
        explanation:
          'RAG grounds generation in verified external documents at inference time without expensive weight retraining.',
        difficulty: 'Beginner',
      },
      {
        id: 'ai-q4',
        prompt:
          'In Python, what is the pitfall of using a mutable default argument like `def add_item(x, items=[]):`?',
        options: [
          'Python raises a SyntaxError immediately',
          'The default list is created once at function definition time and shared across subsequent calls',
          'Lists cannot be passed as default parameters in Python 3',
          'It copies the entire list on every call, causing O(n^2) memory usage',
        ],
        correctIndex: 1,
        explanation:
          'Default argument objects are evaluated once when `def` runs; use `items=None` and initialize `if items is None: items = []` inside the function.',
        difficulty: 'Intermediate',
      },
      {
        id: 'ai-q5',
        prompt:
          'In Transformer self-attention, why is the dot product QK^T divided by sqrt(d_k) before applying softmax?',
        options: [
          'To convert token IDs into floating point numbers',
          'To prevent large dot-product magnitudes from pushing softmax into regions with near-zero gradients',
          'To reduce memory complexity from O(n^2) to O(n)',
          'To mask out future tokens in the encoder',
        ],
        correctIndex: 1,
        explanation:
          'Scaling by 1/sqrt(d_k) keeps dot-product variance near 1 so softmax does not saturate and gradients flow cleanly.',
        difficulty: 'Advanced',
      },
      {
        id: 'ai-q6',
        prompt: 'What is the main effect of L1 (Lasso) regularization compared to L2 (Ridge) regularization?',
        options: [
          'L1 drives many feature weights to exact zero (producing sparse feature selection), while L2 shrinks weights smoothly toward zero',
          'L2 produces sparser models than L1',
          'L1 can only be applied to decision trees',
          'Neither affects overfitting',
        ],
        correctIndex: 0,
        explanation:
          'The diamond-shaped L1 penalty corners intersect loss contours on axes, zeroing irrelevant feature weights.',
        difficulty: 'Intermediate',
      },
      {
        id: 'ai-q7',
        prompt: 'What is "Data Leakage" in a Machine Learning pipeline?',
        options: [
          'Fitting a StandardScaler or PCA on the entire dataset BEFORE splitting into train and test sets',
          'Storing CSV files in S3 instead of PostgreSQL',
          'Using too many epochs in gradient descent',
          'Shuffling the training set before each epoch',
        ],
        correctIndex: 0,
        explanation:
          'Computing scaling statistics or target encodings using validation/test rows leaks future distribution info and inflates validation metrics artificially.',
        difficulty: 'Beginner',
      },
      {
        id: 'ai-q8',
        prompt: 'Why is LoRA (Low-Rank Adaptation) widely used when fine-tuning Large Language Models?',
        options: [
          'It freezes base weights and trains tiny low-rank adapter matrices, slashing GPU VRAM and checkpoint size',
          'It replaces self-attention with decision trees',
          'It removes the need for a tokenizer',
          'It runs training strictly inside browser CSS',
        ],
        correctIndex: 0,
        explanation:
          'LoRA decomposes weight updates ΔW = B·A with rank r << d, updating <1% of parameters while retaining strong task accuracy.',
        difficulty: 'Intermediate',
      },
      {
        id: 'ai-q9',
        prompt: 'How do Python generators (`yield`) differ from building a full list in memory?',
        options: [
          'Generators compute items lazily on demand with O(1) memory overhead instead of materializing all items at once',
          'Generators can be indexed randomly like `gen[42]`',
          'Generators are always slower than nested lists',
          'Generators cannot be used inside `for` loops',
        ],
        correctIndex: 0,
        explanation:
          'Generators pause execution state between `yield` calls, streaming massive datasets/logs without exhausting RAM.',
        difficulty: 'Beginner',
      },
      {
        id: 'ai-q10',
        prompt: 'Why does Cosine Similarity outperform raw Euclidean Distance for comparing text embeddings in semantic search?',
        options: [
          'Cosine similarity measures the angle between vectors, remaining invariant to document length/vector magnitude',
          'Euclidean distance cannot handle negative numbers',
          'Cosine similarity runs in O(1) time regardless of embedding dimension',
          'Cosine similarity requires binary vectors only',
        ],
        correctIndex: 0,
        explanation:
          'Two semantically identical texts of different lengths point in the same direction in embedding space, yielding high cosine similarity.',
        difficulty: 'Intermediate',
      },
    ],
  },
  {
    slug: 'web-system-design',
    title: 'Web Engineering & System Design',
    category: 'Full Stack Development',
    description:
      'Concurrency, caching, REST idempotency, race conditions, sharding, and scalable architecture.',
    estimatedMinutes: 10,
    accent: 'rose',
    questions: [
      {
        id: 'sd-q1',
        prompt:
          'Two students click "Join Team" on the last remaining hackathon slot at the exact same millisecond. How should the backend prevent exceeding maxMembers?',
        options: [
          'Disable the Join button in React using useState',
          'Enforce the capacity check and member insert atomically inside a database transaction with row locking',
          'Wait 500ms with setTimeout before inserting',
          'Check team size in localStorage first',
        ],
        correctIndex: 1,
        explanation:
          'Client checks cannot stop concurrent requests; wrapping row lock + count verification + insert in an ACID DB transaction eliminates TOCTOU races.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sd-q2',
        prompt:
          'Why should passwords be hashed with a slow, salted KDF like scrypt or Argon2 instead of plain SHA-256?',
        options: [
          'SHA-256 outputs strings that are too long for PostgreSQL',
          'Slow memory-hard KDFs with unique per-user salts resist rainbow tables and GPU brute-force cracking',
          'SHA-256 is reversible with a decryption key',
          'Node.js does not support SHA-256',
        ],
        correctIndex: 1,
        explanation:
          'SHA-256 is fast (billions of hashes/sec on GPUs); scrypt/Argon2 intentionally add memory & CPU cost plus unique salts.',
        difficulty: 'Beginner',
      },
      {
        id: 'sd-q3',
        prompt:
          'Which HTTP methods are defined as idempotent (repeating the exact same request leaves server state the same as making it once)?',
        options: ['POST and PATCH', 'GET, PUT, and DELETE', 'Only POST', 'CONNECT and POST'],
        correctIndex: 1,
        explanation:
          'GET, PUT, and DELETE are idempotent by HTTP specification, whereas POST generally creates new resources on each call.',
        difficulty: 'Beginner',
      },
      {
        id: 'sd-q4',
        prompt:
          'When implementing a cache-aside pattern with Redis in front of PostgreSQL, what is a "cache stampede" (thundering herd)?',
        options: [
          'When a hot key expires and hundreds of concurrent requests simultaneously miss cache and hammer the database',
          'When Redis runs out of string keys and switches to SQL',
          'When browsers cache static CSS files for 1 year',
          'When two databases replicate asynchronously',
        ],
        correctIndex: 0,
        explanation:
          'Cache stampedes are mitigated with single-flight request coalescing, jittered TTLs, or stale-while-revalidate refreshes.',
        difficulty: 'Advanced',
      },
      {
        id: 'sd-q5',
        prompt:
          'Why is escaping spreadsheet cells starting with =, +, -, or @ important when exporting student directories to CSV?',
        options: [
          'Excel rejects any CSV file containing @ in email addresses',
          'It prevents CSV Formula Injection where malicious user input executes spreadsheet formulas when opened by an admin',
          'It reduces CSV file size by 40%',
          'It converts UTF-8 to ASCII automatically',
        ],
        correctIndex: 1,
        explanation:
          'Prefixing formula-trigger characters with a single quote neutralizes DDE/formula execution in Excel and Google Sheets.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sd-q6',
        prompt: 'Why is Cursor-Based Pagination preferred over `OFFSET / LIMIT` for deep infinite-scroll feeds?',
        options: [
          'Large `OFFSET` forces the database to scan and discard thousands of skipped rows and causes duplicate/missed items on concurrent inserts',
          'SQL does not support `OFFSET` with `ORDER BY`',
          'Cursor pagination disables database indexing',
          'OFFSET only works in MySQL',
        ],
        correctIndex: 0,
        explanation:
          'Keyset/cursor pagination (`WHERE created_at < $cursor ORDER BY created_at DESC LIMIT 20`) uses B-Tree index seeks in O(log N) regardless of page depth.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sd-q7',
        prompt: 'What problem does Consistent Hashing solve in distributed caches and sharded databases?',
        options: [
          'Encrypting keys at rest',
          'Minimizing key remapping (~K/N keys) when nodes are added or removed from the cluster',
          'Guaranteeing zero network latency',
          'Replacing SQL foreign keys',
        ],
        correctIndex: 1,
        explanation:
          'Consistent hashing on a hash ring avoids invalidating nearly the entire cache when cluster size changes.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sd-q8',
        prompt: 'When designing an API with a reverse proxy/load balancer (L7), what is the main advantage of L7 over L4 load balancing?',
        options: [
          'L7 can route based on HTTP path, headers, cookies, and terminate TLS, whereas L4 routes purely by IP/TCP port',
          'L7 requires zero CPU overhead',
          'L4 cannot handle TCP traffic',
          'L7 only supports UDP packets',
        ],
        correctIndex: 0,
        explanation:
          'Layer-7 load balancers inspect application-level HTTP metadata to route `/api/*` vs `/static/*` and enforce rate limits.',
        difficulty: 'Beginner',
      },
      {
        id: 'sd-q9',
        prompt: 'What is the CAP Theorem trade-off during a network partition (P) between two database datacenters?',
        options: [
          'A system can simultaneously guarantee strong Consistency (C), 100% Availability (A), and Partition tolerance (P)',
          'The system must choose between strong Consistency (rejecting/blocking writes on the partitioned side) or Availability (serving potentially stale reads)',
          'Network partitions never occur on cloud providers',
          'CAP only applies to single-node SQLite databases',
        ],
        correctIndex: 1,
        explanation:
          'When links split (P), nodes must either refuse stale responses (CP) or stay available with eventual reconciliation (AP).',
        difficulty: 'Beginner',
      },
      {
        id: 'sd-q10',
        prompt: 'Why is a Dead-Letter Queue (DLQ) essential in asynchronous event architectures (Kafka/SQS/RabbitMQ)?',
        options: [
          'To permanently delete every message after 1 second',
          'To isolate repeatedly failing poison messages after max retries so they do not block healthy queue processing',
          'To compress JSON into PNG images',
          'To replace HTTPS encryption between services',
        ],
        correctIndex: 1,
        explanation:
          'A DLQ lets engineers inspect, alert on, and replay malformed/failing events without stalling the main consumer fleet.',
        difficulty: 'Intermediate',
      },
    ],
  },
  {
    slug: 'sql-query-mastery',
    title: 'SQL Queries & Window Functions Sprint',
    category: 'Database Management',
    description:
      'Hands-on SQL interview traps: JOINs, Window Functions, NULL behavior, CTEs, and query tuning.',
    estimatedMinutes: 10,
    accent: 'cyan',
    questions: [
      {
        id: 'sql-q1',
        prompt:
          'Given salaries `[100, 100, 90]` ordered descending, what values do `RANK()` and `DENSE_RANK()` assign respectively?',
        options: [
          'RANK: 1, 1, 2 | DENSE_RANK: 1, 1, 3',
          'RANK: 1, 1, 3 | DENSE_RANK: 1, 1, 2',
          'RANK: 1, 2, 3 | DENSE_RANK: 1, 1, 2',
          'Both assign 1, 1, 2',
        ],
        correctIndex: 1,
        explanation:
          '`RANK()` leaves gaps after ties (1, 1, 3), whereas `DENSE_RANK()` assigns consecutive integers with no gaps (1, 1, 2).',
        difficulty: 'Beginner',
      },
      {
        id: 'sql-q2',
        prompt:
          'Why can `SELECT id FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)` return ZERO rows unexpectedly?',
        options: [
          'SQL forbids subqueries inside WHERE',
          'If `orders.customer_id` contains even one NULL, `id != NULL` evaluates to UNKNOWN for every row',
          'NOT IN only works on string columns',
          'Subqueries always sort alphabetically',
        ],
        correctIndex: 1,
        explanation:
          'SQL three-valued logic turns `x NOT IN (1, NULL)` into `x != 1 AND x != NULL` → UNKNOWN, filtering out every row. Use `NOT EXISTS` instead!',
        difficulty: 'Intermediate',
      },
      {
        id: 'sql-q3',
        prompt: 'What is the difference between `COUNT(*)` and `COUNT(email)` on a table with 100 rows where 10 rows have `email IS NULL`?',
        options: [
          'Both return 100',
          'COUNT(*) returns 100; COUNT(email) returns 90',
          'COUNT(*) returns 90; COUNT(email) returns 100',
          'COUNT(email) throws a NULL pointer error',
        ],
        correctIndex: 1,
        explanation: '`COUNT(*)` counts all rows including NULLs, while `COUNT(col)` counts only non-NULL values.',
        difficulty: 'Beginner',
      },
      {
        id: 'sql-q4',
        prompt: 'What is the difference between `UNION` and `UNION ALL`?',
        options: [
          'UNION deduplicates combined rows (requiring sort/hash overhead); UNION ALL preserves all rows and is faster',
          'UNION ALL removes duplicates automatically',
          'UNION only combines 2 columns',
          'UNION ALL sorts rows in descending order',
        ],
        correctIndex: 0,
        explanation: 'Prefer `UNION ALL` whenever inputs are already disjoint or duplicates are acceptable to avoid unnecessary deduplication cost.',
        difficulty: 'Beginner',
      },
      {
        id: 'sql-q5',
        prompt: 'What happens when you put a filter on the right table (`WHERE o.status = \'paid\'`) after a `LEFT JOIN orders o`?',
        options: [
          'It keeps all unmatched left rows with NULL status',
          'It implicitly converts the LEFT JOIN into an INNER JOIN by filtering out NULL rows from `o`',
          'PostgreSQL ignores the WHERE clause',
          'It duplicates all left rows',
        ],
        correctIndex: 1,
        explanation:
          'To preserve unmatched left rows while filtering `orders`, move `o.status = \'paid\'` into the `ON` clause of the `LEFT JOIN`.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sql-q6',
        prompt: 'Which window function lets you compare each day’s revenue with the previous day’s revenue without a self-join?',
        options: ['LAG(revenue, 1) OVER (ORDER BY sale_date)', 'GROUP BY sale_date - 1', 'FIRST_VALUE(revenue)', 'NTILE(2)'],
        correctIndex: 0,
        explanation: '`LAG(expr, offset)` peeks at a preceding row within the partition in a single ordered pass.',
        difficulty: 'Beginner',
      },
      {
        id: 'sql-q7',
        prompt: 'What is the true logical execution order of a SQL SELECT statement?',
        options: [
          'SELECT -> FROM -> WHERE -> GROUP BY -> HAVING -> ORDER BY',
          'FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT',
          'WHERE -> FROM -> SELECT -> GROUP BY -> LIMIT',
          'FROM -> SELECT -> WHERE -> HAVING -> GROUP BY',
        ],
        correctIndex: 1,
        explanation:
          'That is why aliases created in `SELECT` cannot be referenced in `WHERE`, though they CAN be used in `ORDER BY`.',
        difficulty: 'Beginner',
      },
      {
        id: 'sql-q8',
        prompt: 'Which PostgreSQL clause turns an `INSERT` into an atomic UPSERT when a unique key already exists?',
        options: ['ON DUPLICATE SKIP', 'ON CONFLICT (...) DO UPDATE SET ...', 'MERGE OR REPLACE', 'TRY INSERT ELSE UPDATE'],
        correctIndex: 1,
        explanation:
          '`INSERT ... ON CONFLICT (col) DO UPDATE SET ...` handles race-free upserts atomically in PostgreSQL.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sql-q9',
        prompt: 'Why does wrapping an indexed column in a function like `WHERE LOWER(email) = \'a@b.com\'` normally skip a standard B-Tree index on `email`?',
        options: [
          'B-Tree indexes store raw `email` values, not transformed `LOWER(email)` values (unless an expression index on `LOWER(email)` is created)',
          'SQL cannot execute LOWER() inside WHERE',
          'Strings cannot be indexed in PostgreSQL',
          'LOWER() converts B-Trees to Hash tables',
        ],
        correctIndex: 0,
        explanation:
          'Non-sargable predicates prevent standard index seeks; either store normalized lowercase emails or create a functional index `ON users (LOWER(email))`.',
        difficulty: 'Intermediate',
      },
      {
        id: 'sql-q10',
        prompt: 'What does `EXPLAIN ANALYZE` in PostgreSQL do differently from plain `EXPLAIN`?',
        options: [
          'Plain EXPLAIN shows estimated plan only; EXPLAIN ANALYZE actually executes the query and reports real timing & row counts',
          'EXPLAIN ANALYZE drops unused indexes automatically',
          'EXPLAIN ANALYZE never runs DML queries',
          'They produce identical output',
        ],
        correctIndex: 0,
        explanation:
          'Because `EXPLAIN ANALYZE` really executes the statement, wrap UPDATE/DELETE benchmarks inside `BEGIN; ... ROLLBACK;`.',
        difficulty: 'Intermediate',
      },
    ],
  },
  {
    slug: 'oop-cpp-java-internals',
    title: 'OOP, C++ & Java Internals Sprint',
    category: 'Core CSE Fundamentals',
    description:
      'SOLID principles, design patterns, vtables, JVM memory, RAII smart pointers, and concurrency.',
    estimatedMinutes: 10,
    accent: 'indigo',
    questions: [
      {
        id: 'oop-q1',
        prompt: 'Which SOLID principle states that classes should be open for extension but closed for modification?',
        options: [
          'Single Responsibility Principle',
          'Open/Closed Principle',
          'Liskov Substitution Principle',
          'Interface Segregation Principle',
        ],
        correctIndex: 1,
        explanation:
          'Open/Closed encourages adding new behaviors via new subclasses/implementations (e.g., Strategy pattern) rather than editing stable core conditionals.',
        difficulty: 'Beginner',
      },
      {
        id: 'oop-q2',
        prompt: 'In C++, why should a polymorphic base class declare its destructor as `virtual`?',
        options: [
          'To prevent syntax errors when creating objects on the stack',
          'So deleting a derived object through a base class pointer invokes the derived destructor first, preventing resource leaks',
          'To make constructors run twice',
          'To enable operator overloading',
        ],
        correctIndex: 1,
        explanation:
          'Without a virtual destructor, `delete basePtr` results in undefined behavior and skips derived-class cleanup.',
        difficulty: 'Intermediate',
      },
      {
        id: 'oop-q3',
        prompt: 'What is the difference between `std::unique_ptr` and `std::shared_ptr` in modern C++?',
        options: [
          'unique_ptr enforces exclusive single ownership (zero reference-count overhead, move-only); shared_ptr maintains an atomic reference count for shared ownership',
          'unique_ptr cannot manage heap memory',
          'shared_ptr is faster than raw pointers in all loops',
          'unique_ptr is garbage-collected asynchronously',
        ],
        correctIndex: 0,
        explanation:
          'Default to `std::unique_ptr` for clear single ownership; reach for `std::shared_ptr` (and `weak_ptr` to break cycles) only when shared lifetime is truly needed.',
        difficulty: 'Intermediate',
      },
      {
        id: 'oop-q4',
        prompt: 'In Java, why is `String` immutable by design?',
        options: [
          'Enables safe String Pool sharing, thread-safety without locks, and reliable cached `hashCode()` for HashMap keys',
          'Java lacks mutable character arrays',
          'Immutable strings use twice as much CPU',
          'So Strings cannot be compared with `.equals()`',
        ],
        correctIndex: 0,
        explanation:
          'Immutability makes Strings safe as HashMap keys, secure for classloaders/URLs, and shareable in the JVM String Constant Pool.',
        difficulty: 'Beginner',
      },
      {
        id: 'oop-q5',
        prompt: 'In Java, what is the difference between `==` and `.equals()` for two `String` objects?',
        options: [
          '`==` compares object memory references; `.equals()` compares logical character sequence content',
          '`.equals()` compares memory addresses; `==` compares characters',
          'They are identical for all Java objects',
          '`==` only compiles on primitive `int` values',
        ],
        correctIndex: 0,
        explanation:
          'Always use `.equals()` (or `Objects.equals`) for value equality in Java; `==` checks reference identity.',
        difficulty: 'Beginner',
      },
      {
        id: 'oop-q6',
        prompt: 'Which design pattern lets you swap algorithms (e.g., UPI vs Card vs Wallet payment logic) interchangeably at runtime?',
        options: ['Singleton Pattern', 'Strategy Pattern', 'Prototype Pattern', 'Flyweight Pattern'],
        correctIndex: 1,
        explanation:
          'Strategy encapsulates interchangeable behaviors behind a shared interface so callers stay decoupled from concrete implementations.',
        difficulty: 'Beginner',
      },
      {
        id: 'oop-q7',
        prompt: 'Why should `equals()` and `hashCode()` always be overridden together in Java?',
        options: [
          'Hash-based collections (`HashMap`, `HashSet`) require equal objects to produce identical hash codes to land in the same bucket',
          'Otherwise Java refuses to compile the class',
          '`hashCode()` is only used by `ArrayList`',
          'It doubles the speed of `toString()`',
        ],
        correctIndex: 0,
        explanation:
          'If `a.equals(b)` is true but `a.hashCode() != b.hashCode()`, `HashMap.get(b)` looks in the wrong bucket and misses `a`.',
        difficulty: 'Intermediate',
      },
      {
        id: 'oop-q8',
        prompt: 'What is the time complexity of `std::vector::push_back` (C++) or `ArrayList::add` (Java) on average?',
        options: ['O(1) amortized', 'O(log n) amortized', 'O(n) amortized', 'O(n log n)'],
        correctIndex: 0,
        explanation:
          'Because capacity grows geometrically (1.5x–2x) on resize, copying cost amortizes to O(1) per appended element.',
        difficulty: 'Beginner',
      },
      {
        id: 'oop-q9',
        prompt: 'Why does the Dependency Inversion Principle (DIP) recommend depending on interfaces rather than concrete classes?',
        options: [
          'Interfaces execute faster than CPU instructions',
          'High-level business logic stays decoupled from low-level details (like specific DB/email drivers), making swapping & unit testing effortless',
          'Concrete classes cannot have methods in TypeScript/Java',
          'It eliminates the need for constructors',
        ],
        correctIndex: 1,
        explanation:
          'Injecting an abstract repository/notifier interface lets you swap real production services with in-memory fakes during tests.',
        difficulty: 'Intermediate',
      },
      {
        id: 'oop-q10',
        prompt: 'What does the `volatile` keyword in Java guarantee across multiple threads?',
        options: [
          'Atomic compound operations like `count++`',
          'Visibility (reads/writes go directly to main memory, preventing stale CPU cache reads) and instruction ordering, but NOT compound atomicity',
          'Automatic deadlock resolution',
          'Exclusion of all other threads from the entire class',
        ],
        correctIndex: 1,
        explanation:
          '`volatile` ensures immediate cross-thread visibility; for atomic increments like `count++`, use `AtomicInteger` or `synchronized`.',
        difficulty: 'Advanced',
      },
    ],
  },
];

export interface GradedQuestionResult {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizGradeReport {
  topicSlug: string;
  topicName: string;
  score: number;
  totalQuestions: number;
  accuracyPercent: number;
  xpEarned: number;
  results: GradedQuestionResult[];
}

export function gradeQuizSubmission(
  topicSlug: string,
  answers: Record<string, number>
): QuizGradeReport | null {
  const track = CSE_QUIZZES.find((q) => q.slug === topicSlug);
  if (!track) return null;

  let score = 0;
  const results: GradedQuestionResult[] = track.questions.map((q) => {
    const raw = answers[q.id];
    const selectedIndex = Number.isInteger(raw) && raw >= 0 && raw < 4 ? raw : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score += 1;
    return {
      questionId: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = track.questions.length;
  const accuracyPercent = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  const perfectBonus = score === totalQuestions && totalQuestions > 0 ? 25 : 0;
  const xpEarned = score * 20 + perfectBonus;

  return {
    topicSlug: track.slug,
    topicName: track.title,
    score,
    totalQuestions,
    accuracyPercent,
    xpEarned,
    results,
  };
}

export function isValidRoadmapStep(roadmapSlug: string, stepId: string): boolean {
  const roadmap = CSE_ROADMAPS.find((r) => r.slug === roadmapSlug);
  if (!roadmap) return false;
  return roadmap.steps.some((s) => s.id === stepId);
}

export function computeRoadmapProgress(
  roadmap: CareerRoadmap,
  completedStepIds: Set<string> | string[]
): { completedCount: number; totalCount: number; percent: number } {
  const set = completedStepIds instanceof Set ? completedStepIds : new Set(completedStepIds);
  const totalCount = roadmap.steps.length;
  const completedCount = roadmap.steps.filter((s) => set.has(s.id)).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percent };
}

const AUDIT_ONLY_PROVIDERS = ['coursera', 'edx', 'udemy', 'udacity', 'nptel', 'swayam'];
const CONFIRMED_FREE_CERT_PROVIDERS = [
  'freecodecamp',
  'kaggle',
  'cisco',
  'networking academy',
  'mongodb university',
  'ibm skillsbuild',
  'great learning',
  'aws skill builder',
  'postman',
  'github',
  'oracle university',
  'harvard cs50',
];

/**
 * Enforces UTSARANG's strict certificate truthfulness policy:
 * Never labels a course as offering a "Free Certificate" for audit-only/paid-cert platforms
 * unless explicitly confirmed by an official free-certificate provider.
 */
export function normalizeCertificatePolicy(
  provider: string,
  title: string,
  rawCertificateType: string,
  rawCertificateAvailable: boolean
): { certificateType: CertificateType; certificateAvailable: boolean } {
  const allowed: CertificateType[] = [
    'Free Certificate',
    'Paid Certificate',
    'Audit Free / Paid Cert',
    'No Certificate',
    'Not Applicable',
  ];

  let certType: CertificateType = allowed.includes(rawCertificateType as CertificateType)
    ? (rawCertificateType as CertificateType)
    : 'Not Applicable';

  const haystack = `${provider} ${title}`.toLowerCase();
  const isAuditOnlyPlatform = AUDIT_ONLY_PROVIDERS.some((p) => haystack.includes(p));
  const isConfirmedFreeCertProvider = CONFIRMED_FREE_CERT_PROVIDERS.some((p) =>
    haystack.includes(p)
  );

  if (certType === 'Free Certificate' && isAuditOnlyPlatform && !isConfirmedFreeCertProvider) {
    certType = 'Audit Free / Paid Cert';
  }

  if (certType === 'No Certificate' || certType === 'Not Applicable') {
    return { certificateType: certType, certificateAvailable: false };
  }

  if (certType === 'Free Certificate') {
    return { certificateType: certType, certificateAvailable: true };
  }

  return {
    certificateType: certType,
    certificateAvailable: Boolean(rawCertificateAvailable),
  };
}
