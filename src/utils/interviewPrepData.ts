export interface AptitudeQuestion {
  id: string;
  section: 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability' | 'CS Technical';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface AptitudeMockTest {
  slug: string;
  title: string;
  subtitle: string;
  companyStyle: string;
  durationMinutes: number;
  questions: AptitudeQuestion[];
}

export interface InterviewReadyQuestion {
  id: string;
  category:
    | 'DSA & Coding'
    | 'System Design'
    | 'Core CS (OS/DBMS/CN)'
    | 'OOP, SQL & Languages'
    | 'HR & Behavioral';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  companyStyle: string;
  question: string;
  conciseAnswer: string;
  keyTalkingPoints: string[];
  followUpTip: string;
  codeSnippet?: string;
}

export interface InterviewPracticeProblem {
  id: string;
  title: string;
  topic:
    | 'Arrays & Hashing'
    | 'Two Pointers & Sliding Window'
    | 'Stacks, Heaps & Linked Lists'
    | 'Trees & Graphs'
    | 'Dynamic Programming'
    | 'SQL Queries';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  companyStyle: string;
  statement: string;
  exampleInput: string;
  exampleOutput: string;
  hint: string;
  approach: string;
  timeComplexity: string;
  spaceComplexity: string;
  solutionCode: string;
  solutionLanguage: 'TypeScript' | 'Python' | 'SQL';
  practiceUrl: string;
}

export interface InterviewStudyGuide {
  id: string;
  title: string;
  provider: string;
  category: 'Aptitude' | 'DSA Patterns' | 'System Design' | 'Core CS & SQL' | 'HR & Resume';
  format: string;
  description: string;
  url: string;
}

export interface InterviewCheatSheet {
  id: string;
  title: string;
  category: 'Aptitude' | 'DSA Patterns' | 'Core CS & SQL' | 'System Design';
  readTime: string;
  summary: string;
  sections: Array<{
    heading: string;
    points: string[];
  }>;
}

