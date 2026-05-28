// ── Types ─────────────────────────────────────────────────────────────────────

export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type Confidence = 1 | 2 | 3  // 1=struggled, 2=got it, 3=confident

export interface LCProblem {
  id: string
  name: string
  difficulty: Difficulty
  topic: string
  pattern: string
  estimatedMinutes: number
  hint: string
  url: string
}

export interface ProblemRecord {
  problemId: string
  lastDate: string
  confidence: Confidence
  nextReviewDate: string
  solveCount: number
}

export interface LCState {
  topicIdx: number
  problemIdx: number
  history: ProblemRecord[]
  lastSessionDate: string | null
  consecutiveSkips: number
}

export interface ReviewItem {
  problem: LCProblem
  lastDate: string
  confidence: Confidence
  focusTip: string
}

export interface ConceptPreview {
  title: string
  description: string
  tomorrowHint: string
  resourceUrl: string
  resourceLabel: string
}

export interface LCSession {
  date: string
  reviewItem: ReviewItem | null
  newProblem: LCProblem
  conceptPreview: ConceptPreview
  notes: string[]
  topicName: string
  topicProgress: { done: number; total: number }
}

// ── NeetCode 150 Roadmap ──────────────────────────────────────────────────────

export const ROADMAP_TOPICS = [
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  'Stack',
  'Binary Search',
  'Linked List',
  'Trees',
  'Tries',
  'Heap / Priority Queue',
  'Backtracking',
  'Graphs',
  'Advanced Graphs',
  '1-D Dynamic Programming',
  '2-D Dynamic Programming',
  'Greedy',
  'Intervals',
  'Math & Geometry',
  'Bit Manipulation',
]

// ── Problem Database ──────────────────────────────────────────────────────────

