# Design and analysis of algorithms

Q: What is the necessity of asymptotic notations? | why do we need asymptotic notation | what is the use of notations for time complexity | why do we need mathematical notations for algorithms | importance of asymptotic analysis | why should students learn mathematical notations | why do you want students to understand mathematical notations | formulas used to describe time complexity
A: Asymptotic notation lets us compare algorithms by how their running time grows with input size, independent of the machine, language or compiler. So we can choose the better algorithm before writing any code.

Q: Why use mathematical notation when you can measure time by running the program? | you can find the time complexity using programming also | why not just run the program and measure time | difference between measuring running time and asymptotic analysis
A: A measured time is true only for that machine and that input. Asymptotic analysis tells us what happens for every large input, including sizes we cannot test. Measuring is useful to confirm it, but it cannot replace it.

Q: What is the definition of Big O? | define Big O notation | formal definition of Big O | what is the main function of Big O | what is Big O | purpose of Big O
A: Big O gives an asymptotic upper bound. Formally, f of n is O of g of n if there are positive constants c and n-nought such that f of n is at most c times g of n for all n greater than or equal to n-nought.

Q: What is an upper bound? | define upper bound of an algorithm | upper bound in Big O
A: An upper bound is a function that the running time never exceeds beyond some input size, up to a constant factor. For example, 3n plus 5 is at most 4n for all n from 5 onwards, so it is O of n.

Q: Can we represent merge sort as Big O of n squared or n cubed? | is n squared also Big O of n cubed | can I represent the same algorithm as Big O of n cubed | n cubed is an upper bound on n squared | can n squared be written as Big O of n cubed | n squared Big O of n cubed | represent it as Big O of n cubed
A: Yes, it is mathematically correct. Big O is only an upper bound, so anything that is O of n log n or O of n squared is also O of n cubed. But it is a loose bound, so we normally state the tightest one, which for merge sort is n log n.

Q: Merge sort takes n squared time, correct? | does merge sort take n squared
A: No, merge sort takes order of n log n in all cases. It divides the array log n times and does n work to merge at each level. Bubble sort and insertion sort take n squared in the worst case.

Q: What is the difference between Big O and small o? | Big O versus little o | small o notation
A: Big O allows the function to grow at the same rate as the bound, so 2n is O of n. Small o means it grows strictly slower, so 2n is not small o of n, but it is small o of n squared. In limits, f over g goes to zero for small o.

Q: What is the difference between Big O, Omega and Theta? | Omega notation | theta notation | difference between Big O and Omega | types of asymptotic notations
A: Big O is an upper bound, Omega is a lower bound, and Theta is a tight bound, meaning both at once. For example, merge sort is Theta of n log n.

Q: Is Big O the same as worst case? | difference between Big O and worst case
A: No. Worst case is about which input we consider, and Big O is a bound on a function. We can give a Big O bound for the best, average or worst case separately.

Q: Which textbook do you refer to for algorithms? | reference book for design and analysis of algorithms | which book do you follow
A: I mainly refer to Introduction to Algorithms by Cormen, Leiserson, Rivest and Stein. For simpler explanations and practice I also suggest books by Horowitz and Sahni.

Q: What is divide and conquer?
A: Divide and conquer splits a problem into smaller parts of the same kind, solves each one, and combines the results. Merge sort, quick sort and binary search are examples.

Q: What is the recurrence relation of merge sort? | recurrence of merge sort | how do you solve the recurrence of merge sort
A: It is T of n equals 2 T of n by 2 plus n. The two halves give 2 T of n by 2 and merging costs n. By the master theorem, this gives Theta of n log n.

Q: What is the master theorem?
A: The master theorem solves recurrences of the form T of n equals a T of n by b plus f of n. It compares f of n with n to the power log a to the base b: whichever is larger dominates, and if they are equal we multiply by log n.

Q: What is the difference between P and NP? | NP hard and NP complete | P versus NP
A: P problems can be solved in polynomial time. NP problems can be verified in polynomial time. NP-hard problems are at least as hard as everything in NP, and NP-complete ones are both NP-hard and in NP. Whether P equals NP is still open.

Q: What is a stable sorting algorithm? | stable versus unstable sort
A: A stable sort keeps equal elements in their original order. Merge sort, insertion sort and bubble sort are stable. Quick sort and heap sort usually are not.

Q: What is heap sort? | time complexity of heap sort
A: Heap sort builds a max heap, then repeatedly moves the largest element to the end and repairs the heap. It takes n log n in all cases and sorts in place, but it is not stable.

Q: What is the time complexity of bubble sort and insertion sort? | bubble sort | insertion sort | selection sort
A: Bubble, insertion and selection sort all take n squared in the worst case. Insertion sort takes linear time when the data is already sorted, so it is good for small or nearly sorted data.

Q: What is Dijkstra's algorithm? | shortest path algorithm | Dijkstra versus Bellman Ford
A: Dijkstra's algorithm finds shortest paths from one source by always picking the nearest unvisited node. It needs non-negative weights. Bellman-Ford is slower but handles negative weights and detects negative cycles.

Q: What is a minimum spanning tree? | Prim's and Kruskal's algorithm | Kruskal versus Prim
A: A minimum spanning tree connects all vertices with the least total weight and no cycles. Kruskal's picks the smallest edges that do not form a cycle, and Prim's grows one tree from a starting vertex.

Q: What is amortized analysis?
A: Amortised analysis gives the average cost per operation over a whole sequence, even if one is expensive. For example, adding to a dynamic array is constant time on average, although resizing sometimes costs linear time.

Q: What is backtracking? | branch and bound | N queens problem
A: Backtracking builds a solution step by step and goes back as soon as a choice cannot work, as in N-Queens. Branch and bound does this for optimisation, and also skips branches that cannot beat the best solution so far.

Q: What is the knapsack problem? | 0/1 knapsack | fractional knapsack
A: In the knapsack problem we choose items to maximise value within a weight limit. If items can be split, the greedy method by value per weight is optimal. If not, we use dynamic programming, which takes n times W time.