export const APTITUDE_MOCK_TESTS: AptitudeMockTest[] = [
  {
    slug: 'aptitude-quant-placement',
    title: 'Quantitative Aptitude Placement Mock',
    subtitle:
      'Time & Work, Probability, Permutations, Profit-Loss, Speed-Distance, Interest & Mixtures',
    companyStyle: 'TCS NQT · Infosys · Amazon OA',
    durationMinutes: 15,
    questions: [
      {
        id: 'aq-1',
        section: 'Quantitative',
        difficulty: 'Easy',
        question:
          'Developer A completes a backend module in 12 hours and Developer B completes it in 18 hours. Working together, how long will they take?',
        options: ['6.5 hours', '7.2 hours', '7.5 hours', '8.0 hours'],
        correctIndex: 1,
        explanation:
          'Combined rate = 1/12 + 1/18 = (3 + 2)/36 = 5/36 per hour. Total time = 36/5 = 7.2 hours.',
      },
      {
        id: 'aq-2',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'A bag contains 5 red servers and 3 blue servers. Two are chosen at random without replacement. What is the probability both are red?',
        options: ['5/14', '25/64', '3/8', '3/14'],
        correctIndex: 0,
        explanation: 'P(both red) = (5/8) × (4/7) = 20/56 = 5/14.',
      },
      {
        id: 'aq-3',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'If a cloud subscription price increases by 25%, by what percentage must usage drop so the monthly bill remains unchanged?',
        options: ['25%', '20%', '16.67%', '22.5%'],
        correctIndex: 1,
        explanation: 'Reduction % = (25 / (100 + 25)) × 100 = (25/125) × 100 = 20%.',
      },
      {
        id: 'aq-4',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'How many distinct 4-character lowercase PINs can be formed from the letters {a, b, c, d, e, f} if no letter repeats?',
        options: ['120', '240', '360', '720'],
        correctIndex: 2,
        explanation: 'P(6, 4) = 6 × 5 × 4 × 3 = 360 distinct permutations without repetition.',
      },
      {
        id: 'aq-5',
        section: 'Quantitative',
        difficulty: 'Hard',
        question:
          'Two trains of lengths 150 m and 210 m run in opposite directions at 54 km/h and 36 km/h. How many seconds do they take to completely cross each other?',
        options: ['12.4 s', '14.4 s', '16.0 s', '18.2 s'],
        correctIndex: 1,
        explanation:
          'Relative speed = (54 + 36) km/h = 90 km/h = 25 m/s. Total distance = 150 + 210 = 360 m. Time = 360 / 25 = 14.4 seconds.',
      },
      {
        id: 'aq-6',
        section: 'Quantitative',
        difficulty: 'Easy',
        question:
          'The average score of 5 CSE students in a coding test is 78. When a 6th student joins, the average rises to 80. What did the 6th student score?',
        options: ['86', '88', '90', '92'],
        correctIndex: 2,
        explanation:
          'Total for 5 students = 5 × 78 = 390. Total for 6 students = 6 × 80 = 480. 6th score = 480 - 390 = 90.',
      },
      {
        id: 'aq-7',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'A laptop is marked 40% above cost price and sold at a 20% discount. What is the net profit percentage?',
        options: ['10%', '12%', '16%', '20%'],
        correctIndex: 1,
        explanation:
          'Let CP = 100. Marked Price = 140. Selling Price = 140 × 0.8 = 112. Profit = 12%.',
      },
      {
        id: 'aq-8',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'The difference between Compound Interest and Simple Interest on a sum at 10% per annum for 2 years is ₹150. What is the principal?',
        options: ['₹10,000', '₹12,500', '₹15,000', '₹18,000'],
        correctIndex: 2,
        explanation:
          'For 2 years, CI - SI = P × (r/100)^2. Thus 150 = P × (10/100)^2 = P / 100 ⇒ P = ₹15,000.',
      },
      {
        id: 'aq-9',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'Pipe A fills a tank in 10 hours and Pipe B fills it in 15 hours, while Leak C empties the full tank in 30 hours. If all three are open together, in how many hours is the tank filled?',
        options: ['6 hours', '7.5 hours', '8 hours', '9 hours'],
        correctIndex: 1,
        explanation:
          'Net rate = 1/10 + 1/15 - 1/30 = (3 + 2 - 1)/30 = 4/30 = 2/15 per hour. Time = 15/2 = 7.5 hours.',
      },
      {
        id: 'aq-10',
        section: 'Quantitative',
        difficulty: 'Hard',
        question:
          'In what ratio must a 30% alcohol solution be mixed with a 60% alcohol solution to obtain a 40% alcohol solution?',
        options: ['1 : 2', '2 : 1', '3 : 2', '2 : 3'],
        correctIndex: 1,
        explanation:
          'By alligation rule: (60 - 40) : (40 - 30) = 20 : 10 = 2 : 1.',
      },
    ],
  },
  {
    slug: 'aptitude-logical-reasoning',
    title: 'Logical Reasoning & Pattern Analysis Mock',
    subtitle:
      'Syllogisms, Number Series, Seating Puzzles, Clocks, Blood Relations & Direction Sense',
    companyStyle: 'Deloitte · Accenture · Goldman Sachs',
    durationMinutes: 15,
    questions: [
      {
        id: 'al-1',
        section: 'Logical Reasoning',
        difficulty: 'Easy',
        question: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
        options: ['125', '127', '129', '131'],
        correctIndex: 1,
        explanation: 'Each term follows 2n + 1: 63 × 2 + 1 = 127 (also 2^k - 1).',
      },
      {
        id: 'al-2',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question:
          'Statements: All compilers are translators. Some translators are open-source. Conclusion I: Some compilers are open-source. Conclusion II: Some translators are compilers.',
        options: [
          'Only Conclusion I follows',
          'Only Conclusion II follows',
          'Both I and II follow',
          'Neither I nor II follows',
        ],
        correctIndex: 1,
        explanation:
          'Since all compilers are translators, some translators must be compilers (II follows). We cannot guarantee overlap between compilers and open-source translators (I does not necessarily follow).',
      },
      {
        id: 'al-3',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question:
          'In a code language, "STACK" is written as "TUBDL". How is "QUEUE" written in that code?',
        options: ['RVFVF', 'RVEVF', 'QVFVF', 'SVFVF'],
        correctIndex: 0,
        explanation:
          'Each letter shifts forward by +1 in the alphabet: Q→R, U→V, E→F, U→V, E→F => RVFVF.',
      },
      {
        id: 'al-4',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question:
          'Five teammates P, Q, R, S, T sit in a row facing North. R sits exactly in the middle. P is immediately left of R. T sits at the extreme right. Q is not adjacent to T. Who sits between R and T?',
        options: ['P', 'Q', 'S', 'Cannot be determined'],
        correctIndex: 2,
        explanation:
          'Positions 1..5: pos 3 = R, pos 2 = P, pos 5 = T. Since Q is not adjacent to T (pos 4), Q must be at pos 1, leaving S at pos 4 between R and T.',
      },
      {
        id: 'al-5',
        section: 'Logical Reasoning',
        difficulty: 'Hard',
        question:
          'A clock shows 3:20. What is the acute angle between the hour hand and the minute hand?',
        options: ['10°', '20°', '25°', '30°'],
        correctIndex: 1,
        explanation: 'Angle = |30H - 5.5M| = |30(3) - 5.5(20)| = |90 - 110| = 20°.',
      },
      {
        id: 'al-6',
        section: 'Logical Reasoning',
        difficulty: 'Easy',
        question:
          'A student walks 6 km North, then turns right and walks 8 km East. What is the shortest distance from the starting point?',
        options: ['10 km', '12 km', '14 km', '9 km'],
        correctIndex: 0,
        explanation: 'By Pythagoras theorem: sqrt(6^2 + 8^2) = sqrt(36 + 64) = sqrt(100) = 10 km.',
      },
      {
        id: 'al-7',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question:
          'Pointing to a photograph, Aarav says, "He is the only son of my grandfather’s only daughter." How is the person in the photograph related to Aarav (assuming Aarav is male)?',
        options: ['Brother', 'Cousin', 'Uncle', 'Nephew'],
        correctIndex: 1,
        explanation:
          "Grandfather's only daughter is Aarav's aunt (if Aarav's father is the grandfather's son) or mother; wait—if Aarav has a father who is the son, the aunt's only son is Aarav's cousin. Among the options, Cousin is the standard placement answer when Aarav is not referring to himself.",
      },
      {
        id: 'al-8',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question: 'Find the missing term in the series: 2, 6, 12, 20, 30, 42, ?',
        options: ['52', '54', '56', '60'],
        correctIndex: 2,
        explanation:
          'Pattern is n(n + 1): 1×2, 2×3, 3×4, 4×5, 5×6, 6×7, next is 7×8 = 56 (differences increase by +2: 4, 6, 8, 10, 12, 14).',
      },
      {
        id: 'al-9',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question:
          'If January 1 of a non-leap year is a Wednesday, what day of the week will January 1 of the next year be?',
        options: ['Wednesday', 'Thursday', 'Friday', 'Tuesday'],
        correctIndex: 1,
        explanation: 'A non-leap year has 365 days = 52 weeks + 1 odd day. Wednesday + 1 = Thursday.',
      },
      {
        id: 'al-10',
        section: 'Logical Reasoning',
        difficulty: 'Hard',
        question:
          'Six friends A, B, C, D, E, F sit around a circular table facing the center. A is opposite D. B is immediately right of A. E is immediately left of D. C is not adjacent to A. Who sits immediately left of A?',
        options: ['C', 'E', 'F', 'B'],
        correctIndex: 2,
        explanation:
          'Clockwise around 6 seats (1..6): place A at 1, so D is at 4. Facing center, right of A is seat 6 (B) and left of A is seat 2. Left of D (seat 4) is seat 5 (E). Remaining seats are 2 and 3. Since C is not adjacent to A (seat 2), C takes seat 3, leaving F at seat 2 (immediately left of A).',
      },
    ],
  },
  {
    slug: 'aptitude-verbal-cs',
    title: 'Verbal Ability & Technical Aptitude Mock',
    subtitle: 'Grammar, Technical Vocabulary, Bitwise Logic, Trees, Pointers & Complexity',
    companyStyle: 'Microsoft · Cisco · Capgemini OA',
    durationMinutes: 15,
    questions: [
      {
        id: 'av-1',
        section: 'CS Technical',
        difficulty: 'Easy',
        question:
          'What does the bitwise expression (n & (n - 1)) === 0 check for a positive integer n?',
        options: [
          'Whether n is an even number',
          'Whether n is a prime number',
          'Whether n is a power of 2',
          'Whether n has all bits set to 1',
        ],
        correctIndex: 2,
        explanation:
          'A power of 2 has exactly one set bit; subtracting 1 flips that bit and all trailing zeros, so bitwise AND yields 0.',
      },
      {
        id: 'av-2',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is the output of: int x = 5; int y = x++ + ++x; (in Java strict left-to-right evaluation)?',
        options: ['10', '11', '12', '13'],
        correctIndex: 2,
        explanation:
          'In Java (strict left-to-right), x++ evaluates to 5 (then x becomes 6), ++x increments x to 7 and evaluates to 7. Sum = 5 + 7 = 12.',
      },
      {
        id: 'av-3',
        section: 'Verbal Ability',
        difficulty: 'Easy',
        question: 'Choose the grammatically correct sentence for a technical design review:',
        options: [
          'Neither the API gateway nor the worker nodes was responding.',
          'Neither the API gateway nor the worker nodes were responding.',
          'Neither the API gateway or the worker nodes were responding.',
          'Neither the API gateway nor the worker nodes is responding.',
        ],
        correctIndex: 1,
        explanation:
          'With "neither...nor", the verb agrees with the nearest subject ("worker nodes" is plural → "were").',
      },
      {
        id: 'av-4',
        section: 'Verbal Ability',
        difficulty: 'Medium',
        question: 'Choose the best meaning of "IDEMPOTENT" in REST API architecture:',
        options: [
          'Executing once or multiple times produces the same server state',
          'Encrypted end-to-end with rotating asymmetric keys',
          'Processed asynchronously using a background message queue',
          'Cached indefinitely on edge CDN servers',
        ],
        correctIndex: 0,
        explanation:
          'An idempotent operation (like HTTP PUT or DELETE) yields the same state whether applied once or repeated.',
      },
      {
        id: 'av-5',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'A complete binary tree has 127 nodes. What is its height (counting the root level as height 0)?',
        options: ['5', '6', '7', '8'],
        correctIndex: 1,
        explanation:
          'A full binary tree of height h has 2^(h+1) - 1 nodes. 2^7 - 1 = 127, so h + 1 = 7 ⇒ h = 6.',
      },
      {
        id: 'av-6',
        section: 'Verbal Ability',
        difficulty: 'Easy',
        question: 'Identify the sentence free from redundancy and grammatical errors:',
        options: [
          'The new caching layer reverted back to the previous configuration.',
          'Each of the microservices have their own independent database.',
          'Each of the microservices has its own independent database.',
          'The latency dropped down significantly after indexing.',
        ],
        correctIndex: 2,
        explanation:
          '"Each" is singular, requiring "has its". "Reverted back" and "dropped down" are redundant.',
      },
      {
        id: 'av-7',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is the value of `5 ^ 7 ^ 5` using the bitwise XOR operator?',
        options: ['0', '5', '7', '12'],
        correctIndex: 2,
        explanation:
          'XOR is commutative and self-inverting: a ^ a = 0 and 0 ^ b = b. Thus 5 ^ 5 ^ 7 = 0 ^ 7 = 7.',
      },
      {
        id: 'av-8',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is the time complexity of the recurrence T(n) = 2T(n/2) + O(n) by the Master Theorem?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        correctIndex: 1,
        explanation:
          'a = 2, b = 2 ⇒ n^(log_b a) = n^1 = n, which matches f(n) = O(n) (Case 2), giving O(n log n) — same as Merge Sort.',
      },
      {
        id: 'av-9',
        section: 'Verbal Ability',
        difficulty: 'Medium',
        question:
          'Choose the most accurate antonym for "EPHEMERAL" (as in ephemeral cloud storage):',
        options: ['Transient', 'Persistent', 'Volatile', 'Fragile'],
        correctIndex: 1,
        explanation:
          'Ephemeral means short-lived or temporary; its direct antonym in systems engineering is persistent.',
      },
      {
        id: 'av-10',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'How many leaf nodes exist in a strictly binary tree (every internal node has 0 or 2 children) with 25 internal nodes?',
        options: ['24', '25', '26', '50'],
        correctIndex: 2,
        explanation:
          'In any full (strictly) binary tree, Leaves = Internal Nodes + 1 = 25 + 1 = 26.',
      },
    ],
  },
  {
    slug: 'aptitude-data-interpretation',
    title: 'Data Interpretation, Probability & Quant Puzzles',
    subtitle: 'Bayes Probability, Classic Interview Brainteasers, Combinatorics & Ratios',
    companyStyle: 'Goldman Sachs · JP Morgan · DE Shaw',
    durationMinutes: 15,
    questions: [
      {
        id: 'ad-1',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'At a hackathon with 12 participants, every participant shakes hands with every other participant exactly once. How many total handshakes occur?',
        options: ['60', '66', '72', '132'],
        correctIndex: 1,
        explanation: 'Number of handshakes = C(12, 2) = (12 × 11) / 2 = 66.',
      },
      {
        id: 'ad-2',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'Two fair 6-sided dice are rolled together. What is the probability that the sum of the numbers is 9?',
        options: ['1/12', '1/9', '1/6', '5/36'],
        correctIndex: 1,
        explanation:
          'Favorable outcomes for sum 9: (3,6), (4,5), (5,4), (6,3) = 4 out of 36 total outcomes ⇒ 4/36 = 1/9.',
      },
      {
        id: 'ad-3',
        section: 'Quantitative',
        difficulty: 'Hard',
        question:
          'You have 8 identical-looking coins, one of which is slightly heavier. Using a balance scale, what is the minimum number of weighings guaranteed to find the heavy coin?',
        options: ['2', '3', '4', '1'],
        correctIndex: 0,
        explanation:
          'Weigh 3 vs 3 (leaving 2 aside). If balanced, weigh the 2 remaining (1 weighing). If unbalanced, weigh 1 vs 1 from the heavier group of 3 (1 weighing). Guaranteed in 2 weighings (3^2 = 9 >= 8).',
      },
      {
        id: 'ad-4',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'A company’s server costs were ₹40,000 in Q1, ₹50,000 in Q2, ₹45,000 in Q3, and ₹65,000 in Q4. By what percentage did Q4 cost exceed the yearly quarterly average?',
        options: ['25%', '30%', '35%', '20%'],
        correctIndex: 1,
        explanation:
          'Quarterly average = (40 + 50 + 45 + 65)/4 = 200/4 = ₹50,000. Excess = (65 - 50)/50 × 100 = 30%.',
      },
      {
        id: 'ad-5',
        section: 'Quantitative',
        difficulty: 'Hard',
        question:
          'You have 2 identical glass eggs and a 100-floor building. What is the minimum number of drops needed in the worst case to find the highest safe floor?',
        options: ['10', '14', '19', '50'],
        correctIndex: 1,
        explanation:
          'Choose smallest k where k(k + 1)/2 >= 100. For k = 14, 14 × 15 / 2 = 105 >= 100 (drop at 14, 27, 39, ...). Worst case = 14 drops.',
      },
      {
        id: 'ad-6',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'In a class of 100 CSE students, 70 know Python, 55 know C++, and 10 know neither. How many students know BOTH Python and C++?',
        options: ['25', '30', '35', '40'],
        correctIndex: 2,
        explanation:
          'Students knowing at least one = 100 - 10 = 90. By Inclusion-Exclusion: Both = 70 + 55 - 90 = 35.',
      },
      {
        id: 'ad-7',
        section: 'Quantitative',
        difficulty: 'Hard',
        question:
          'An API alert detector has 90% sensitivity (flags 90% of real outages) and a 5% false-positive rate. Real outages occur 2% of days. If an alert fires, approximately what is the probability it is a real outage?',
        options: ['~27%', '~50%', '~73%', '~90%'],
        correctIndex: 0,
        explanation:
          'By Bayes Theorem: P(Outage|Alert) = (0.90 × 0.02) / (0.90 × 0.02 + 0.05 × 0.98) = 0.018 / (0.018 + 0.049) = 18/67 ≈ 26.9% (~27%).',
      },
      {
        id: 'ad-8',
        section: 'Quantitative',
        difficulty: 'Easy',
        question:
          'A team of 3 engineers is chosen from 4 backend and 3 frontend students. How many teams have at least 1 frontend student?',
        options: ['31', '35', '28', '30'],
        correctIndex: 0,
        explanation:
          'Total teams = C(7, 3) = 35. Teams with 0 frontend (all backend) = C(4, 3) = 4. At least 1 frontend = 35 - 4 = 31.',
      },
      {
        id: 'ad-9',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'A boat travels 24 km downstream in 2 hours and 24 km upstream in 3 hours. What is the speed of the stream?',
        options: ['1 km/h', '2 km/h', '3 km/h', '4 km/h'],
        correctIndex: 1,
        explanation:
          'Downstream speed = 12 km/h; Upstream speed = 8 km/h. Stream speed = (12 - 8)/2 = 2 km/h.',
      },
      {
        id: 'ad-10',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'How many trailing zeros are in 100! (100 factorial)?',
        options: ['20', '22', '24', '25'],
        correctIndex: 2,
        explanation:
          'Count factors of 5: floor(100/5) + floor(100/25) = 20 + 4 = 24 trailing zeros.',
      },
    ],
  },
  {
    slug: 'aptitude-pseudocode-output',
    title: 'Pseudocode, Output Tracing & Debugging OA Mock',
    subtitle: 'Recursion Tracing, Loop Bounds, Bitwise Tricks, Scope & Complexity',
    companyStyle: 'Accenture · Cognizant · Amazon SDE OA',
    durationMinutes: 15,
    questions: [
      {
        id: 'ap-1',
        section: 'CS Technical',
        difficulty: 'Easy',
        question:
          'What does this recursive function return for f(4)? `function f(n) { if (n <= 1) return 1; return n * f(n - 2); }`',
        options: ['4', '8', '12', '24'],
        correctIndex: 1,
        explanation: 'f(4) = 4 * f(2) = 4 * (2 * f(0)) = 4 * 2 * 1 = 8.',
      },
      {
        id: 'ap-2',
        section: 'CS Technical',
        difficulty: 'Easy',
        question:
          'How many times does the inner statement execute? `for (i = 1; i <= n; i = i * 2) print(i);` for n = 64.',
        options: ['6', '7', '8', '64'],
        correctIndex: 1,
        explanation:
          'Values of i: 1, 2, 4, 8, 16, 32, 64 — that is 7 iterations (floor(log2(64)) + 1).',
      },
      {
        id: 'ap-3',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is printed by: `int a = 10, b = 20; if (a > 15 && ++b > 20) {} print(b);`?',
        options: ['19', '20', '21', 'Compilation error'],
        correctIndex: 1,
        explanation:
          'Logical AND (&&) short-circuits because `a > 15` is false, so `++b` is never evaluated and `b` remains 20.',
      },
      {
        id: 'ap-4',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is the output of `(1 << 4) - 1` in C / Java / JS?',
        options: ['7', '15', '16', '31'],
        correctIndex: 1,
        explanation: '1 << 4 shifts 1 left by 4 bits = 2^4 = 16. 16 - 1 = 15 (binary 1111).',
      },
      {
        id: 'ap-5',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'In Python, what is printed by: `a = [1, 2, 3]; b = a; b.append(4); print(len(a))`?',
        options: ['3', '4', 'Error', '0'],
        correctIndex: 1,
        explanation:
          '`b = a` binds both names to the same list object in memory, so mutating `b` mutates `a` (length becomes 4).',
      },
      {
        id: 'ap-6',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What does the following pseudocode compute for positive integer x? `count = 0; while (x > 0) { x = x & (x - 1); count++; } return count;`',
        options: [
          'Total number of bits in x',
          'Number of set (1) bits in binary representation of x',
          'Highest power of 2 dividing x',
          'Reverse of binary bits of x',
        ],
        correctIndex: 1,
        explanation:
          'Brian Kernighan’s algorithm clears the lowest set bit on every iteration, counting total 1-bits in O(popcount) time.',
      },
      {
        id: 'ap-7',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'How many total calls to `fib` are made when calling `fib(5)` in naive recursion (`fib(n) = fib(n-1) + fib(n-2)`, base cases `n <= 1`)?',
        options: ['9', '13', '15', '25'],
        correctIndex: 2,
        explanation:
          'Calls C(n) = C(n-1) + C(n-2) + 1 with C(0)=C(1)=1: C(2)=3, C(3)=5, C(4)=9, C(5)=15.',
      },
      {
        id: 'ap-8',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is the output of this loop? `s = 0; for (i = 1; i <= 5; i++) { if (i % 2 == 0) continue; s += i; } print(s);`',
        options: ['6', '9', '10', '15'],
        correctIndex: 1,
        explanation: 'Even numbers (2, 4) are skipped; sum of odd numbers 1 + 3 + 5 = 9.',
      },
      {
        id: 'ap-9',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'In JavaScript, what order is logged by: `console.log("A"); setTimeout(() => console.log("B"), 0); Promise.resolve().then(() => console.log("C")); console.log("D");`?',
        options: ['A, B, C, D', 'A, D, B, C', 'A, D, C, B', 'A, C, D, B'],
        correctIndex: 2,
        explanation:
          'Synchronous code runs first (A, D), then the Promise microtask queue drains (C), and finally the macrotask timer queue runs (B).',
      },
      {
        id: 'ap-10',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'What is the worst-case time complexity of inserting an element into a Hash Table with separate chaining when all n keys collide into the same bucket?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 2,
        explanation:
          'Checking for an existing key in a single bucket linked list of length n degrades to O(n) (Java 8+ mitigates this to O(log n) using Red-Black trees above threshold 8).',
      },
    ],
  },
  {
    slug: 'aptitude-full-placement-oa',
    title: 'Full-Length Mixed Campus Placement OA',
    subtitle: 'Realistic 12-question blend of Quant, Logical, Verbal & CS Technical MCQs',
    companyStyle: 'TCS Digital · Infosys SP · Product Campus OA',
    durationMinutes: 20,
    questions: [
      {
        id: 'af-1',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'A car covers the first half of a journey at 40 km/h and the second half at 60 km/h. What is its average speed for the entire journey?',
        options: ['48 km/h', '50 km/h', '52 km/h', '45 km/h'],
        correctIndex: 0,
        explanation:
          'Harmonic mean for equal distances: 2xy / (x + y) = (2 × 40 × 60) / (40 + 60) = 4800 / 100 = 48 km/h.',
      },
      {
        id: 'af-2',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'In how many ways can the letters of the word "ALGO" be arranged such that the vowels always stay together?',
        options: ['6', '12', '18', '24'],
        correctIndex: 1,
        explanation:
          'Treat (A, O) as 1 block → 3 items {AO, L, G} arrange in 3! = 6 ways; vowels inside block arrange in 2! = 2 ways. Total = 6 × 2 = 12.',
      },
      {
        id: 'af-3',
        section: 'Logical Reasoning',
        difficulty: 'Medium',
        question: 'Find the odd number out in the sequence: 8, 27, 64, 100, 125, 216.',
        options: ['64', '100', '125', '216'],
        correctIndex: 1,
        explanation:
          'All numbers except 100 are perfect cubes (2^3, 3^3, 4^3, 5^3, 6^3); 100 is 10^2.',
      },
      {
        id: 'af-4',
        section: 'Logical Reasoning',
        difficulty: 'Hard',
        question:
          'Statements: No server is offline. All databases are servers. Conclusion I: No database is offline. Conclusion II: Some servers are databases.',
        options: [
          'Only Conclusion I follows',
          'Only Conclusion II follows',
          'Both I and II follow',
          'Neither follows',
        ],
        correctIndex: 2,
        explanation:
          'All databases are inside servers, and servers have zero overlap with offline → no database is offline (I), and some servers are databases (II). Both follow.',
      },
      {
        id: 'af-5',
        section: 'Verbal Ability',
        difficulty: 'Easy',
        question: 'Select the grammatically correct option to complete: "Had we indexed the user_id column earlier, the report ___ in milliseconds."',
        options: [
          'will run',
          'would run',
          'would have run',
          'ran',
        ],
        correctIndex: 2,
        explanation:
          'Third conditional (past counterfactual "Had we + V3") pairs with "would have + V3" ("would have run").',
      },
      {
        id: 'af-6',
        section: 'Verbal Ability',
        difficulty: 'Medium',
        question:
          'Choose the best word to fill the blank: "Because the outage affected only non-critical analytics, the engineering team treated the incident as ___ rather than a P0 emergency."',
        options: ['catastrophic', 'benign', 'ubiquitous', 'immutable'],
        correctIndex: 1,
        explanation: '"Benign" means harmless or mild in impact, matching a non-critical incident.',
      },
      {
        id: 'af-7',
        section: 'CS Technical',
        difficulty: 'Easy',
        question:
          'Which data structure is used internally to implement Breadth-First Search (BFS) on a graph?',
        options: ['Stack', 'Queue (FIFO)', 'Min-Heap', 'Binary Search Tree'],
        correctIndex: 1,
        explanation:
          'BFS explores vertices level by level, which strictly requires a First-In First-Out (FIFO) Queue.',
      },
      {
        id: 'af-8',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'What is the maximum number of edges in a simple undirected graph with V vertices?',
        options: ['V(V - 1)', 'V(V - 1) / 2', '2^V - 1', 'V^2'],
        correctIndex: 1,
        explanation:
          'Every pair of distinct vertices can have at most 1 edge: C(V, 2) = V(V - 1) / 2.',
      },
      {
        id: 'af-9',
        section: 'CS Technical',
        difficulty: 'Medium',
        question:
          'Which SQL clause returns only rows where an aggregate count across grouped rows exceeds 5?',
        options: [
          'WHERE COUNT(*) > 5',
          'HAVING COUNT(*) > 5',
          'FILTER COUNT(*) > 5',
          'ORDER BY COUNT(*) > 5',
        ],
        correctIndex: 1,
        explanation:
          'Aggregate conditions must be placed in HAVING after GROUP BY; WHERE runs before aggregation.',
      },
      {
        id: 'af-10',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'In an OS using 32-bit virtual addresses and 4 KB (2^12 bytes) page size, how many entries are in a single-level page table?',
        options: ['2^12', '2^16', '2^20', '2^24'],
        correctIndex: 2,
        explanation:
          'Virtual page number bits = 32 - 12 = 20 bits ⇒ 2^20 (1,048,576) page table entries.',
      },
      {
        id: 'af-11',
        section: 'Quantitative',
        difficulty: 'Medium',
        question:
          'A sum doubles in 8 years at Simple Interest. In how many years will it become 4 times itself at the same rate?',
        options: ['16 years', '20 years', '24 years', '32 years'],
        correctIndex: 2,
        explanation:
          'To double (gain 100% interest) takes 8 years. To quadruple (gain 300% interest) takes 3 × 8 = 24 years.',
      },
      {
        id: 'af-12',
        section: 'CS Technical',
        difficulty: 'Hard',
        question:
          'Which sorting algorithm is NOT comparison-based and can sort n integers in range [0, k] in O(n + k) time?',
        options: ['Heap Sort', 'Merge Sort', 'Counting Sort', 'Quick Sort'],
        correctIndex: 2,
        explanation:
          'Counting Sort counts key frequencies directly without pairwise comparisons, breaking the Ω(n log n) comparison lower bound when k = O(n).',
      },
    ],
  },
];