export const PROBLEMS: LCProblem[] = [
  // Arrays & Hashing
  { id: 'contains-duplicate', name: 'Contains Duplicate', difficulty: 'Easy', topic: 'Arrays & Hashing', pattern: 'Hash Set', estimatedMinutes: 20, hint: 'Use a set to detect duplicates in one pass', url: 'https://leetcode.com/problems/contains-duplicate/' },
  { id: 'valid-anagram', name: 'Valid Anagram', difficulty: 'Easy', topic: 'Arrays & Hashing', pattern: 'Character Count', estimatedMinutes: 20, hint: 'Count character frequencies and compare', url: 'https://leetcode.com/problems/valid-anagram/' },
  { id: 'two-sum', name: 'Two Sum', difficulty: 'Easy', topic: 'Arrays & Hashing', pattern: 'Hash Map', estimatedMinutes: 20, hint: 'Map value → index, then look up the complement', url: 'https://leetcode.com/problems/two-sum/' },
  { id: 'group-anagrams', name: 'Group Anagrams', difficulty: 'Medium', topic: 'Arrays & Hashing', pattern: 'Sorted Key + Hash Map', estimatedMinutes: 30, hint: 'Sort each string to create the grouping key', url: 'https://leetcode.com/problems/group-anagrams/' },
  { id: 'top-k-frequent', name: 'Top K Frequent Elements', difficulty: 'Medium', topic: 'Arrays & Hashing', pattern: 'Bucket Sort', estimatedMinutes: 35, hint: 'Bucket sort by frequency avoids the heap entirely', url: 'https://leetcode.com/problems/top-k-frequent-elements/' },
  { id: 'product-except-self', name: 'Product of Array Except Self', difficulty: 'Medium', topic: 'Arrays & Hashing', pattern: 'Prefix / Suffix Product', estimatedMinutes: 35, hint: 'Build left products then right products in one pass each', url: 'https://leetcode.com/problems/product-of-array-except-self/' },
  { id: 'valid-sudoku', name: 'Valid Sudoku', difficulty: 'Medium', topic: 'Arrays & Hashing', pattern: 'Row / Col / Box Sets', estimatedMinutes: 40, hint: 'Track a set per row, column, and 3×3 box simultaneously', url: 'https://leetcode.com/problems/valid-sudoku/' },
  { id: 'longest-consecutive', name: 'Longest Consecutive Sequence', difficulty: 'Medium', topic: 'Arrays & Hashing', pattern: 'Hash Set Sequence Start', estimatedMinutes: 45, hint: 'Only start counting when n-1 is NOT in the set', url: 'https://leetcode.com/problems/longest-consecutive-sequence/' },
  // Two Pointers
  { id: 'valid-palindrome', name: 'Valid Palindrome', difficulty: 'Easy', topic: 'Two Pointers', pattern: 'Two Pointers', estimatedMinutes: 20, hint: 'Converge from both ends, skip non-alphanumeric', url: 'https://leetcode.com/problems/valid-palindrome/' },
  { id: 'two-sum-ii', name: 'Two Sum II', difficulty: 'Medium', topic: 'Two Pointers', pattern: 'Two Pointers on Sorted Array', estimatedMinutes: 25, hint: 'Move left up or right down based on sum vs target', url: 'https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/' },
  { id: 'three-sum', name: 'Three Sum', difficulty: 'Medium', topic: 'Two Pointers', pattern: 'Sort + Two Pointers', estimatedMinutes: 45, hint: 'Sort, fix one element, two-pointer the rest — skip duplicates', url: 'https://leetcode.com/problems/3sum/' },
  { id: 'container-with-water', name: 'Container With Most Water', difficulty: 'Medium', topic: 'Two Pointers', pattern: 'Greedy Two Pointers', estimatedMinutes: 30, hint: 'Always move the shorter wall inward', url: 'https://leetcode.com/problems/container-with-most-water/' },
  { id: 'trapping-rain-water', name: 'Trapping Rain Water', difficulty: 'Hard', topic: 'Two Pointers', pattern: 'Two Pointers + Running Max', estimatedMinutes: 60, hint: 'Water at i = min(maxL, maxR) − h[i]; move the smaller side', url: 'https://leetcode.com/problems/trapping-rain-water/' },
  // Sliding Window
  { id: 'best-time-stock', name: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', topic: 'Sliding Window', pattern: 'Track Running Min', estimatedMinutes: 25, hint: 'Track minimum price seen so far, update max profit each step', url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/' },
  { id: 'longest-no-repeat', name: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', topic: 'Sliding Window', pattern: 'Sliding Window + Set', estimatedMinutes: 35, hint: 'Expand right, shrink left when a duplicate enters the window', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' },
  { id: 'char-replacement', name: 'Longest Repeating Character Replacement', difficulty: 'Medium', topic: 'Sliding Window', pattern: 'Sliding Window + Count', estimatedMinutes: 45, hint: 'Window is valid when (size − maxFreq) ≤ k', url: 'https://leetcode.com/problems/longest-repeating-character-replacement/' },
  { id: 'permutation-string', name: 'Permutation in String', difficulty: 'Medium', topic: 'Sliding Window', pattern: 'Fixed Window + Frequency Match', estimatedMinutes: 40, hint: 'Fixed window = len(s1); compare frequency maps', url: 'https://leetcode.com/problems/permutation-in-string/' },
  { id: 'min-window-substring', name: 'Minimum Window Substring', difficulty: 'Hard', topic: 'Sliding Window', pattern: 'Variable Window + Two Counts', estimatedMinutes: 60, hint: 'Expand right until valid, shrink left to minimize', url: 'https://leetcode.com/problems/minimum-window-substring/' },
  { id: 'sliding-window-max', name: 'Sliding Window Maximum', difficulty: 'Hard', topic: 'Sliding Window', pattern: 'Monotonic Deque', estimatedMinutes: 55, hint: 'Deque stores indices in decreasing value order; front is always the max', url: 'https://leetcode.com/problems/sliding-window-maximum/' },
  // Stack
  { id: 'valid-parentheses', name: 'Valid Parentheses', difficulty: 'Easy', topic: 'Stack', pattern: 'Stack Matching', estimatedMinutes: 20, hint: 'Push opens; on close, pop and verify match', url: 'https://leetcode.com/problems/valid-parentheses/' },
  { id: 'min-stack', name: 'Min Stack', difficulty: 'Medium', topic: 'Stack', pattern: 'Auxiliary Min Stack', estimatedMinutes: 25, hint: 'Maintain a parallel stack that tracks the minimum at each level', url: 'https://leetcode.com/problems/min-stack/' },
  { id: 'evaluate-rpn', name: 'Evaluate Reverse Polish Notation', difficulty: 'Medium', topic: 'Stack', pattern: 'Stack Evaluation', estimatedMinutes: 25, hint: 'Push numbers; on operator, pop two and push result', url: 'https://leetcode.com/problems/evaluate-reverse-polish-notation/' },
  { id: 'generate-parentheses', name: 'Generate Parentheses', difficulty: 'Medium', topic: 'Stack', pattern: 'Backtracking', estimatedMinutes: 40, hint: 'Add "(" if open < n; add ")" if close < open', url: 'https://leetcode.com/problems/generate-parentheses/' },
  { id: 'daily-temperatures', name: 'Daily Temperatures', difficulty: 'Medium', topic: 'Stack', pattern: 'Monotonic Decreasing Stack', estimatedMinutes: 35, hint: 'Stack of indices; pop when a warmer day is found', url: 'https://leetcode.com/problems/daily-temperatures/' },
  { id: 'car-fleet', name: 'Car Fleet', difficulty: 'Medium', topic: 'Stack', pattern: 'Sort + Monotonic Stack', estimatedMinutes: 40, hint: 'Sort by position; a car that catches up joins the fleet ahead', url: 'https://leetcode.com/problems/car-fleet/' },
  { id: 'largest-rectangle-histogram', name: 'Largest Rectangle in Histogram', difficulty: 'Hard', topic: 'Stack', pattern: 'Monotonic Increasing Stack', estimatedMinutes: 60, hint: 'Stack stores indices; extend each bar left as far as possible', url: 'https://leetcode.com/problems/largest-rectangle-in-histogram/' },
  // Binary Search
  { id: 'binary-search', name: 'Binary Search', difficulty: 'Easy', topic: 'Binary Search', pattern: 'Classic Binary Search', estimatedMinutes: 20, hint: 'lo/hi converge; mid = lo + (hi-lo)//2 avoids overflow', url: 'https://leetcode.com/problems/binary-search/' },
  { id: 'search-2d-matrix', name: 'Search a 2D Matrix', difficulty: 'Medium', topic: 'Binary Search', pattern: 'Flatten to 1D', estimatedMinutes: 30, hint: 'Treat the matrix as a flat sorted array; map index back to row/col', url: 'https://leetcode.com/problems/search-a-2d-matrix/' },
  { id: 'koko-bananas', name: 'Koko Eating Bananas', difficulty: 'Medium', topic: 'Binary Search', pattern: 'Binary Search on Answer', estimatedMinutes: 35, hint: 'Binary search the eating speed; validate with a feasibility check', url: 'https://leetcode.com/problems/koko-eating-bananas/' },
  { id: 'find-min-rotated', name: 'Find Minimum in Rotated Sorted Array', difficulty: 'Medium', topic: 'Binary Search', pattern: 'Binary Search on Rotation', estimatedMinutes: 30, hint: 'If mid > right, minimum is in the right half', url: 'https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/' },
  { id: 'search-rotated', name: 'Search in Rotated Sorted Array', difficulty: 'Medium', topic: 'Binary Search', pattern: 'Rotation-Aware Binary Search', estimatedMinutes: 40, hint: 'Identify the sorted half first, then decide which side to search', url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/' },
  { id: 'time-based-kv', name: 'Time Based Key-Value Store', difficulty: 'Medium', topic: 'Binary Search', pattern: 'Binary Search on Sorted Timestamps', estimatedMinutes: 35, hint: 'Binary search the list of timestamps for each key', url: 'https://leetcode.com/problems/time-based-key-value-store/' },
  { id: 'median-two-sorted', name: 'Median of Two Sorted Arrays', difficulty: 'Hard', topic: 'Binary Search', pattern: 'Partition Binary Search', estimatedMinutes: 70, hint: 'Binary search the partition of the smaller array', url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/' },
  // Linked List
  { id: 'reverse-linked-list', name: 'Reverse Linked List', difficulty: 'Easy', topic: 'Linked List', pattern: 'Iterative Reversal', estimatedMinutes: 20, hint: 'Three pointers: prev, curr, next — reverse one link at a time', url: 'https://leetcode.com/problems/reverse-linked-list/' },
  { id: 'merge-two-sorted-lists', name: 'Merge Two Sorted Lists', difficulty: 'Easy', topic: 'Linked List', pattern: 'Merge with Dummy Head', estimatedMinutes: 20, hint: 'Dummy head avoids edge cases; pick the smaller node each step', url: 'https://leetcode.com/problems/merge-two-sorted-lists/' },
  { id: 'linked-list-cycle', name: 'Linked List Cycle', difficulty: 'Easy', topic: 'Linked List', pattern: 'Fast / Slow Pointers', estimatedMinutes: 20, hint: "Floyd's cycle detection: fast catches slow if a cycle exists", url: 'https://leetcode.com/problems/linked-list-cycle/' },
  { id: 'reorder-list', name: 'Reorder List', difficulty: 'Medium', topic: 'Linked List', pattern: 'Split + Reverse + Merge', estimatedMinutes: 45, hint: 'Find midpoint, reverse second half, then interleave the two halves', url: 'https://leetcode.com/problems/reorder-list/' },
  { id: 'remove-nth-end', name: 'Remove Nth Node From End', difficulty: 'Medium', topic: 'Linked List', pattern: 'Two Pointers n Apart', estimatedMinutes: 25, hint: 'Advance fast n steps; then move both until fast reaches end', url: 'https://leetcode.com/problems/remove-nth-node-from-end-of-list/' },
  { id: 'copy-random-pointer', name: 'Copy List with Random Pointer', difficulty: 'Medium', topic: 'Linked List', pattern: 'Hash Map Node Cloning', estimatedMinutes: 35, hint: 'Map each original node to its clone, then wire next/random', url: 'https://leetcode.com/problems/copy-list-with-random-pointer/' },
  { id: 'lru-cache', name: 'LRU Cache', difficulty: 'Medium', topic: 'Linked List', pattern: 'Doubly Linked List + Hash Map', estimatedMinutes: 60, hint: 'DLL gives O(1) eviction; hashmap gives O(1) lookup', url: 'https://leetcode.com/problems/lru-cache/' },
  { id: 'merge-k-sorted', name: 'Merge K Sorted Lists', difficulty: 'Hard', topic: 'Linked List', pattern: 'Min Heap or Divide & Conquer', estimatedMinutes: 60, hint: 'Min heap of (value, list_idx) keeps track of the current minimums', url: 'https://leetcode.com/problems/merge-k-sorted-lists/' },
  // Trees
  { id: 'invert-binary-tree', name: 'Invert Binary Tree', difficulty: 'Easy', topic: 'Trees', pattern: 'DFS Recursion', estimatedMinutes: 15, hint: 'Swap children, then recurse — one line solution exists', url: 'https://leetcode.com/problems/invert-binary-tree/' },
  { id: 'max-depth', name: 'Maximum Depth of Binary Tree', difficulty: 'Easy', topic: 'Trees', pattern: 'DFS', estimatedMinutes: 15, hint: '1 + max(depth(left), depth(right))', url: 'https://leetcode.com/problems/maximum-depth-of-binary-tree/' },
  { id: 'diameter-tree', name: 'Diameter of Binary Tree', difficulty: 'Easy', topic: 'Trees', pattern: 'DFS with Global Max', estimatedMinutes: 25, hint: 'Track longest path through each node as left_depth + right_depth', url: 'https://leetcode.com/problems/diameter-of-binary-tree/' },
  { id: 'balanced-tree', name: 'Balanced Binary Tree', difficulty: 'Easy', topic: 'Trees', pattern: 'DFS Height Check', estimatedMinutes: 25, hint: 'Return -1 from a subtree to signal imbalance early', url: 'https://leetcode.com/problems/balanced-binary-tree/' },
  { id: 'same-tree', name: 'Same Tree', difficulty: 'Easy', topic: 'Trees', pattern: 'DFS Comparison', estimatedMinutes: 15, hint: 'Both null → true; one null or mismatch → false; else recurse', url: 'https://leetcode.com/problems/same-tree/' },
  { id: 'subtree-of-another', name: 'Subtree of Another Tree', difficulty: 'Easy', topic: 'Trees', pattern: 'DFS + Same Tree', estimatedMinutes: 25, hint: 'At each node, check if sameTree(root, subRoot)', url: 'https://leetcode.com/problems/subtree-of-another-tree/' },
  { id: 'lca-bst', name: 'Lowest Common Ancestor of BST', difficulty: 'Medium', topic: 'Trees', pattern: 'BST Property Navigation', estimatedMinutes: 30, hint: 'If both values < root go left; both > right; otherwise root is LCA', url: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/' },
  { id: 'level-order', name: 'Binary Tree Level Order Traversal', difficulty: 'Medium', topic: 'Trees', pattern: 'BFS Queue', estimatedMinutes: 30, hint: 'BFS with a queue; capture each level before moving to the next', url: 'https://leetcode.com/problems/binary-tree-level-order-traversal/' },
  { id: 'right-side-view', name: 'Binary Tree Right Side View', difficulty: 'Medium', topic: 'Trees', pattern: 'BFS Last Per Level', estimatedMinutes: 30, hint: 'BFS and take the last node of each level', url: 'https://leetcode.com/problems/binary-tree-right-side-view/' },
  { id: 'count-good-nodes', name: 'Count Good Nodes in Binary Tree', difficulty: 'Medium', topic: 'Trees', pattern: 'DFS with Max Tracking', estimatedMinutes: 30, hint: 'Node is "good" if its value ≥ max seen on the path from root', url: 'https://leetcode.com/problems/count-good-nodes-in-binary-tree/' },
  { id: 'validate-bst', name: 'Validate Binary Search Tree', difficulty: 'Medium', topic: 'Trees', pattern: 'DFS with Bounds', estimatedMinutes: 35, hint: 'Pass a valid [min, max] range to each recursive call', url: 'https://leetcode.com/problems/validate-binary-search-tree/' },
  { id: 'kth-smallest-bst', name: 'Kth Smallest Element in BST', difficulty: 'Medium', topic: 'Trees', pattern: 'In-order Traversal', estimatedMinutes: 25, hint: 'In-order traversal of a BST yields sorted order', url: 'https://leetcode.com/problems/kth-smallest-element-in-a-bst/' },
  { id: 'construct-from-traversals', name: 'Construct Binary Tree from Preorder and Inorder', difficulty: 'Medium', topic: 'Trees', pattern: 'DFS + Index Map', estimatedMinutes: 45, hint: 'preorder[0] is the root; find it in inorder to split left/right', url: 'https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/' },
  { id: 'max-path-sum', name: 'Binary Tree Maximum Path Sum', difficulty: 'Hard', topic: 'Trees', pattern: 'DFS with Global Max', estimatedMinutes: 55, hint: 'Each node returns max single-path gain; update global with both children', url: 'https://leetcode.com/problems/binary-tree-maximum-path-sum/' },
  { id: 'serialize-deserialize', name: 'Serialize and Deserialize Binary Tree', difficulty: 'Hard', topic: 'Trees', pattern: 'Preorder + Null Markers', estimatedMinutes: 60, hint: 'Preorder with null markers lets you reconstruct uniquely', url: 'https://leetcode.com/problems/serialize-and-deserialize-binary-tree/' },
]

// ── Concept Previews ──────────────────────────────────────────────────────────

const CONCEPT_PREVIEWS: Record<string, ConceptPreview> = {
  'Arrays & Hashing': {
    title: 'Hash Map Internals & Collision Handling',
    description: 'Understand why hash maps are O(1) average and when worst-case O(n) happens. Visualize open addressing vs chaining.',
    tomorrowHint: 'Next: Two Pointers — no extra space, just smart index movement on sorted data',
    resourceUrl: 'https://www.youtube.com/results?search_query=hash+map+data+structure+neetcode',
    resourceLabel: 'YouTube: Hash Map Explained',
  },
  'Two Pointers': {
    title: 'Two Pointers Convergence Patterns',
    description: 'Watch how two pointers shrink the search space from O(n²) to O(n). Key insight: sorted data lets you make greedy pointer decisions.',
    tomorrowHint: 'Next: Sliding Window — a dynamic two-pointer window that grows and shrinks',
    resourceUrl: 'https://www.youtube.com/results?search_query=two+pointers+technique+algorithm+neetcode',
    resourceLabel: 'YouTube: Two Pointers Technique',
  },
  'Sliding Window': {
    title: 'Sliding Window: Expand vs Shrink Decision',
    description: 'The core question is always: when to expand right vs shrink left. Valid window conditions drive the logic.',
    tomorrowHint: 'Next: Stack — LIFO structure for "next greater element" and bracket matching',
    resourceUrl: 'https://www.youtube.com/results?search_query=sliding+window+algorithm+technique+neetcode',
    resourceLabel: 'YouTube: Sliding Window Pattern',
  },
  'Stack': {
    title: 'Monotonic Stack Visualization',
    description: 'Monotonic stacks find next/previous greater/smaller in O(n). Watch elements pop off as a newer, dominant element arrives.',
    tomorrowHint: 'Next: Binary Search — eliminate half the search space every single step',
    resourceUrl: 'https://www.youtube.com/results?search_query=monotonic+stack+algorithm+explained',
    resourceLabel: 'YouTube: Monotonic Stack',
  },
  'Binary Search': {
    title: 'Binary Search on Answer Space',
    description: 'Binary search is not just for sorted arrays — you can search any monotonic answer space. "Can we achieve X?" becomes your feasibility function.',
    tomorrowHint: 'Next: Linked List — pointer manipulation and fast/slow pointer tricks',
    resourceUrl: 'https://www.youtube.com/results?search_query=binary+search+on+answer+space+explained',
    resourceLabel: 'YouTube: Binary Search on Answer',
  },
  'Linked List': {
    title: 'Fast / Slow Pointer Patterns',
    description: "Floyd's cycle detection, finding the midpoint, detecting the cycle entry — all solvable with two pointers at different speeds.",
    tomorrowHint: 'Next: Trees — recursion maps naturally to tree structure',
    resourceUrl: 'https://www.youtube.com/results?search_query=fast+slow+pointer+linked+list+floyd+cycle',
    resourceLabel: 'YouTube: Fast & Slow Pointers',
  },
  'Trees': {
    title: 'DFS vs BFS: When to Use Which',
    description: 'DFS (recursion) for path problems, subtree comparisons, in/pre/post-order. BFS (queue) for level-by-level, shortest path in unweighted trees.',
    tomorrowHint: 'Next: Tries — trees where each edge is a character',
    resourceUrl: 'https://www.youtube.com/results?search_query=dfs+vs+bfs+binary+tree+explained+neetcode',
    resourceLabel: 'YouTube: DFS vs BFS on Trees',
  },
  'Tries': {
    title: 'Prefix Tree Structure & Applications',
    description: 'Tries enable O(m) string search, prefix queries, and autocomplete. Understand when a trie beats a hashset.',
    tomorrowHint: 'Next: Heap / Priority Queue — O(log n) max/min with partial ordering',
    resourceUrl: 'https://www.youtube.com/results?search_query=trie+data+structure+explained+neetcode',
    resourceLabel: 'YouTube: Trie Data Structure',
  },
  'Heap / Priority Queue': {
    title: 'Heap Operations & Top-K Patterns',
    description: 'Heaps maintain partial order in O(log n). Perfect for streaming k-largest, merge k-sorted, or scheduling problems.',
    tomorrowHint: 'Next: Backtracking — explore all possibilities, prune dead branches early',
    resourceUrl: 'https://www.youtube.com/results?search_query=heap+priority+queue+data+structure+neetcode',
    resourceLabel: 'YouTube: Heap / Priority Queue',
  },
  'Backtracking': {
    title: 'Backtracking Decision Tree Pruning',
    description: 'Visualize backtracking as a tree: choose → explore → unchoose. Pruning cuts branches before they become recursive dead ends.',
    tomorrowHint: 'Next: Graphs — adjacency lists, BFS/DFS, and connectivity',
    resourceUrl: 'https://www.youtube.com/results?search_query=backtracking+algorithm+decision+tree+explained',
    resourceLabel: 'YouTube: Backtracking Explained',
  },
  'Graphs': {
    title: 'Graph Traversal: BFS vs DFS',
    description: 'BFS finds shortest unweighted paths; DFS finds connected components and topological order. Both need a visited set.',
    tomorrowHint: 'Next: Advanced Graphs — Dijkstra, Bellman-Ford, Union-Find',
    resourceUrl: 'https://www.youtube.com/results?search_query=graph+bfs+dfs+traversal+algorithm+neetcode',
    resourceLabel: 'YouTube: Graph BFS & DFS',
  },
  '1-D Dynamic Programming': {
    title: 'Bottom-Up DP and State Machines',
    description: 'DP is about identifying overlapping subproblems. The recurrence relation IS the algorithm — figure that out first.',
    tomorrowHint: 'Next: 2-D DP — extend your recurrence across two dimensions',
    resourceUrl: 'https://www.youtube.com/results?search_query=dynamic+programming+bottom+up+explained+neetcode',
    resourceLabel: 'YouTube: Dynamic Programming',
  },
}

function getTopicPreview(topic: string): ConceptPreview {
  return CONCEPT_PREVIEWS[topic] ?? {
    title: `${topic} Core Patterns`,
    description: `Review the key algorithmic patterns and problem structures for ${topic}.`,
    tomorrowHint: 'Keep practicing — consistency beats intensity',
    resourceUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(topic + ' algorithm neetcode')}`,
    resourceLabel: `YouTube: ${topic}`,
  }
}

// ── Spaced Repetition ─────────────────────────────────────────────────────────

function nextReviewDays(confidence: Confidence): number {
  if (confidence === 3) return 30
  if (confidence === 2) return 7
  return 1
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function nextReviewDate(confidence: Confidence, today: string): string {
  return addDays(today, nextReviewDays(confidence))
}

function focusTip(confidence: Confidence, problem: LCProblem): string {
  if (confidence === 1) {
    return `You struggled last time — attempt it cold first, then use the hint: "${problem.hint}"`
  }
  if (confidence === 2) {
    return `You solved it before — aim for 20% faster this time with cleaner code`
  }
  return `Strong recall — write it in one clean pass and look for the O(n) optimal`
}

// ── Session Generation ────────────────────────────────────────────────────────

export function getDefaultState(): LCState {
  return { topicIdx: 0, problemIdx: 0, history: [], lastSessionDate: null, consecutiveSkips: 0 }
}

function getTopicProblems(topicIdx: number): LCProblem[] {
  const topic = ROADMAP_TOPICS[topicIdx]
  return PROBLEMS.filter(p => p.topic === topic)
}

export function generateSession(state: LCState, today: string): LCSession {
  const notes: string[] = []
  let { topicIdx, problemIdx } = state

  // Advance topic when all problems in current topic are solved
  while (topicIdx < ROADMAP_TOPICS.length - 1 && problemIdx >= getTopicProblems(topicIdx).length) {
    topicIdx++
    problemIdx = 0
    notes.push(`Topic complete! Advancing to ${ROADMAP_TOPICS[topicIdx]}`)
  }

  // Detect skipped sessions
  if (state.lastSessionDate) {
    const last = new Date(state.lastSessionDate)
    const now = new Date(today)
    const diffDays = Math.floor((now.getTime() - last.getTime()) / 86400000)
    if (diffDays > 1) {
      const skipped = diffDays - 1
      notes.push(`${skipped} day${skipped > 1 ? 's' : ''} since last session — missed reviews rescheduled`)
    }
  }

  if (state.consecutiveSkips >= 3) {
    notes.push(`Lighter focus today — consistency over intensity. You've got this.`)
  }

  // Find best review candidate: overdue, lowest confidence first
  const overdue = state.history
    .filter(r => r.nextReviewDate <= today)
    .sort((a, b) => a.confidence - b.confidence || a.nextReviewDate.localeCompare(b.nextReviewDate))

  let reviewItem: ReviewItem | null = null
  if (overdue.length > 0) {
    const record = overdue[0]
    const problem = PROBLEMS.find(p => p.id === record.problemId)
    if (problem) {
      reviewItem = {
        problem,
        lastDate: record.lastDate,
        confidence: record.confidence,
        focusTip: focusTip(record.confidence, problem),
      }
      if (record.confidence === 1) {
        notes.push(`Review focus: ${problem.name} was a struggle — prioritized for today`)
      }
      if (overdue.length > 1) {
        notes.push(`${overdue.length - 1} more problem${overdue.length > 2 ? 's' : ''} queued for review after this`)
      }
    }
  }

  // Select new problem
  const topicProblems = getTopicProblems(topicIdx)
  const safeIdx = Math.min(problemIdx, topicProblems.length - 1)
  const newProblem = topicProblems[safeIdx]

  // Topic progress
  const currentTopicName = ROADMAP_TOPICS[topicIdx]
  const solvedInTopic = state.history.filter(r =>
    PROBLEMS.find(p => p.id === r.problemId && p.topic === currentTopicName)
  ).length

  return {
    date: today,
    reviewItem,
    newProblem,
    conceptPreview: getTopicPreview(currentTopicName),
    notes,
    topicName: currentTopicName,
    topicProgress: { done: solvedInTopic, total: topicProblems.length },
  }
}

// ── Logging ───────────────────────────────────────────────────────────────────

export function logProblem(
  state: LCState,
  problemId: string,
  confidence: Confidence,
  today: string,
  isNewProblem: boolean,
): LCState {
  const existingIdx = state.history.findIndex(r => r.problemId === problemId)
  const existing = existingIdx >= 0 ? state.history[existingIdx] : null

  const record: ProblemRecord = {
    problemId,
    lastDate: today,
    confidence,
    nextReviewDate: nextReviewDate(confidence, today),
    solveCount: existing ? existing.solveCount + 1 : 1,
  }

  const newHistory = existing
    ? state.history.map((r, i) => i === existingIdx ? record : r)
    : [...state.history, record]

  // Advance problem index only when logging the current new problem
  const topicProblems = getTopicProblems(state.topicIdx)
  const isCurrentNewProblem = isNewProblem && topicProblems[state.problemIdx]?.id === problemId

  return {
    ...state,
    problemIdx: isCurrentNewProblem ? state.problemIdx + 1 : state.problemIdx,
    history: newHistory,
    lastSessionDate: today,
    consecutiveSkips: 0,
  }
}