export const INTERVIEW_READY_QUESTIONS: InterviewReadyQuestion[] = [
  // --- DSA & CODING (9) ---
  {
    id: 'iq-dsa-1',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Amazon · Google · Microsoft',
    question: 'How would you design an LRU Cache with O(1) get and O(1) put operations?',
    conciseAnswer:
      'Combine a Hash Map (key → doubly linked list node) with a Doubly Linked List ordered from Most Recently Used (head) to Least Recently Used (tail). On get/put, move the accessed node to the head in O(1); when capacity overflows, evict the tail node and delete its key from the map in O(1).',
    keyTalkingPoints: [
      'Why Doubly Linked List instead of Singly Linked List: O(1) removal given a node pointer.',
      'Use dummy head and tail sentinel nodes to eliminate null-pointer edge cases.',
      'Mention thread safety (read-write lock or sharded LRU) if asked about production systems.',
    ],
    followUpTip:
      'Be ready to discuss LFU Cache (frequency buckets + doubly linked list) as a common follow-up.',
    codeSnippet: `class LRUCache {
  private map = new Map<number, number>();
  constructor(private cap: number) {}
  get(k: number): number {
    if (!this.map.has(k)) return -1;
    const v = this.map.get(k)!;
    this.map.delete(k);
    this.map.set(k, v); // JS Map preserves insertion order (tail = MRU)
    return v;
  }
  put(k: number, v: number): void {
    if (this.map.has(k)) this.map.delete(k);
    this.map.set(k, v);
    if (this.map.size > this.cap) {
      this.map.delete(this.map.keys().next().value!);
    }
  }
}`,
  },
  {
    id: 'iq-dsa-2',
    category: 'DSA & Coding',
    difficulty: 'Beginner',
    companyStyle: 'TCS Digital · Flipkart · Atlassian',
    question: 'Explain the Sliding Window pattern and when two pointers fail on negative numbers.',
    conciseAnswer:
      'Sliding window maintains a contiguous subarray [L..R] in O(N) time by expanding R and shrinking L whenever a monotonic constraint breaks. For subarray sum = K with negative numbers, shrinking L is no longer monotonic, so switch to Prefix Sum + Hash Map to achieve O(N) time.',
    keyTalkingPoints: [
      'Fixed-size window vs variable-size window (longest substring without repeating chars).',
      'Each pointer moves at most N times ⇒ O(N) total time.',
      'Negative values break monotonicity ⇒ use prefixSum - K lookup in a HashMap.',
    ],
    followUpTip:
      'Walk through a small dry-run array containing [-2, 1, -3, 4] to demonstrate why shrinking breaks.',
  },
  {
    id: 'iq-dsa-3',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Microsoft · Uber · Adobe',
    question: 'How does a HashMap work internally, and how are hash collisions handled?',
    conciseAnswer:
      'A HashMap hashes a key to a bucket index (`hash(key) & (capacity - 1)`). When multiple keys map to the same bucket, collisions are resolved via Separate Chaining (linked list, or balanced Red-Black Tree in Java 8+ once bucket length exceeds 8) or Open Addressing (linear/quadratic probing). When load factor exceeds ~0.75, the table doubles capacity and rehashes all entries.',
    keyTalkingPoints: [
      'Average O(1) lookup/insert; worst-case O(N) with poor hash function (or O(log N) with treeified buckets).',
      'Why keys should be immutable (mutating a key after insertion breaks its bucket location).',
      'Compare Separate Chaining (better at high load) vs Open Addressing (better CPU cache locality).',
    ],
    followUpTip: 'Know why `equals()` and `hashCode()` must stay consistent in Java/C++ unordered_map.',
  },
  {
    id: 'iq-dsa-4',
    category: 'DSA & Coding',
    difficulty: 'Beginner',
    companyStyle: 'Amazon · Infosys SP · Cisco',
    question: 'Compare QuickSort, MergeSort, HeapSort, and TimSort — when would you choose each?',
    conciseAnswer:
      'MergeSort guarantees O(N log N) worst-case and is stable, making it ideal for linked lists and external sorting, at the cost of O(N) auxiliary space. QuickSort is in-place (O(log N) stack) and cache-friendly with fast O(N log N) average time, though worst-case is O(N^2) without randomized/median-of-three pivots. TimSort (used in Python & Java objects) blends MergeSort + InsertionSort to achieve O(N) on nearly sorted real-world data.',
    keyTalkingPoints: [
      'Stability matters when sorting multi-column records (e.g., sort by name, then by department).',
      'Introsort (C++ `std::sort`) starts with QuickSort and falls back to HeapSort if recursion depth exceeds 2 log N.',
      'For small subarrays (N <= 16), Insertion Sort beats divide-and-conquer due to zero recursion overhead.',
    ],
    followUpTip: 'Mention how randomized pivot selection prevents adversarial O(N^2) inputs.',
  },
  {
    id: 'iq-dsa-5',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Google · Meta · Swiggy',
    question: 'When should you use BFS vs DFS vs Dijkstra vs Bellman-Ford on graph problems?',
    conciseAnswer:
      'Use BFS for unweighted shortest paths and level-order traversal (O(V+E)). Use DFS for cycle detection, topological sorting, connected components, and backtracking. Use Dijkstra with a Min-Heap for non-negative weighted shortest paths (O((V+E) log V)), and switch to Bellman-Ford (O(VE)) whenever negative edge weights or negative-cycle detection are required.',
    keyTalkingPoints: [
      '0-1 BFS (using a Deque) solves graphs with edge weights ∈ {0, 1} in linear O(V+E) time.',
      'Multi-source BFS pushes all starting nodes into the queue at distance 0 (e.g., Rotting Oranges).',
      'Dijkstra fails on negative edges because a popped node’s distance could later be reduced.',
    ],
    followUpTip: 'If asked about All-Pairs Shortest Path on small dense graphs (V <= 400), mention Floyd-Warshall O(V^3).',
  },
  {
    id: 'iq-dsa-6',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Amazon · Flipkart · Atlassian',
    question: 'How do you recognize a Dynamic Programming problem and optimize its space complexity?',
    conciseAnswer:
      'Look for two properties: Optimal Substructure (optimal answer builds from optimal sub-answers) and Overlapping Subproblems (same recursion states repeat). Start with top-down recursion + memoization to nail the recurrence, convert to bottom-up tabulation, and then drop the first dimension if row `i` only depends on row `i - 1` (e.g., 2D O(NM) → 1D O(M) rolling array).',
    keyTalkingPoints: [
      'Always define the DP state in plain English first (e.g., "dp[i] = max profit up to day i").',
      'Watch iteration order in 1D space optimization: backward for 0/1 Knapsack, forward for Unbounded Knapsack.',
      'Common DP families: 1D Linear, Grid/Path, Subsequence (LCS/LIS), Partition/Knapsack, Interval, and Tree DP.',
    ],
    followUpTip: 'Interviewers love seeing you go cleanly from Brute Force → Memoization → Tabulation → O(1)/O(N) Space.',
  },
  {
    id: 'iq-dsa-7',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Google · Microsoft · Zomato',
    question: 'When is a Trie (Prefix Tree) better than a HashMap for string lookups?',
    conciseAnswer:
      'A HashMap only supports exact O(L) string lookups, whereas a Trie supports prefix queries (`startsWith`), lexicographical ordering, wildcard searches, and autocomplete suggestions in O(L) time independent of dictionary size N. However, Tries consume more memory per node unless compressed into a Radix/Patricia Tree.',
    keyTalkingPoints: [
      'Autocomplete: navigate to prefix node in O(P), then DFS or read precomputed top-K suggestions.',
      'Bitwise Trie solves Maximum XOR of Two Numbers in O(32N) time.',
      'Discuss memory trade-off: fixed array[26] vs HashMap<char, Node> for Unicode support.',
    ],
    followUpTip: 'Mention caching top-5 popular search queries directly at each Trie node for instant search-bar UX.',
  },
  {
    id: 'iq-dsa-8',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Amazon · Goldman Sachs · PhonePe',
    question: 'Explain the Monotonic Stack pattern with two classic interview problems.',
    conciseAnswer:
      'A Monotonic Stack maintains elements in strictly increasing or decreasing order so every element is pushed once and popped at most once — guaranteeing O(N) total time. It directly solves Next Greater Element, Daily Temperatures, Stock Span, and Largest Rectangle in Histogram by popping elements as soon as their boundary is discovered.',
    keyTalkingPoints: [
      'Store indices (not just values) in the stack so you can compute widths/distances easily.',
      'Monotonic Decreasing Stack finds Next Greater Element; Monotonic Increasing Stack finds Next Smaller Element.',
      'Extend the idea to a Monotonic Deque for Sliding Window Maximum in O(N).',
    ],
    followUpTip: 'Dry-run `[2, 1, 5, 6, 2, 3]` for Largest Rectangle in Histogram using sentinel `0` at the end.',
  },
  {
    id: 'iq-dsa-9',
    category: 'DSA & Coding',
    difficulty: 'Intermediate',
    companyStyle: 'Google · Microsoft · DE Shaw',
    question: 'How does cycle detection differ between an Undirected Graph and a Directed Graph?',
    conciseAnswer:
      'In an Undirected Graph, a cycle exists if DFS visits an already-visited neighbor that is NOT the immediate parent (or if Union-Find sees both endpoints already in the same component). In a Directed Graph, simple visited tracking fails on cross-edges (like a diamond DAG), so you must track 3 states (Unvisited, Visiting/In-Recursion-Stack, Visited) or run Kahn’s BFS Topological Sort and check if processed count < V.',
    keyTalkingPoints: [
      'Draw a diamond DAG (A→B, A→C, B→D, C→D) to prove why a single visited set gives a false positive.',
      'Kahn’s algorithm (in-degree queue) naturally solves Course Schedule I & II.',
      'Disjoint Set Union (DSU) is the cleanest O(E α(V)) cycle detector for undirected edge lists (Kruskal MST).',
    ],
    followUpTip: 'Mention how topological sort powers package managers (npm/pip) and build systems (Make/Bazel).',
  },

  // --- SYSTEM DESIGN (7) ---
  {
    id: 'iq-sys-1',
    category: 'System Design',
    difficulty: 'Intermediate',
    companyStyle: 'Swiggy · Uber · Razorpay',
    question: 'Design a Rate Limiter for a public API gateway (e.g., 100 requests/min per user).',
    conciseAnswer:
      'Use Redis with either the Token Bucket or Sliding Window Counter algorithm. Execute the check-and-increment atomically via a Redis Lua script so concurrent requests across multiple API servers cannot race past the limit, returning HTTP 429 with Retry-After headers when exceeded.',
    keyTalkingPoints: [
      'Compare Fixed Window (boundary burst issue) vs Sliding Window Log vs Token Bucket.',
      'Atomicity in distributed environments using Redis Lua scripts or MULTI/EXEC.',
      'Fail-open vs fail-closed trade-off if Redis becomes temporarily unreachable.',
    ],
    followUpTip:
      'Mention rate-limiting by API key, user ID, and IP with separate tiers for auth endpoints.',
  },
  {
    id: 'iq-sys-2',
    category: 'System Design',
    difficulty: 'Advanced',
    companyStyle: 'Google · Meta · Adobe',
    question:
      'How does a URL Shortener (like bit.ly) handle 100M+ daily redirects with low latency?',
    conciseAnswer:
      'Generate unique 7-character Base62 codes using a distributed ID generator (Snowflake or pre-allocated key range service) to avoid collision retries. Store mappings in a horizontally sharded DB behind a Redis read-through cache (80/20 rule) and use HTTP 302 (if tracking analytics) or 301 (for aggressive browser caching).',
    keyTalkingPoints: [
      'Base62 with 7 chars yields 62^7 ≈ 3.5 trillion unique URLs.',
      '301 Permanent Redirect reduces server load but skips click analytics; 302 preserves analytics.',
      'Push click events asynchronously to Kafka so redirect latency stays under 20ms.',
    ],
    followUpTip:
      'Discuss preventing open-redirect abuse and malicious URL phishing via safelist checks.',
  },
  {
    id: 'iq-sys-3',
    category: 'System Design',
    difficulty: 'Intermediate',
    companyStyle: 'Amazon · Flipkart · Hotstar',
    question:
      'Explain Caching Strategies (Cache-Aside, Write-Through, Write-Back) and how to prevent Cache Stampede.',
    conciseAnswer:
      'Cache-Aside checks Redis first, falls back to DB on miss, and populates cache (lazy loading). Write-Through updates cache and DB synchronously for consistency; Write-Back buffers writes in cache and flushes asynchronously for write-heavy workloads. Prevent Cache Stampede (thundering herd on a hot key expiry) using single-flight request coalescing, randomized TTL jitter, or background refresh-ahead.',
    keyTalkingPoints: [
      'Cache Penetration (queries for non-existent keys) → mitigate with Bloom Filters or caching short-TTL null sentinels.',
      'Cache Avalanche (many keys expiring simultaneously) → add random jitter to TTLs.',
      'Eviction policies: LRU for recency, LFU for skewed popularity distributions.',
    ],
    followUpTip: 'Discuss cache invalidation race conditions when DB write and cache delete run concurrently.',
  },
  {
    id: 'iq-sys-4',
    category: 'System Design',
    difficulty: 'Advanced',
    companyStyle: 'Uber · Discord · Amazon',
    question: 'What is Consistent Hashing and why do Virtual Nodes matter in distributed systems?',
    conciseAnswer:
      'Consistent Hashing maps both storage nodes and keys onto a circular hash ring (0 to 2^32 - 1), assigning each key to the first node clockwise. When a node joins or leaves, only ~K/N keys remap instead of nearly all keys under naive `hash(k) % N`. Adding Virtual Nodes (multiple ring positions per physical server) prevents data hotspots and smooths load balancing across heterogeneous machines.',
    keyTalkingPoints: [
      'Naive modulo hashing causes massive cache misses whenever server count N changes.',
      'Virtual nodes (e.g., 100–200 per physical server) reduce standard deviation of key distribution dramatically.',
      'Used in DynamoDB, Cassandra, Memcached clusters, and CDN edge routing.',
    ],
    followUpTip: 'Mention bounded-load consistent hashing for handling sudden viral celebrity hotkeys.',
  },
  {
    id: 'iq-sys-5',
    category: 'System Design',
    difficulty: 'Intermediate',
    companyStyle: 'WhatsApp · Slack · Microsoft Teams',
    question: 'How would you architect a Real-Time Chat System supporting 1:1 and Group Messaging?',
    conciseAnswer:
      'Maintain persistent bidirectional connections (WebSockets) terminated at stateful Chat Gateway servers backed by a Redis Pub/Sub or Kafka message bus for cross-server routing. Persist messages in a write-optimized store partitioned by `conversation_id` and ordered by Snowflake/ULID message IDs, while using Push Notifications (FCM/APNs) for offline delivery and heartbeat TTLs in Redis for online presence.',
    keyTalkingPoints: [
      'Decouple WebSocket gateway fleet from message persistence workers via an async queue.',
      'Guarantee ordering per chat using monotonically increasing sequence/Snowflake IDs.',
      'Handle offline sync cleanly with a `last_seen_message_id` cursor on reconnect.',
    ],
    followUpTip: 'Explain how group chats fan out differently for small groups (10 users) vs large channels (50K users).',
  },
  {
    id: 'iq-sys-6',
    category: 'System Design',
    difficulty: 'Intermediate',
    companyStyle: 'Twitter/X · Instagram · LinkedIn',
    question: 'Compare Fan-Out on Write (Push) vs Fan-Out on Read (Pull) for a Social Media News Feed.',
    conciseAnswer:
      'Fan-Out on Write precomputes and pushes a new post into every follower’s Redis feed cache immediately, making reads ultra-fast O(1) — but causes massive write amplification for celebrities with 50M followers. Fan-Out on Read queries followed accounts at read time (cheap writes, slower reads). Production feeds use a Hybrid model: push for normal users, pull-and-merge at read time for high-follower celebrities.',
    keyTalkingPoints: [
      'Define the threshold (e.g., >10K followers switches to pull/hybrid).',
      'Cursor-based pagination (`created_at < cursor`) beats `OFFSET` for live feeds without duplicate/skipped posts.',
      'Separate ranking/ML scoring from candidate retrieval.',
    ],
    followUpTip: 'Mention how inactive users can be excluded from write fan-out caches to save RAM.',
  },
  {
    id: 'iq-sys-7',
    category: 'System Design',
    difficulty: 'Advanced',
    companyStyle: 'Razorpay · Stripe · PhonePe',
    question: 'How do you guarantee a Payment API never double-charges a user on network retries?',
    conciseAnswer:
      'Require clients to send a unique `Idempotency-Key` header (UUID) per payment intent. Inside a PostgreSQL ACID transaction, insert or lock the idempotency record before calling the payment processor; if a retry arrives with the same key, return the stored response (or 409 In-Progress) instead of executing a second charge. Pair with a double-entry ledger and async reconciliation webhooks.',
    keyTalkingPoints: [
      'Unique constraint on `(user_id, idempotency_key)` prevents concurrent race conditions.',
      'Use Outbox Pattern so database state update and event publishing never diverge.',
      'Store monetary values as integer minor units (paise/cents), never floating-point numbers.',
    ],
    followUpTip: 'Explain why Saga Pattern (compensating transactions) is preferred over 2PC across microservices.',
  },

  // --- CORE CS (OS/DBMS/CN) (8) ---
  {
    id: 'iq-cs-1',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Intermediate',
    companyStyle: 'Oracle · Qualcomm · Cisco',
    question: 'What is the difference between a Process and a Thread, and what causes Deadlock?',
    conciseAnswer:
      'A process is an independent execution unit with isolated virtual address space, heap, and file descriptors. Threads within a process share code, data, and heap memory while keeping independent stacks and registers, making context switching faster. Deadlock occurs when all 4 Coffman conditions hold simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
    keyTalkingPoints: [
      'Prevent circular wait in production by acquiring locks in a strict global ordering.',
      'Explain race conditions and why mutexes/semaphores or atomic CAS are required.',
      'Contrast OS kernel threads with lightweight user-space goroutines / async event loops.',
    ],
    followUpTip:
      'Connect deadlock directly to SQL row locks (`SELECT ... FOR UPDATE`) in PostgreSQL.',
  },
  {
    id: 'iq-cs-2',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Intermediate',
    companyStyle: 'Microsoft · SAP · Goldman Sachs',
    question:
      'Explain Database Indexing (B+ Trees) and when an index can actually hurt performance.',
    conciseAnswer:
      'PostgreSQL B+ Tree indexes store sorted keys in internal nodes and link leaf nodes sequentially, reducing lookup time from O(N) full-table scans to O(log N) and speeding up range queries (BETWEEN, ORDER BY). However, every INSERT/UPDATE/DELETE must maintain all indexes, increasing write amplification and storage overhead—especially on low-cardinality columns like booleans.',
    keyTalkingPoints: [
      'Composite index leftmost-prefix rule: index on (a, b) helps WHERE a=? and WHERE a=? AND b=?, not WHERE b=? alone.',
      'Covering index (Index-Only Scan) avoids fetching heap pages altogether.',
      'Use EXPLAIN ANALYZE to verify whether the planner chooses Index Scan vs Seq Scan.',
    ],
    followUpTip:
      "Mention partial indexes in PostgreSQL (`WHERE status = 'open'`) as a sharp production optimization.",
  },
  {
    id: 'iq-cs-3',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Beginner',
    companyStyle: 'Cloudflare · Cisco · Zscaler',
    question:
      'Walk through what happens step-by-step when you type https://example.com in a browser.',
    conciseAnswer:
      'Browser checks DNS cache (browser → OS → recursive resolver → root/TLD/authoritative DNS) to get the IP, establishes a TCP 3-way handshake (SYN, SYN-ACK, ACK), completes a TLS 1.3 handshake to verify certificates and negotiate session keys, sends an encrypted HTTP GET request, and parses the returned HTML/CSS/JS into DOM + CSSOM → Render Tree → Paint.',
    keyTalkingPoints: [
      'TLS 1.3 reduces handshake overhead to 1-RTT (or 0-RTT on resumed sessions).',
      'CDN edge servers terminate TLS close to the user to slash latency.',
      'HTTP/2 multiplexing and HTTP/3 (QUIC over UDP) eliminate head-of-line blocking.',
    ],
    followUpTip:
      'Be ready to explain DNS record types (A, AAAA, CNAME) and HTTPS certificate chain validation.',
  },
  {
    id: 'iq-cs-4',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Intermediate',
    companyStyle: 'Intel · Qualcomm · Microsoft',
    question: 'Explain Virtual Memory, Paging, TLB, and Thrashing in Operating Systems.',
    conciseAnswer:
      'Virtual Memory gives every process an illusion of contiguous private RAM larger than physical memory by splitting memory into fixed-size Pages mapped to physical Frames via a Page Table. A hardware Translation Lookaside Buffer (TLB) caches hot mappings so translation avoids extra RAM lookups. Thrashing occurs when working sets exceed physical RAM and the CPU spends most of its time swapping pages to disk instead of executing instructions.',
    keyTalkingPoints: [
      'Multi-level page tables avoid allocating huge contiguous page tables for sparse address spaces.',
      'Page fault steps: trap to OS → locate page on disk → evict victim frame (LRU/Clock) → update page table → restart instruction.',
      'Fix thrashing by lowering multiprogramming degree or using Working-Set allocation.',
    ],
    followUpTip: 'Be ready to calculate Effective Access Time (EAT) given TLB hit ratio, TLB time, and RAM time.',
  },
  {
    id: 'iq-cs-5',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Advanced',
    companyStyle: 'Amazon · Oracle · Razorpay',
    question: 'Explain SQL Isolation Levels (Read Committed, Repeatable Read, Serializable) and MVCC.',
    conciseAnswer:
      'MVCC (Multi-Version Concurrency Control) keeps row snapshots so readers never block writers and writers never block readers. Read Committed (PostgreSQL default) prevents dirty reads but allows non-repeatable reads; Repeatable Read uses a single transaction snapshot preventing non-repeatable reads; Serializable guarantees strict equivalence to serial execution (catching write skew anomalies via SSI).',
    keyTalkingPoints: [
      'Know the 3 classic read phenomena: Dirty Read, Non-Repeatable Read, and Phantom Read.',
      'PostgreSQL VACUUM reclaims dead tuple versions left behind by MVCC updates/deletes.',
      'Use `SELECT ... FOR UPDATE` when you need pessimistic row locking (e.g., inventory/seat booking).',
    ],
    followUpTip: 'Give a concrete Write Skew example (two on-call doctors both going off-duty concurrently under Snapshot Isolation).',
  },
  {
    id: 'iq-cs-6',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Beginner',
    companyStyle: 'TCS · Deloitte · SAP',
    question: 'Explain Database Normalization (1NF, 2NF, 3NF, BCNF) and when Denormalization makes sense.',
    conciseAnswer:
      'Normalization removes data redundancy and insert/update/delete anomalies: 1NF enforces atomic values; 2NF removes partial dependencies on composite keys; 3NF removes transitive dependencies; BCNF ensures every determinant is a superkey. Controlled Denormalization (e.g., storing `rating_sum` and `rating_count` on a parent table) is justified for read-heavy analytics or feeds to avoid expensive multi-table JOINs.',
    keyTalkingPoints: [
      'Always design normalized (3NF/BCNF) first, then selectively denormalize based on measured query bottlenecks.',
      'Denormalized counters must be updated atomically inside transactions to prevent drift.',
      'Contrast OLTP (normalized, transactional) vs OLAP/Data Warehouses (star/snowflake schema).',
    ],
    followUpTip: 'Walk through a quick example of splitting `(student_id, course_id, course_name, grade)` from 1NF to 2NF/3NF.',
  },
  {
    id: 'iq-cs-7',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Intermediate',
    companyStyle: 'Cisco · Cloudflare · Google',
    question: 'Compare TCP vs UDP, and explain how TCP handles Congestion Control.',
    conciseAnswer:
      'TCP is connection-oriented and reliable (ordered delivery, retransmissions, flow & congestion control), suited for HTTP, DBs, and file transfers. UDP is connectionless with minimal overhead, suited for DNS, WebRTC video/voice, and gaming. TCP prevents network collapse via Slow Start (exponential `cwnd` growth up to `ssthresh`), Congestion Avoidance (linear growth), and Fast Retransmit / Fast Recovery on packet loss.',
    keyTalkingPoints: [
      'Flow Control (receiver window `rwnd`) protects the receiver; Congestion Control (`cwnd`) protects the network.',
      '3 duplicate ACKs signal mild packet loss (halve `cwnd`); Timeout signals severe congestion (reset `cwnd = 1 MSS`).',
      'HTTP/3 runs over QUIC (built on UDP) to provide independent streams without TCP head-of-line blocking.',
    ],
    followUpTip: 'Connect UDP directly to why WebRTC uses ICE/STUN over UDP for low-latency video calls.',
  },
  {
    id: 'iq-cs-8',
    category: 'Core CS (OS/DBMS/CN)',
    difficulty: 'Beginner',
    companyStyle: 'Atlassian · Postman · Startups',
    question: 'Compare Session Cookies vs JWT Authentication, and how do you protect against XSS & CSRF?',
    conciseAnswer:
      'Session cookies store an opaque session ID in an `HttpOnly; Secure; SameSite` cookie referencing server/Redis state (instant server-side revocation). Stateless JWTs embed signed claims so services can verify tokens without a DB hit, but cannot be instantly revoked before expiry without a deny-list or short TTL + refresh rotation. Defend against XSS with strict output encoding, CSP, and `HttpOnly` cookies (never store auth tokens in `localStorage`), and defend against CSRF with `SameSite=Lax/Strict` + anti-CSRF tokens.',
    keyTalkingPoints: [
      'Always verify JWT signature algorithm explicitly (prevent `alg: none` attack).',
      'Sign cookies/tokens with HMAC-SHA256 or RS256 and enforce short expiry.',
      'Use `scrypt` or `Argon2id` (never plain SHA-256) for password storage.',
    ],
    followUpTip: 'Explain why `HttpOnly` prevents JavaScript from reading session cookies even if an XSS bug occurs.',
  },

  // --- OOP, SQL & LANGUAGES (6) ---
  {
    id: 'iq-lang-1',
    category: 'OOP, SQL & Languages',
    difficulty: 'Beginner',
    companyStyle: 'Amazon · Microsoft · Morgan Stanley',
    question: 'Explain the SOLID Principles of Object-Oriented Design with concise engineering examples.',
    conciseAnswer:
      'S (Single Responsibility): one class, one reason to change (separate invoice calculation from PDF export). O (Open/Closed): open for extension, closed for modification (add new payment providers via a common interface). L (Liskov Substitution): subclasses must honor parent contracts without breaking callers. I (Interface Segregation): prefer small focused interfaces over fat ones. D (Dependency Inversion): depend on abstractions (interfaces), not concrete implementations.',
    keyTalkingPoints: [
      'Tie Open/Closed + Dependency Inversion directly to clean unit testing with dependency injection.',
      'Classic Liskov violation: `Square extends Rectangle` breaking independent `setWidth`/`setHeight`.',
      'Don’t over-abstract prematurely — apply SOLID where variation actually exists.',
    ],
    followUpTip: 'Be ready to refactor a switch-statement payment handler into a clean Strategy Pattern on the whiteboard.',
  },
  {
    id: 'iq-lang-2',
    category: 'OOP, SQL & Languages',
    difficulty: 'Intermediate',
    companyStyle: 'C++ / Java Backend Roles · Oracle · Adobe',
    question: 'What is the difference between Compile-Time and Runtime Polymorphism, and how do vtables work in C++?',
    conciseAnswer:
      'Compile-time polymorphism (function/operator overloading, templates/generics) is resolved statically during compilation with zero runtime overhead. Runtime polymorphism (method overriding via `virtual` functions / interfaces) resolves the target method dynamically based on the actual object type. In C++, each class with virtual methods maintains a vtable of function pointers, and each object holds a hidden `vptr` pointing to its class’s vtable.',
    keyTalkingPoints: [
      'Always declare a `virtual` destructor in C++ base classes to prevent memory leaks when deleting via base pointer.',
      'Java methods are virtual by default (unless `static`, `final`, or `private`).',
      'Contrast Composition over Inheritance to avoid brittle deep class hierarchies.',
    ],
    followUpTip: 'Know why abstract classes can hold state/constructors while pure interfaces define behavior contracts.',
  },
  {
    id: 'iq-lang-3',
    category: 'OOP, SQL & Languages',
    difficulty: 'Intermediate',
    companyStyle: 'Amazon · Flipkart · Data & Backend Roles',
    question: 'Explain SQL Window Functions (`ROW_NUMBER`, `RANK`, `DENSE_RANK`) and how to find the 2nd highest salary per department.',
    conciseAnswer:
      'Window functions compute rankings or running aggregates across a partition of rows WITHOUT collapsing rows like `GROUP BY`. For tied salaries `[100, 100, 90]`, `ROW_NUMBER` gives `1, 2, 3`, `RANK` gives `1, 1, 3` (skips 2), and `DENSE_RANK` gives `1, 1, 2` (no gaps). Use a CTE with `DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)` and filter `WHERE rnk = 2`.',
    keyTalkingPoints: [
      'Window functions run AFTER `WHERE` and `GROUP BY`, so filter their result inside a CTE or subquery.',
      '`LAG()` and `LEAD()` compare consecutive time-series rows without expensive self-joins.',
      'Always handle edge cases when a department has fewer than 2 distinct salaries.',
    ],
    followUpTip: 'Be ready to write the exact query cleanly from memory.',
    codeSnippet: `WITH ranked AS (
  SELECT
    dept_id,
    employee_name,
    salary,
    DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM employees
)
SELECT dept_id, employee_name, salary
FROM ranked
WHERE rnk = 2;`,
  },
  {
    id: 'iq-lang-4',
    category: 'OOP, SQL & Languages',
    difficulty: 'Intermediate',
    companyStyle: 'Atlassian · Razorpay · Frontend/Full-Stack',
    question: 'How does the JavaScript Event Loop prioritize Call Stack, Microtasks, and Macrotasks?',
    conciseAnswer:
      'JavaScript executes synchronously on a single Call Stack. Async callbacks go into two queues: the Microtask Queue (`Promise.then`, `queueMicrotask`, `MutationObserver`) and the Macrotask Queue (`setTimeout`, I/O, UI events). Every time the Call Stack empties, the Event Loop drains the ENTIRE Microtask Queue first before picking a single Macrotask and allowing browser repaint.',
    keyTalkingPoints: [
      'Infinite recursive `Promise.resolve().then(...)` starves timers and freezes browser rendering.',
      '`async/await` is syntactic sugar over Promises; code after `await` resumes as a microtask.',
      'CPU-heavy loops block the main thread — offload them to Web Workers (browser) or Worker Threads (Node.js).',
    ],
    followUpTip: 'Expect a live output-order puzzle mixing `console.log`, `setTimeout(..., 0)`, and `Promise.then`.',
  },
  {
    id: 'iq-lang-5',
    category: 'OOP, SQL & Languages',
    difficulty: 'Intermediate',
    companyStyle: 'AI/ML & Python Backend · NVIDIA · Startups',
    question: 'What is Python’s Global Interpreter Lock (GIL), and when do you use Threading vs Multiprocessing vs Asyncio?',
    conciseAnswer:
      'CPython’s GIL is a mutex allowing only one thread to execute Python bytecode at a time per process, protecting reference-counting memory management. For I/O-bound workloads (HTTP calls, DB queries), use `asyncio` or `threading` (the GIL is released during blocking I/O). For CPU-bound workloads (data parsing, training loops), use `multiprocessing` or C/NumPy/PyTorch extensions that release the GIL.',
    keyTalkingPoints: [
      'Threading saves memory vs Multiprocessing (shared address space vs separate OS processes).',
      '`asyncio` handles tens of thousands of concurrent network sockets on a single thread with minimal context-switch cost.',
      'Mention PEP 703 (experimental free-threaded Python 3.13+) as a modern awareness bonus.',
    ],
    followUpTip: 'Explain why NumPy matrix multiplication uses all CPU cores even inside standard CPython.',
  },
  {
    id: 'iq-lang-6',
    category: 'OOP, SQL & Languages',
    difficulty: 'Beginner',
    companyStyle: 'Microsoft · SAP · Service & Product Roles',
    question: 'Compare Stack vs Heap Memory and how Garbage Collection works in Java / JavaScript.',
    conciseAnswer:
      'The Stack stores function call frames, primitive local variables, and return addresses in fast LIFO order (automatically freed when a function returns). The Heap stores dynamically allocated objects shared across scopes and lives longer than a single call frame. Modern GCs (V8, JVM G1) use Generational Mark-and-Sweep: most objects die young in the Nursery/Young Generation (fast scavenge), while survivors promote to Old Generation.',
    keyTalkingPoints: [
      'Unbounded recursion causes StackOverflowError; retained references (like forgotten event listeners/caches) cause Heap memory leaks.',
      'Mark-and-Sweep traces reachability from GC roots (stack frames, globals) — unlike simple reference counting, it safely collects reference cycles.',
      'In C++, prefer RAII smart pointers (`std::unique_ptr`, `std::shared_ptr`) over raw `new`/`delete`.',
    ],
    followUpTip: 'Mention how `WeakMap` in JS or `std::weak_ptr` in C++ breaks circular retention.',
  },

  // --- HR & BEHAVIORAL (6) ---
  {
    id: 'iq-hr-1',
    category: 'HR & Behavioral',
    difficulty: 'Beginner',
    companyStyle: 'All Product & Service Companies',
    question:
      'Tell me about a challenging bug or project failure you faced and how you resolved it.',
    conciseAnswer:
      'Structure your answer with the STAR method (Situation → Task → Action → Result). Pick a real engineering bug (e.g., a race condition, slow SQL query, or broken deployment), explain how you reproduced and diagnosed it with data/logs, detail the exact fix you shipped, and quantify the measurable impact.',
    keyTalkingPoints: [
      'Keep Situation + Task under 25% of your time; spend 60% on YOUR specific Actions.',
      'Own any mistake candidly—interviewers love accountability and postmortem lessons.',
      'End with a concrete metric (e.g., "reduced p95 API latency from 1.2s to 90ms").',
    ],
    followUpTip:
      'Prepare 3 versatile STAR stories from your B.Tech projects/hackathons that cover teamwork, conflict, and technical ownership.',
  },
  {
    id: 'iq-hr-2',
    category: 'HR & Behavioral',
    difficulty: 'Beginner',
    companyStyle: 'Amazon LP · Google · Startups',
    question: 'Why should we hire you as a B.Tech CSE fresher / intern over other candidates?',
    conciseAnswer:
      'Bridge three proof points: (1) strong CSE fundamentals demonstrated via projects/contests, (2) hands-on ownership shipping full-stack or ML systems end-to-end with tests and clean code, and (3) clear alignment with the company’s tech stack and product mission so you ramp up fast.',
    keyTalkingPoints: [
      'Avoid generic buzzwords ("I am hardworking")—replace each claim with a shipped artifact.',
      'Reference one specific product feature or engineering blog post from the company.',
      'Show curiosity and willingness to learn quickly in code reviews.',
    ],
    followUpTip:
      'Always prepare 2 thoughtful questions to ask the interviewer at the end about engineering culture or onboarding.',
  },
  {
    id: 'iq-hr-3',
    category: 'HR & Behavioral',
    difficulty: 'Intermediate',
    companyStyle: 'Amazon · Google · Microsoft',
    question: 'Describe a time you disagreed with a teammate on a technical decision. How did you handle it?',
    conciseAnswer:
      'Show objectivity over ego: describe the architectural trade-off (e.g., SQL vs NoSQL or REST vs WebSocket in a hackathon/project), how you listened to understand their constraints, built a small benchmark or pros/cons matrix together, and converged on the option that best served the user and deadline.',
    keyTalkingPoints: [
      'Never badmouth your teammate — frame both perspectives respectfully.',
      'Use data, prototypes, or requirements rather than opinions to settle debates.',
      'Demonstrate "Disagree and Commit" if the team ultimately picks the alternate path.',
    ],
    followUpTip: 'Mention what you would do differently next time to spot the trade-off earlier.',
  },
  {
    id: 'iq-hr-4',
    category: 'HR & Behavioral',
    difficulty: 'Beginner',
    companyStyle: 'TCS · Infosys · Startups · Product Roles',
    question: 'Tell me about a time you worked under a tight deadline with ambiguous requirements.',
    conciseAnswer:
      'Walk through a hackathon or college project sprint where scope was unclear. Explain how you broke requirements into Must-Have MVP vs Nice-to-Have, clarified assumptions early with stakeholders/mentors, delivered a working vertical slice ahead of deadline, and documented remaining backlog items cleanly.',
    keyTalkingPoints: [
      'Highlight scope cutting / MoSCoW prioritization rather than pulling reckless all-nighters.',
      'Show proactive communication when risks appeared.',
      'Quantify what shipped cleanly with zero last-minute regressions.',
    ],
    followUpTip: 'Connect this to how you break down tickets in a real agile sprint.',
  },
  {
    id: 'iq-hr-5',
    category: 'HR & Behavioral',
    difficulty: 'Beginner',
    companyStyle: 'All Companies (Hiring Manager Round)',
    question: 'Walk me through your favorite technical project on your resume in 2 minutes.',
    conciseAnswer:
      'Use a 4-part narrative: (1) Problem & user impact (15 sec), (2) Architecture & tech stack you personally built (45 sec), (3) Hardest technical challenge & trade-off you solved (45 sec), and (4) Concrete results + what you would scale next for 100x traffic (15 sec).',
    keyTalkingPoints: [
      'Distinguish clearly between what YOU implemented vs what teammates built.',
      'Be prepared to draw the database schema and API flow on the spot.',
      'Know the exact Big-O or latency impact of your optimizations.',
    ],
    followUpTip: 'Rehearse this out loud with a 2-minute timer so you never ramble over basic CRUD details.',
  },
  {
    id: 'iq-hr-6',
    category: 'HR & Behavioral',
    difficulty: 'Beginner',
    companyStyle: 'HR & Final Culture-Fit Rounds',
    question: 'What is your biggest technical weakness and how are you actively improving it?',
    conciseAnswer:
      'Pick a genuine, non-fatal engineering area you have actively worked on (e.g., jumping into code before writing edge-case test cases, or underestimating CSS/accessibility polish), describe the concrete habit or tooling you adopted to fix it, and give a recent example showing measurable progress.',
    keyTalkingPoints: [
      'Avoid fake strengths disguised as weaknesses ("I am too much of a perfectionist").',
      'Never pick a core job disqualifier (e.g., "I dislike debugging" for an SDE role).',
      'Show self-awareness and a repeatable engineering habit you now practice.',
    ],
    followUpTip: 'Keep the answer calm, honest, and 45–60 seconds long.',
  },
];

export const INTERVIEW_PRACTICE_PROBLEMS: InterviewPracticeProblem[] = [
  // --- ARRAYS & HASHING (4) ---
  {
    id: 'pp-arr-1',
    title: 'Two Sum',
    topic: 'Arrays & Hashing',
    difficulty: 'Easy',
    companyStyle: 'Amazon · Google · TCS Digital',
    statement:
      'Given an array of integers `nums` and an integer `target`, return indices of the two distinct numbers such that they add up to `target`. Assume exactly one solution exists.',
    exampleInput: 'nums = [2, 7, 11, 15], target = 9',
    exampleOutput: '[0, 1] (because nums[0] + nums[1] == 9)',
    hint: 'As you scan element `x`, what complement value do you need to have seen earlier? Store seen values → index in a Hash Map.',
    approach:
      'Single-pass Hash Map: for each index `i`, check if `target - nums[i]` exists in `seen`. If yes, return `[seen.get(complement), i]`; otherwise store `seen.set(nums[i], i)`.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function twoSum(nums: number[], target: number): [number, number] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need)!, i];
    seen.set(nums[i], i);
  }
  return [-1, -1];
}`,
    practiceUrl: 'https://leetcode.com/problems/two-sum/',
  },
  {
    id: 'pp-arr-2',
    title: 'Subarray Sum Equals K',
    topic: 'Arrays & Hashing',
    difficulty: 'Medium',
    companyStyle: 'Meta · Amazon · Microsoft',
    statement:
      'Given an array of integers `nums` (which may contain negative numbers) and an integer `k`, return the total number of contiguous subarrays whose sum equals `k`.',
    exampleInput: 'nums = [1, 2, 3, -3, 1, 1, 1], k = 3',
    exampleOutput: '6',
    hint: 'Prefix sum `P[j] - P[i] = k` means `P[i] = P[j] - k`. Track frequencies of every prefix sum seen so far, initialized with `{0: 1}`.',
    approach:
      'Maintain running `prefixSum` and a map `freq` of prefix sum counts (`freq.set(0, 1)`). At each element, add `freq.get(prefixSum - k) ?? 0` to `count`, then increment `freq[prefixSum]`.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function subarraySum(nums: number[], k: number): number {
  const freq = new Map<number, number>([[0, 1]]);
  let sum = 0;
  let ans = 0;
  for (const x of nums) {
    sum += x;
    ans += freq.get(sum - k) ?? 0;
    freq.set(sum, (freq.get(sum) ?? 0) + 1);
  }
  return ans;
}`,
    practiceUrl: 'https://leetcode.com/problems/subarray-sum-equals-k/',
  },
  {
    id: 'pp-arr-3',
    title: 'Product of Array Except Self',
    topic: 'Arrays & Hashing',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Apple · Uber',
    statement:
      'Given an integer array `nums`, return an array `answer` where `answer[i]` equals the product of all elements except `nums[i]` — in O(N) time and WITHOUT using the division operator.',
    exampleInput: 'nums = [1, 2, 3, 4]',
    exampleOutput: '[24, 12, 8, 6]',
    hint: 'Compute prefix products left-to-right directly into `answer`, then multiply by a running suffix product right-to-left.',
    approach:
      'First pass writes `answer[i] = product of nums[0..i-1]`. Second pass multiplies `answer[i]` by running `suffix` from right to left, achieving O(1) extra space (excluding output).',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1) extra',
    solutionLanguage: 'TypeScript',
    solutionCode: `function productExceptSelf(nums: number[]): number[] {
  const n = nums.length;
  const out = new Array<number>(n).fill(1);
  let prefix = 1;
  for (let i = 0; i < n; i++) {
    out[i] = prefix;
    prefix *= nums[i];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] *= suffix;
    suffix *= nums[i];
  }
  return out;
}`,
    practiceUrl: 'https://leetcode.com/problems/product-of-array-except-self/',
  },
  {
    id: 'pp-arr-4',
    title: 'Longest Consecutive Sequence',
    topic: 'Arrays & Hashing',
    difficulty: 'Medium',
    companyStyle: 'Google · Microsoft · Bloomberg',
    statement:
      'Given an unsorted array of integers `nums`, return the length of the longest consecutive elements sequence in O(N) time.',
    exampleInput: 'nums = [100, 4, 200, 1, 3, 2]',
    exampleOutput: '4 (sequence [1, 2, 3, 4])',
    hint: 'Put all numbers into a HashSet. Only start counting upward from `x` if `x - 1` is NOT in the set (so `x` is the start of a run).',
    approach:
      'Each number is visited at most twice (once in the outer loop and once in an inner streak expansion), guaranteeing linear O(N) time.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function longestConsecutive(nums: number[]): number {
  const set = new Set(nums);
  let best = 0;
  for (const x of set) {
    if (!set.has(x - 1)) {
      let len = 1;
      while (set.has(x + len)) len++;
      best = Math.max(best, len);
    }
  }
  return best;
}`,
    practiceUrl: 'https://leetcode.com/problems/longest-consecutive-sequence/',
  },

  // --- TWO POINTERS & SLIDING WINDOW (4) ---
  {
    id: 'pp-sw-1',
    title: 'Longest Substring Without Repeating Characters',
    topic: 'Two Pointers & Sliding Window',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Microsoft · Flipkart',
    statement:
      'Given a string `s`, find the length of the longest substring without duplicate characters.',
    exampleInput: 's = "abcabcbb"',
    exampleOutput: '3 ("abc")',
    hint: 'Store the last seen index of each character. When a duplicate appears inside the current window `[left..right]`, jump `left` directly to `lastIdx + 1`.',
    approach:
      'Sliding window with a `Map<string, number>` storing latest index of every character. Update `left = Math.max(left, prev + 1)` and track max `right - left + 1`.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(min(N, charset))',
    solutionLanguage: 'TypeScript',
    solutionCode: `function lengthOfLongestSubstring(s: string): number {
  const last = new Map<string, number>();
  let left = 0, best = 0;
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    if (last.has(ch) && last.get(ch)! >= left) {
      left = last.get(ch)! + 1;
    }
    last.set(ch, r);
    best = Math.max(best, r - left + 1);
  }
  return best;
}`,
    practiceUrl: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
  },
  {
    id: 'pp-sw-2',
    title: 'Container With Most Water',
    topic: 'Two Pointers & Sliding Window',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Google · Goldman Sachs',
    statement:
      'Given `n` vertical lines with heights `height[i]`, find two lines that together with the x-axis hold the maximum amount of water.',
    exampleInput: 'height = [1, 8, 6, 2, 5, 4, 8, 3, 7]',
    exampleOutput: '49 (between heights 8 and 7, width 7)',
    hint: 'Start pointers at both ends (`L = 0, R = n - 1`). Moving the taller pointer inward can never increase area — always move the shorter pointer!',
    approach:
      'Greedy two pointers converging inward: compute `Math.min(height[l], height[r]) * (r - l)` and advance whichever side has the smaller height.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function maxArea(h: number[]): number {
  let l = 0, r = h.length - 1, best = 0;
  while (l < r) {
    best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
    if (h[l] < h[r]) l++;
    else r--;
  }
  return best;
}`,
    practiceUrl: 'https://leetcode.com/problems/container-with-most-water/',
  },
  {
    id: 'pp-sw-3',
    title: '3Sum (Unique Triplets Summing to Zero)',
    topic: 'Two Pointers & Sliding Window',
    difficulty: 'Medium',
    companyStyle: 'Meta · Amazon · Adobe',
    statement:
      'Given an integer array `nums`, return all unique triplets `[nums[i], nums[j], nums[k]]` such that `i != j != k` and their sum equals `0`.',
    exampleInput: 'nums = [-1, 0, 1, 2, -1, -4]',
    exampleOutput: '[[-1, -1, 2], [-1, 0, 1]]',
    hint: 'Sort the array first. Fix `nums[i]` (skipping duplicates) and run Two-Pointer Two Sum on `[i+1..n-1]`.',
    approach:
      'Sorting enables O(N) two-pointer inner search per `i` plus effortless duplicate skipping without needing a triplet HashSet.',
    timeComplexity: 'O(N^2)',
    spaceComplexity: 'O(1) extra',
    solutionLanguage: 'TypeScript',
    solutionCode: `function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const res: number[][] = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let l = i + 1, r = nums.length - 1;
    while (l < r) {
      const s = nums[i] + nums[l] + nums[r];
      if (s === 0) {
        res.push([nums[i], nums[l++], nums[r--]]);
        while (l < r && nums[l] === nums[l - 1]) l++;
        while (l < r && nums[r] === nums[r + 1]) r--;
      } else if (s < 0) l++;
      else r--;
    }
  }
  return res;
}`,
    practiceUrl: 'https://leetcode.com/problems/3sum/',
  },
  {
    id: 'pp-sw-4',
    title: 'Minimum Window Substring',
    topic: 'Two Pointers & Sliding Window',
    difficulty: 'Hard',
    companyStyle: 'Meta · Uber · Google',
    statement:
      'Given strings `s` and `t`, return the minimum window substring of `s` such that every character in `t` (including duplicates) is included in the window, or `""` if none exists.',
    exampleInput: 's = "ADOBECODEBANC", t = "ABC"',
    exampleOutput: '"BANC"',
    hint: 'Track `required` distinct characters satisfied. Expand `right` until `formed === required`, then shrink `left` while maintaining validity to minimize length.',
    approach:
      'Classic variable sliding window with frequency counts (`need` and `have`). Both `left` and `right` traverse `s` at most once.',
    timeComplexity: 'O(|s| + |t|)',
    spaceComplexity: 'O(|charset|)',
    solutionLanguage: 'Python',
    solutionCode: `from collections import Counter

def min_window(s: str, t: str) -> str:
    need = Counter(t)
    missing = len(t)
    left = best_l = best_r = 0
    for right, ch in enumerate(s, 1):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        if missing == 0:
            while left < right and need[s[left]] < 0:
                need[s[left]] += 1
                left += 1
            if best_r == 0 or right - left < best_r - best_l:
                best_l, best_r = left, right
            need[s[left]] += 1
            missing += 1
            left += 1
    return s[best_l:best_r]`,
    practiceUrl: 'https://leetcode.com/problems/minimum-window-substring/',
  },

  // --- STACKS, HEAPS & LINKED LISTS (4) ---
  {
    id: 'pp-st-1',
    title: 'Valid Parentheses',
    topic: 'Stacks, Heaps & Linked Lists',
    difficulty: 'Easy',
    companyStyle: 'TCS · Infosys · Amazon',
    statement:
      'Given a string containing `()[]{}`, determine whether every opening bracket is closed by the same type in the correct LIFO order.',
    exampleInput: 's = "({[]})"',
    exampleOutput: 'true',
    hint: 'Push opening brackets onto a stack; on each closing bracket, verify the stack top matches its partner.',
    approach:
      'Use a stack and a map `{ ")": "(", "]": "[", "}": "{" }`. At the end, the stack must be empty.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function isValid(s: string): boolean {
  const pair: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const st: string[] = [];
  for (const ch of s) {
    if (ch in pair) {
      if (st.pop() !== pair[ch]) return false;
    } else {
      st.push(ch);
    }
  }
  return st.length === 0;
}`,
    practiceUrl: 'https://leetcode.com/problems/valid-parentheses/',
  },
  {
    id: 'pp-st-2',
    title: 'Reverse a Linked List & Detect Cycle (Floyd’s Tortoise-Hare)',
    topic: 'Stacks, Heaps & Linked Lists',
    difficulty: 'Easy',
    companyStyle: 'Microsoft · Cisco · Qualcomm',
    statement:
      'Reverse a singly linked list in-place in O(1) space, and explain how to detect if a linked list contains a cycle without extra memory.',
    exampleInput: 'head = 1 -> 2 -> 3 -> 4 -> null',
    exampleOutput: '4 -> 3 -> 2 -> 1 -> null',
    hint: 'Maintain three pointers (`prev`, `curr`, `next`) for reversal; for cycle detection, move `slow` by 1 and `fast` by 2.',
    approach:
      'Iterative pointer rewiring reverses in one O(N) pass with O(1) space. Floyd’s slow/fast pointers always meet inside a cycle if one exists.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    solutionLanguage: 'TypeScript',
    solutionCode: `interface ListNode { val: number; next: ListNode | null; }

function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  let curr = head;
  while (curr) {
    const nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  return prev;
}`,
    practiceUrl: 'https://leetcode.com/problems/reverse-linked-list/',
  },
  {
    id: 'pp-st-3',
    title: 'Largest Rectangle in Histogram',
    topic: 'Stacks, Heaps & Linked Lists',
    difficulty: 'Hard',
    companyStyle: 'Google · Amazon · Flipkart',
    statement:
      'Given an array of bar heights `heights` where each bar has width 1, find the area of the largest rectangle inside the histogram.',
    exampleInput: 'heights = [2, 1, 5, 6, 2, 3]',
    exampleOutput: '10 (bars 5 and 6 form height 5 × width 2)',
    hint: 'Maintain a monotonic increasing stack of indices. Whenever a shorter bar arrives, pop taller bars — the popped bar’s width spans from the new stack top to the current index.',
    approach:
      'Append a sentinel height `0` so all remaining bars flush automatically. Each index is pushed and popped once.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function largestRectangleArea(heights: number[]): number {
  const st: number[] = [];
  let maxArea = 0;
  for (let i = 0; i <= heights.length; i++) {
    const h = i === heights.length ? 0 : heights[i];
    while (st.length && heights[st[st.length - 1]] > h) {
      const height = heights[st.pop()!];
      const width = st.length ? i - st[st.length - 1] - 1 : i;
      maxArea = Math.max(maxArea, height * width);
    }
    st.push(i);
  }
  return maxArea;
}`,
    practiceUrl: 'https://leetcode.com/problems/largest-rectangle-in-histogram/',
  },
  {
    id: 'pp-st-4',
    title: 'Kth Largest Element in an Array',
    topic: 'Stacks, Heaps & Linked Lists',
    difficulty: 'Medium',
    companyStyle: 'Meta · Amazon · LinkedIn',
    statement:
      'Given an integer array `nums` and an integer `k`, return the `k`-th largest element in the array without sorting the entire array.',
    exampleInput: 'nums = [3, 2, 1, 5, 6, 4], k = 2',
    exampleOutput: '5',
    hint: 'Maintain a Min-Heap of size `k` (O(N log k)) or use QuickSelect with a random pivot for O(N) expected time.',
    approach:
      'QuickSelect partitions around a random pivot like QuickSort, recursing only into the half containing index `n - k`. Min-heap of size `k` is optimal for streaming data.',
    timeComplexity: 'O(N log k) Heap / O(N) avg QuickSelect',
    spaceComplexity: 'O(k) Heap',
    solutionLanguage: 'Python',
    solutionCode: `import heapq

def find_kth_largest(nums: list[int], k: int) -> int:
    heap: list[int] = []
    for x in nums:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:
            heapq.heapreplace(heap, x)
    return heap[0]`,
    practiceUrl: 'https://leetcode.com/problems/kth-largest-element-in-an-array/',
  },

  // --- TREES & GRAPHS (4) ---
  {
    id: 'pp-tg-1',
    title: 'Lowest Common Ancestor (LCA) of a Binary Tree',
    topic: 'Trees & Graphs',
    difficulty: 'Medium',
    companyStyle: 'Meta · Amazon · Microsoft',
    statement:
      'Given a binary tree and two nodes `p` and `q`, find their Lowest Common Ancestor (the deepest node that has both `p` and `q` as descendants).',
    exampleInput: 'root = [3,5,1,6,2,0,8], p = 5, q = 1',
    exampleOutput: '3',
    hint: 'Run postorder DFS: if a node matches `p` or `q`, return it. If both left and right recursive calls return non-null, the current node is the LCA!',
    approach:
      'Single bottom-up DFS returning whichever target (or LCA) was found in each subtree.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(H) recursion stack',
    solutionLanguage: 'TypeScript',
    solutionCode: `interface TreeNode { val: number; left: TreeNode | null; right: TreeNode | null; }

function lowestCommonAncestor(root: TreeNode | null, p: TreeNode, q: TreeNode): TreeNode | null {
  if (!root || root === p || root === q) return root;
  const left = lowestCommonAncestor(root.left, p, q);
  const right = lowestCommonAncestor(root.right, p, q);
  if (left && right) return root;
  return left ?? right;
}`,
    practiceUrl: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/',
  },
  {
    id: 'pp-tg-2',
    title: 'Number of Islands (Grid DFS/BFS)',
    topic: 'Trees & Graphs',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Google · Microsoft',
    statement:
      'Given an `m × n` 2D grid of `"1"`s (land) and `"0"`s (water), count the total number of distinct 4-directionally connected islands.',
    exampleInput: 'grid = [["1","1","0"],["1","0","0"],["0","0","1"]]',
    exampleOutput: '2',
    hint: 'Whenever you hit an unvisited `"1"`, increment count and flood-fill its entire connected island to `"0"` using DFS or BFS.',
    approach:
      'Iterate over every cell; each unvisited land cell triggers one flood-fill marking all reachable land cells visited so every cell is processed O(1) times.',
    timeComplexity: 'O(M × N)',
    spaceComplexity: 'O(M × N) worst-case recursion/queue',
    solutionLanguage: 'TypeScript',
    solutionCode: `function numIslands(grid: string[][]): number {
  const m = grid.length, n = grid[0].length;
  let islands = 0;
  const dfs = (r: number, c: number) => {
    if (r < 0 || c < 0 || r >= m || c >= n || grid[r][c] !== '1') return;
    grid[r][c] = '0';
    dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1);
  };
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === '1') { islands++; dfs(r, c); }
    }
  }
  return islands;
}`,
    practiceUrl: 'https://leetcode.com/problems/number-of-islands/',
  },
  {
    id: 'pp-tg-3',
    title: 'Course Schedule (Topological Sort / Cycle Detection)',
    topic: 'Trees & Graphs',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Uber · Google',
    statement:
      'Given `numCourses` and prerequisite pairs `[a, b]` (must take `b` before `a`), return `true` if you can finish all courses (no dependency cycle).',
    exampleInput: 'numCourses = 4, prerequisites = [[1,0],[2,1],[3,2]]',
    exampleOutput: 'true',
    hint: 'Build an adjacency list `b -> a` and compute `inDegree[a]`. Enqueue all courses with `inDegree === 0` (Kahn’s BFS).',
    approach:
      'Repeatedly pop zero-indegree courses and decrement neighbors’ indegrees. All courses can be finished iff processed count equals `numCourses`.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function canFinish(numCourses: number, prereqs: [number, number][]): boolean {
  const adj: number[][] = Array.from({ length: numCourses }, () => []);
  const indeg = new Array<number>(numCourses).fill(0);
  for (const [a, b] of prereqs) { adj[b].push(a); indeg[a]++; }
  const q: number[] = [];
  for (let i = 0; i < numCourses; i++) if (indeg[i] === 0) q.push(i);
  let done = 0;
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    done++;
    for (const v of adj[u]) if (--indeg[v] === 0) q.push(v);
  }
  return done === numCourses;
}`,
    practiceUrl: 'https://leetcode.com/problems/course-schedule/',
  },
  {
    id: 'pp-tg-4',
    title: 'Network Delay Time (Dijkstra Shortest Path)',
    topic: 'Trees & Graphs',
    difficulty: 'Medium',
    companyStyle: 'Google · Cisco · Uber',
    statement:
      'Given directed weighted edges `(u, v, w)` representing signal latency and a starting node `k`, return the minimum time for all `n` nodes to receive the signal, or `-1` if unreachable.',
    exampleInput: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2',
    exampleOutput: '2',
    hint: 'All latencies are non-negative — run Dijkstra’s algorithm from node `k` with a Min-Heap and take `max(dist[1..n])`.',
    approach:
      'Push `(0, k)` into a priority queue, relax outgoing edges whenever `d + w < dist[v]`, and skip stale heap entries where `d > dist[u]`.',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V + E)',
    solutionLanguage: 'Python',
    solutionCode: `import heapq

def network_delay_time(times: list[list[int]], n: int, k: int) -> int:
    adj = [[] for _ in range(n + 1)]
    for u, v, w in times:
        adj[u].append((v, w))
    dist = [float('inf')] * (n + 1)
    dist[k] = 0
    pq = [(0, k)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    ans = max(dist[1:])
    return -1 if ans == float('inf') else int(ans)`,
    practiceUrl: 'https://leetcode.com/problems/network-delay-time/',
  },

  // --- DYNAMIC PROGRAMMING (4) ---
  {
    id: 'pp-dp-1',
    title: 'Coin Change (Minimum Coins)',
    topic: 'Dynamic Programming',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Flipkart · DE Shaw',
    statement:
      'Given coin denominations `coins` and a total `amount`, return the fewest number of coins needed to make up `amount`, or `-1` if impossible.',
    exampleInput: 'coins = [1, 2, 5], amount = 11',
    exampleOutput: '3 (5 + 5 + 1)',
    hint: 'Define `dp[x]` = minimum coins to form amount `x`. Transition: `dp[x] = min(dp[x], 1 + dp[x - c])` for each coin `c <= x`.',
    approach:
      'Bottom-up unbounded knapsack DP initialized with `Infinity` and `dp[0] = 0`. Note that greedy fails on cases like `coins = [1, 3, 4], amount = 6`.',
    timeComplexity: 'O(amount × |coins|)',
    spaceComplexity: 'O(amount)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function coinChange(coins: number[], amount: number): number {
  const dp = new Array<number>(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    practiceUrl: 'https://leetcode.com/problems/coin-change/',
  },
  {
    id: 'pp-dp-2',
    title: 'Longest Increasing Subsequence (LIS)',
    topic: 'Dynamic Programming',
    difficulty: 'Medium',
    companyStyle: 'Google · Microsoft · Atlassian',
    statement:
      'Given an integer array `nums`, return the length of the longest strictly increasing subsequence. Bonus: achieve O(N log N) time.',
    exampleInput: 'nums = [10, 9, 2, 5, 3, 7, 101, 18]',
    exampleOutput: '4 ([2, 3, 7, 101])',
    hint: 'Maintain `tails[len]` = smallest possible tail value of an increasing subsequence of length `len + 1`. Binary search (`lower_bound`) for each `x`.',
    approach:
      'Patience sorting with binary search keeps `tails` sorted and replaces the first element `>= x` (or appends if `x` is larger than all).',
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function lengthOfLIS(nums: number[]): number {
  const tails: number[] = [];
  for (const x of nums) {
    let lo = 0, hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}`,
    practiceUrl: 'https://leetcode.com/problems/longest-increasing-subsequence/',
  },
  {
    id: 'pp-dp-3',
    title: 'Longest Common Subsequence (LCS)',
    topic: 'Dynamic Programming',
    difficulty: 'Medium',
    companyStyle: 'Amazon · Adobe · Infosys SP',
    statement:
      'Given two strings `text1` and `text2`, return the length of their longest common subsequence.',
    exampleInput: 'text1 = "abcde", text2 = "ace"',
    exampleOutput: '3 ("ace")',
    hint: 'If `text1[i] === text2[j]`, take `1 + dp[i-1][j-1]`; otherwise take `max(dp[i-1][j], dp[i][j-1])`.',
    approach:
      'Classic 2D string DP (can be space-optimized to two 1D rows of length `min(m, n)`). Foundation for git diff and Edit Distance.',
    timeComplexity: 'O(M × N)',
    spaceComplexity: 'O(N) rolling row',
    solutionLanguage: 'TypeScript',
    solutionCode: `function longestCommonSubsequence(a: string, b: string): number {
  let prev = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const curr = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      curr[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1] + 1
        : Math.max(prev[j], curr[j - 1]);
    }
    prev = curr;
  }
  return prev[b.length];
}`,
    practiceUrl: 'https://leetcode.com/problems/longest-common-subsequence/',
  },
  {
    id: 'pp-dp-4',
    title: 'House Robber (Linear State DP)',
    topic: 'Dynamic Programming',
    difficulty: 'Medium',
    companyStyle: 'Google · Cisco · Swiggy',
    statement:
      'Given an array `nums` of money in each house along a street, find the maximum amount you can rob without robbing two adjacent houses.',
    exampleInput: 'nums = [2, 7, 9, 3, 1]',
    exampleOutput: '12 (2 + 9 + 1)',
    hint: 'At house `i`, either skip it (`prev1`) or rob it (`prev2 + nums[i]`). Only the last 2 states are needed!',
    approach:
      'O(1) space state compression over `dp[i] = Math.max(dp[i-1], dp[i-2] + nums[i])`.',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    solutionLanguage: 'TypeScript',
    solutionCode: `function rob(nums: number[]): number {
  let prev2 = 0, prev1 = 0;
  for (const x of nums) {
    const cur = Math.max(prev1, prev2 + x);
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
    practiceUrl: 'https://leetcode.com/problems/house-robber/',
  },

  // --- SQL QUERIES (4) ---
  {
    id: 'pp-sql-1',
    title: 'Department Top Three Salaries',
    topic: 'SQL Queries',
    difficulty: 'Hard',
    companyStyle: 'Amazon · Meta · Oracle',
    statement:
      'Given `Employee(id, name, salary, departmentId)` and `Department(id, name)`, return all employees who earn one of the top 3 unique salaries in their department.',
    exampleInput: 'IT dept salaries: [90K, 85K, 85K, 70K, 60K]',
    exampleOutput: 'Returns employees with 90K, 85K, 85K, and 70K (excludes 60K)',
    hint: 'Use `DENSE_RANK() OVER (PARTITION BY departmentId ORDER BY salary DESC)` inside a CTE because top 3 *unique* salaries allow ties.',
    approach:
      'Join `Employee` with `Department`, compute `DENSE_RANK()` per department, and keep `rnk <= 3`.',
    timeComplexity: 'O(N log N) sort per partition',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'SQL',
    solutionCode: `WITH dept_ranks AS (
  SELECT
    d.name AS department,
    e.name AS employee,
    e.salary,
    DENSE_RANK() OVER (
      PARTITION BY e.department_id
      ORDER BY e.salary DESC
    ) AS rnk
  FROM employee e
  JOIN department d ON d.id = e.department_id
)
SELECT department, employee, salary
FROM dept_ranks
WHERE rnk <= 3;`,
    practiceUrl: 'https://leetcode.com/problems/department-top-three-salaries/',
  },
  {
    id: 'pp-sql-2',
    title: 'Find Duplicate Emails & Delete Duplicates Safely',
    topic: 'SQL Queries',
    difficulty: 'Easy',
    companyStyle: 'TCS · Infosys · Razorpay',
    statement:
      'Write a SQL query to find all duplicate emails in a `users` table, and a second query to retain only the lowest `id` per email.',
    exampleInput: 'users: [(1,"a@b.com"), (2,"c@d.com"), (3,"a@b.com")]',
    exampleOutput: 'Duplicate: "a@b.com"; keep id=1, delete id=3',
    hint: 'Use `GROUP BY email HAVING COUNT(*) > 1` for detection, and `ROW_NUMBER() OVER (PARTITION BY email ORDER BY id)` for safe deduplication.',
    approach:
      'PostgreSQL supports `DELETE FROM users WHERE id IN (SELECT id FROM ranked WHERE rn > 1)` cleanly and index-friendly.',
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'SQL',
    solutionCode: `-- 1. Detect duplicate emails
SELECT email, COUNT(*) AS occurrences
FROM users
GROUP BY email
HAVING COUNT(*) > 1;

-- 2. Delete duplicate rows keeping lowest id
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
  FROM users
)
DELETE FROM users
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);`,
    practiceUrl: 'https://leetcode.com/problems/duplicate-emails/',
  },
  {
    id: 'pp-sql-3',
    title: '7-Day Rolling Active Users / Moving Average',
    topic: 'SQL Queries',
    difficulty: 'Medium',
    companyStyle: 'Swiggy · Uber · Analytics & SDE',
    statement:
      'Given daily revenue table `daily_sales(sale_date, amount)`, compute each day’s 7-day rolling revenue sum and average ordered by `sale_date`.',
    exampleInput: 'daily_sales rows from 2026-01-01 to 2026-01-14',
    exampleOutput: 'Each date paired with its 7-day trailing sum and average',
    hint: 'Use a window frame `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` (or `RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW` if dates have gaps).',
    approach:
      'Window frame computes sliding aggregates in a single ordered scan without O(N^2) self-joins.',
    timeComplexity: 'O(N log N)',
    spaceComplexity: 'O(N)',
    solutionLanguage: 'SQL',
    solutionCode: `SELECT
  sale_date,
  amount,
  SUM(amount) OVER (
    ORDER BY sale_date
    RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW
  ) AS rolling_7d_sum,
  ROUND(AVG(amount) OVER (
    ORDER BY sale_date
    RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW
  ), 2) AS rolling_7d_avg
FROM daily_sales
ORDER BY sale_date;`,
    practiceUrl: 'https://sqlbolt.com/',
  },
  {
    id: 'pp-sql-4',
    title: 'Customers Who Never Ordered (LEFT JOIN vs NOT EXISTS)',
    topic: 'SQL Queries',
    difficulty: 'Easy',
    companyStyle: 'SAP · Deloitte · Amazon',
    statement:
      'Given `customers(id, name)` and `orders(id, customer_id)`, return all customers who have never placed an order — and avoid the `NOT IN` NULL trap.',
    exampleInput: 'customers=[1:Asha, 2:Rohan], orders=[customer_id=1]',
    exampleOutput: 'Rohan',
    hint: 'If `orders.customer_id` contains even one `NULL`, `NOT IN` returns zero rows! Prefer `NOT EXISTS` or `LEFT JOIN ... WHERE o.id IS NULL`.',
    approach:
      'PostgreSQL optimizes `NOT EXISTS` into a fast Hash Anti-Join that is completely immune to nullable foreign keys.',
    timeComplexity: 'O(N + M)',
    spaceComplexity: 'O(M)',
    solutionLanguage: 'SQL',
    solutionCode: `SELECT c.id, c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.customer_id = c.id
);`,
    practiceUrl: 'https://leetcode.com/problems/customers-who-never-order/',
  },
];

export const INTERVIEW_CHEAT_SHEETS: InterviewCheatSheet[] = [
  {
    id: 'cs-aptitude-formulas',
    title: 'Quantitative Aptitude Master Formula Sheet',
    category: 'Aptitude',
    readTime: '4 min read',
    summary:
      'High-yield placement OA formulas for TCS NQT, Infosys, Deloitte, and Goldman Sachs speed rounds.',
    sections: [
      {
        heading: 'Time, Speed, Trains & Work',
        points: [
          'km/h to m/s: multiply by 5/18; m/s to km/h: multiply by 18/5.',
          'Equal-distance average speed: 2xy / (x + y) (harmonic mean, never arithmetic mean).',
          'Relative speed: opposite directions = (u + v); same direction = |u - v|.',
          'Time & Work: if A takes a days and B takes b days, together = (a × b) / (a + b).',
        ],
      },
      {
        heading: 'Percentages, Profit-Loss & Interest',
        points: [
          'If price rises by R%, reduce consumption by [R / (100 + R)] × 100% to keep spend constant.',
          'Successive percentage changes a% and b%: net = a + b + (ab / 100)%.',
          '2-year CI − SI difference = P × (r / 100)^2; 3-year CI − SI = P(r/100)^2 × (3 + r/100).',
        ],
      },
      {
        heading: 'Probability, P&C & Clocks',
        points: [
          'Clock hand acute angle at H:M = |30H − 5.5M| (if > 180°, subtract from 360°).',
          'Permutations P(n,r) = n! / (n − r)!; Combinations C(n,r) = n! / [r!(n − r)!].',
          'Trailing zeros in n! = floor(n/5) + floor(n/25) + floor(n/125) + ...',
        ],
      },
    ],
  },
  {
    id: 'cs-dsa-patterns',
    title: 'DSA Pattern Selector & Big-O Cheat Sheet',
    category: 'DSA Patterns',
    readTime: '5 min read',
    summary:
      'Instantly map input constraints and problem clues to the optimal algorithm during 45-minute coding rounds.',
    sections: [
      {
        heading: 'Constraint-to-Complexity Heuristic',
        points: [
          'N <= 20 → Backtracking / Bitmask DP O(2^N or N·2^N).',
          'N <= 500 → Floyd-Warshall / Interval DP O(N^3).',
          'N <= 5,000 → 2D DP / Nested Two Pointers O(N^2).',
          'N <= 10^5 → Sorting, Binary Search, Heap, Segment Tree, Dijkstra O(N log N) or O(N).',
          'N >= 10^9 → Binary Search on Answer, Math, or Matrix Exponentiation O(log N).',
        ],
      },
      {
        heading: 'Clue-to-Pattern Playbook',
        points: [
          'Sorted array or "minimum maximum / maximum minimum" → Binary Search on Answer.',
          'Contiguous subarray (all positive) → Sliding Window; with negatives → Prefix Sum + HashMap.',
          'Next greater/smaller element or histogram area → Monotonic Stack.',
          'Top-K / Kth largest / Merge K sorted lists → Min/Max Heap (Priority Queue).',
          'Dynamic connectivity / grouping / MST → Disjoint Set Union (Union-Find).',
          'Shortest path unweighted → BFS; weighted >= 0 → Dijkstra; dependencies → Kahn’s Topo Sort.',
        ],
      },
    ],
  },
  {
    id: 'cs-os-revision',
    title: 'Operating Systems Last-Minute Revision Notes',
    category: 'Core CS & SQL',
    readTime: '5 min read',
    summary:
      'Processes, threads, scheduling, synchronization, deadlocks, and virtual memory in one crisp reference.',
    sections: [
      {
        heading: 'Scheduling & Concurrency',
        points: [
          'Preemptive vs Non-preemptive: SJF minimizes average waiting time (SRTF is preemptive version); Round Robin optimizes response time.',
          'Mutex has ownership (only locker can unlock); Binary Semaphore signals across threads; Counting Semaphore gates N resource slots.',
          '4 Deadlock conditions: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait — break any one to prevent deadlock.',
        ],
      },
      {
        heading: 'Virtual Memory & Paging',
        points: [
          'Effective Access Time (EAT) = h(t_TLB + t_RAM) + (1 − h)(t_TLB + 2·t_RAM).',
          'Belady’s Anomaly affects FIFO replacement only (LRU & Optimal obey the stack property).',
          'Copy-on-Write (CoW) makes `fork()` near-instant by sharing read-only pages until a write triggers a copy.',
        ],
      },
    ],
  },
  {
    id: 'cs-dbms-sql',
    title: 'DBMS, SQL & Indexing Interview Revision Sheet',
    category: 'Core CS & SQL',
    readTime: '5 min read',
    summary:
      'SQL execution order, window functions, ACID isolation matrix, and PostgreSQL indexing rules.',
    sections: [
      {
        heading: 'SQL Logical Execution Order',
        points: [
          'FROM / JOIN → WHERE → GROUP BY → HAVING → Window Functions → SELECT → DISTINCT → ORDER BY → LIMIT/OFFSET.',
          'Never filter aggregates in WHERE; filter them in HAVING. Filter Window Functions inside a CTE/subquery.',
          'Prefer `NOT EXISTS` over `NOT IN` when the subquery column can contain NULL.',
        ],
      },
      {
        heading: 'Indexing & Isolation Essentials',
        points: [
          'Composite index `(a, b, c)` accelerates prefixes `(a)`, `(a, b)`, `(a, b, c)` — put equality columns before range columns.',
          'Read Uncommitted allows Dirty Reads; Read Committed blocks Dirty Reads; Repeatable Read blocks Non-Repeatable Reads; Serializable blocks Phantoms & Write Skew.',
          'PostgreSQL WAL (Write-Ahead Logging) guarantees Atomicity and Durability on crash recovery.',
        ],
      },
    ],
  },
  {
    id: 'cs-networks-security',
    title: 'Computer Networks & Web Security Rapid Sheet',
    category: 'Core CS & SQL',
    readTime: '4 min read',
    summary:
      'OSI/TCP-IP stack, HTTP status codes, CIDR subnetting, TLS 1.3, and OWASP Top 10 defenses.',
    sections: [
      {
        heading: 'Protocols & Subnetting',
        points: [
          'TCP: SYN → SYN-ACK → ACK (connection); FIN → ACK → FIN → ACK (teardown). Ports: HTTP 80, HTTPS 443, SSH 22, DNS 53, Postgres 5432.',
          'Usable IPv4 hosts in `/k` subnet = 2^(32 − k) − 2 (e.g., `/24` = 254, `/25` = 126, `/26` = 62, `/27` = 30, `/28` = 14).',
          'HTTP codes: 200 OK, 201 Created, 301/302 Redirect, 400 Bad Request, 401 Unauthenticated, 403 Forbidden, 404 Not Found, 409 Conflict, 429 Too Many Requests, 502/503 Upstream Error.',
        ],
      },
      {
        heading: 'OWASP Security Checklist',
        points: [
          'SQL Injection → always use parameterized queries / ORM placeholders.',
          'XSS → framework auto-escaping, CSP headers, `HttpOnly` cookies, sanitize external URLs (block `javascript:`).',
          'SSRF → validate http/https scheme, block loopback/private/cloud-metadata `169.254.169.254` on every hop.',
          'IDOR / Broken Access Control → re-verify resource ownership or role on every backend route.',
        ],
      },
    ],
  },
  {
    id: 'cs-system-design-numbers',
    title: 'System Design Architecture & Back-of-Envelope Numbers',
    category: 'System Design',
    readTime: '5 min read',
    summary:
      'Latency benchmarks, storage math, and core distributed building blocks for SDE-1/Intern design rounds.',
    sections: [
      {
        heading: 'Must-Know Latency & Scale Numbers',
        points: [
          'L1 Cache: ~1 ns | RAM read: ~100 ns | Redis/Local LAN: ~0.5 ms | SSD read: ~0.1–1 ms | Cross-region RTT: ~50–150 ms.',
          '1 day = 86,400 sec (~10^5 sec). 100M daily requests ≈ 1,150 QPS average (plan for 3x–5x peak ≈ 5,000 QPS).',
          '1 KB × 1M records = 1 GB; 1 KB × 1B records = 1 TB.',
        ],
      },
      {
        heading: 'Core Building Block Trade-Offs',
        points: [
          'SQL (PostgreSQL) for ACID relations & joins; NoSQL (Cassandra/DynamoDB) for massive horizontal write scale & flexible keys.',
          'Message Queues (Kafka/SQS) decouple producers from consumers, absorb traffic spikes, and enable async retries + DLQs.',
          'CAP Theorem: Under network Partition (P), choose Consistency (CP — banking/inventory) or Availability (AP — social feeds/DNS).',
        ],
      },
    ],
  },
];

export const INTERVIEW_STUDY_GUIDES: InterviewStudyGuide[] = [
  {
    id: 'guide-striver-sde',
    title: 'Striver SDE Sheet (191 Must-Do Interview Problems)',
    provider: 'takeUforward',
    category: 'DSA Patterns',
    format: 'Curated Sheet + Video Solutions',
    description:
      'Topic-by-topic placement roadmap covering arrays, linked lists, trees, graphs, tries, and dynamic programming for top product interviews.',
    url: 'https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems/',
  },
  {
    id: 'guide-neetcode-150',
    title: 'NeetCode 150 & Roadmap (Pattern-First DSA Guide)',
    provider: 'NeetCode',
    category: 'DSA Patterns',
    format: 'Interactive Tree + Video Explanations',
    description:
      'Visual dependency tree of 150 essential LeetCode problems grouped into 18 repeatable coding patterns with clean Python/C++/JS solutions.',
    url: 'https://neetcode.io/roadmap',
  },
  {
    id: 'guide-cp-algorithms',
    title: 'CP-Algorithms — Competitive & OA Algorithm Encyclopedia',
    provider: 'E-Maxx Open Source',
    category: 'DSA Patterns',
    format: 'Free Reference Handbook',
    description:
      'In-depth proofs and templates for Segment Trees, Fenwick Trees, KMP/Z-function, DSU, Dijkstra, and Number Theory for tough OAs.',
    url: 'https://cp-algorithms.com/',
  },
  {
    id: 'guide-cses-problem-set',
    title: 'CSES Problem Set (300 Classic Algorithmic Tasks)',
    provider: 'University of Helsinki',
    category: 'DSA Patterns',
    format: 'Online Judge & Problem Bank',
    description:
      'No-fluff benchmark problem set for Sorting, DP, Graphs, Range Queries, and Trees — widely recommended for Codeforces & Google prep.',
    url: 'https://cses.fi/problemset/',
  },
  {
    id: 'guide-indiabix-aptitude',
    title: 'Quantitative, Logical & Verbal Aptitude Practice Bank',
    provider: 'IndiaBIX',
    category: 'Aptitude',
    format: 'Free Practice Sets + Formulas',
    description:
      'Comprehensive solved aptitude problems covering probability, permutations, syllogisms, data interpretation, and TCS/Infosys OA patterns.',
    url: 'https://www.indiabix.com/aptitude/questions-and-answers/',
  },
  {
    id: 'guide-gfg-aptitude',
    title: 'Placement Aptitude & Puzzles Complete Prep Guide',
    provider: 'GeeksforGeeks',
    category: 'Aptitude',
    format: 'Topic Notes + Solved Puzzles',
    description:
      'Structured quantitative shortcuts, logical reasoning drills, and top 50 classic interview brainteasers asked at Goldman Sachs, Google, and Microsoft.',
    url: 'https://www.geeksforgeeks.org/aptitude-questions-and-answers/',
  },
  {
    id: 'guide-prepinsta-oa',
    title: 'Campus Placement OA Patterns (TCS NQT, Infosys, Accenture)',
    provider: 'PrepInsta Free Archives',
    category: 'Aptitude',
    format: 'Company-Wise Syllabus & Practice',
    description:
      'Breakdown of section timings, cutoff strategies, pseudocode rounds, and quantitative topic weights for major Indian campus drives.',
    url: 'https://prepinsta.com/all-about-tcs-nqt/',
  },
  {
    id: 'guide-system-design-primer',
    title: 'The System Design Primer (Open-Source Guide)',
    provider: 'GitHub Community',
    category: 'System Design',
    format: 'Interactive GitHub Handbook',
    description:
      'Visual guide to caching, load balancing, sharding, CAP theorem, message queues, and step-by-step architecture walkthroughs.',
    url: 'https://github.com/donnemartin/system-design-primer',
  },
  {
    id: 'guide-lld-awesome',
    title: 'Awesome Low-Level Design (LLD) & Machine Coding Guide',
    provider: 'Open Source GitHub',
    category: 'System Design',
    format: 'UML Diagrams + Code Solutions',
    description:
      'Hands-on OOP machine-coding solutions for Parking Lot, Splitwise, Elevator, Rate Limiter, and BookMyShow frequently asked at Flipkart & Swiggy.',
    url: 'https://github.com/ashishps1/awesome-low-level-design',
  },
  {
    id: 'guide-mit-distributed',
    title: 'MIT 6.824 Distributed Systems Lecture Notes & Papers',
    provider: 'MIT PDOS',
    category: 'System Design',
    format: 'Free University Lectures + Notes',
    description:
      'Deep-dive distributed architecture covering MapReduce, Raft consensus, Spanner, replication, and fault tolerance for senior-level clarity.',
    url: 'https://pdos.csail.mit.edu/6.824/schedule.html',
  },
  {
    id: 'guide-sqlbolt',
    title: 'SQLBolt + PostgreSQL Interview Query Drills',
    provider: 'SQLBolt',
    category: 'Core CS & SQL',
    format: 'Interactive Browser Exercises',
    description:
      'Practice JOINs, window functions, aggregations, and subquery optimization right in the browser before technical rounds.',
    url: 'https://sqlbolt.com/',
  },
  {
    id: 'guide-pgexercises',
    title: 'PostgreSQL Exercises (Joins, Aggregations & Window Functions)',
    provider: 'PGExercises',
    category: 'Core CS & SQL',
    format: 'Interactive SQL Judge',
    description:
      'Real PostgreSQL query challenges with instant grading and official query-plan explanations — ideal for backend & data interviews.',
    url: 'https://pgexercises.com/',
  },
  {
    id: 'guide-os-three-easy-pieces',
    title: 'Operating Systems: Three Easy Pieces (OSTEP)',
    provider: 'Univ. of Wisconsin-Madison',
    category: 'Core CS & SQL',
    format: 'Free Online Textbook',
    description:
      'Gold-standard free chapters on virtualization, CPU scheduling, locks, deadlocks, and file systems frequently tested in SDE interviews.',
    url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
  },
  {
    id: 'guide-refactoring-guru',
    title: 'Refactoring.Guru — Design Patterns Visual Catalog',
    provider: 'Refactoring.Guru',
    category: 'Core CS & SQL',
    format: 'Illustrated Reference + Code',
    description:
      'Crystal-clear diagrams and C++/Java/Python/TypeScript implementations of all 22 Gang of Four design patterns (Factory, Strategy, Observer, Singleton).',
    url: 'https://refactoring.guru/design-patterns',
  },
  {
    id: 'guide-tech-interview-handbook',
    title: 'Tech Interview Handbook (Resume, Behavioral & Coding)',
    provider: 'Yangshun Tay (Open Source)',
    category: 'HR & Resume',
    format: 'Complete Placement Playbook',
    description:
      'ATS-friendly engineering resume checklist, STAR behavioral frameworks, Blind 75 study schedules, and offer negotiation tips.',
    url: 'https://www.techinterviewhandbook.org/',
  },
  {
    id: 'guide-jakes-resume',
    title: 'Engineering Resume Guide & ATS LaTeX Template',
    provider: 'r/EngineeringResumes Wiki',
    category: 'HR & Resume',
    format: 'Free Wiki + LaTeX Template',
    description:
      'Battle-tested XYZ bullet formula ("Accomplished X as measured by Y, by doing Z"), project framing rules, and clean 1-page ATS templates.',
    url: 'https://www.overleaf.com/latex/templates/jakes-resume/syzfjbzwjncs',
  },
];

export interface AptitudeGradeReport {
  testSlug: string;
  testTitle: string;
  score: number;
  totalQuestions: number;
  accuracyPercent: number;
  xpEarned: number;
  results: Array<{
    questionId: string;
    selectedIndex: number | null;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export function gradeAptitudeMockTest(
  testSlug: string,
  answers: Record<string, number>
): AptitudeGradeReport | null {
  const mock = APTITUDE_MOCK_TESTS.find((t) => t.slug === testSlug);
  if (!mock) return null;

  let score = 0;
  const results = mock.questions.map((q) => {
    const raw = answers[q.id];
    const selectedIndex =
      typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw < q.options.length
        ? raw
        : null;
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

  const totalQuestions = mock.questions.length;
  const accuracyPercent = Math.round((score / totalQuestions) * 100);
  const xpEarned = score * 20 + (score === totalQuestions ? 30 : 0);

  return {
    testSlug: mock.slug,
    testTitle: mock.title,
    score,
    totalQuestions,
    accuracyPercent,
    xpEarned,
    results,
  };
}
