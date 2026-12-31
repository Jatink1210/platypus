# Core computer science

Q: What is the time complexity of merge sort? | merge sort
A: Merge sort takes O of n log n time in the best, average and worst cases, because it halves the array log n times and merges n elements at each level. It needs O of n extra space and is stable.

Q: What is the time complexity of quick sort? | quicksort | quick sort versus merge sort
A: Quick sort takes O of n log n on average, but O of n squared in the worst case, when the pivot is always the smallest or largest. A random pivot makes that unlikely. It sorts in place and is usually faster than merge sort in practice, but it is not stable.

Q: What is binary search? | time complexity of binary search
A: Binary search finds an item in a sorted array by comparing with the middle and discarding half each time. It takes O of log n time. The data must be sorted first.

Q: What is Big O notation? | time complexity | space complexity
A: Big O gives an upper bound on how an algorithm's time or memory grows with the input size, ignoring constants. For example, linear search is O of n and binary search is O of log n.

Q: What is the difference between stack and queue? | what is a stack | what is a queue
A: A stack is last in, first out, like a pile of plates, and is used for function calls and undo. A queue is first in, first out, like a waiting line, and is used for scheduling and breadth-first search.

Q: What is the difference between array and linked list? | linked list
A: An array stores items next to each other, so access by index is constant time but inserting in the middle is slow. A linked list connects nodes by pointers, so inserting at a known position is fast, but reaching an item takes linear time.

Q: What is a binary search tree? | BST | balanced tree | AVL tree
A: In a binary search tree, smaller keys go to the left of a node and larger keys to the right. Search takes O of log n when it is balanced, but O of n if it becomes a chain. AVL and red-black trees rebalance themselves to prevent that.

Q: What is hashing? | hash table | collision in hashing
A: Hashing maps a key to an array position using a hash function, giving constant time lookup on average. When two keys land in the same place it is a collision, which is handled by chaining or open addressing.

Q: What is recursion? | how will you teach recursion
A: Recursion is when a function calls itself on a smaller version of the same problem, and stops at a base case. To teach it, I would start with factorial, draw the stack of calls on the board, and let students trace each return before they write their own.

Q: What is dynamic programming? | dynamic programming versus greedy | greedy algorithm
A: Dynamic programming solves overlapping subproblems once and stores the results, and it needs optimal substructure. A greedy algorithm takes the best choice at each step without looking back, which is faster but not always optimal.

Q: What is deadlock? | deadlock in operating system | conditions for deadlock
A: Deadlock is when a set of processes wait for each other forever, each holding a resource another needs. It requires four conditions: mutual exclusion, hold and wait, no preemption, and circular wait. Breaking any one of them prevents it.

Q: What is the difference between process and thread?
A: A process is a running program with its own memory. A thread is a unit of execution inside a process, and threads share that memory. Threads are lighter and communicate easily, but need synchronisation to avoid race conditions.

Q: What is the difference between mutex and semaphore?
A: A mutex is a lock with an owner, so only the thread that locked it should unlock it, and only one can enter. A semaphore is a counter that allows up to a set number of threads and has no owner. It is also used for signalling.

Q: What is virtual memory? | paging | page fault
A: Virtual memory gives each process its own large address space by mapping pages to physical memory, and keeping unused pages on disk. If a needed page is not in memory, a page fault loads it. Too many page faults cause thrashing.

Q: What is normalization in DBMS? | database normalization | normal forms
A: Database normalisation organises tables to reduce repeated data and update problems. First normal form needs atomic values, second removes partial dependency on a key, third removes transitive dependency, and BCNF needs every determinant to be a candidate key.

Q: What are ACID properties? | what is a transaction
A: ACID stands for atomicity, consistency, isolation and durability. A transaction happens completely or not at all, keeps the data valid, does not interfere with others, and survives a crash once committed.

Q: What is the difference between SQL and NoSQL? | relational versus non relational database
A: SQL databases store structured data in tables with a fixed schema and support joins and strong transactions. NoSQL databases, such as document, key-value and graph stores, have flexible schemas and scale out easily. The choice depends on the data and the queries.

Q: What is a primary key and foreign key? | difference between primary key and foreign key
A: A primary key uniquely identifies each row and cannot be null. A foreign key is a column that refers to a key in another table, which keeps the link between the tables valid.

Q: What is an index in a database? | database indexing
A: An index is a separate structure, usually a B-plus tree, that lets the database find rows without scanning the whole table. It speeds up reading but takes space and slows down inserts and updates.

Q: What is object oriented programming? | OOP concepts | four pillars of OOP
A: Object-oriented programming organises code into objects that hold data and behaviour. Its four pillars are encapsulation, abstraction, inheritance and polymorphism.

Q: What is the difference between list and tuple in Python? | list versus tuple
A: A list can be changed after it is created and a tuple cannot. Tuples are slightly faster, and can be used as dictionary keys if their contents are hashable. I use a tuple for fixed data and a list for data that changes.

Q: What is the difference between TCP and UDP?
A: TCP sets up a connection and guarantees that data arrives complete and in order, so it suits web pages and files. UDP sends without a connection or guarantee, so it is faster and suits video calls and games.

Q: What is the OSI model? | layers of OSI model
A: The OSI model has seven layers: physical, data link, network, transport, session, presentation and application. Each layer serves the one above it. Routers work at the network layer, and TCP at the transport layer.

Q: What is cloud computing? | IaaS PaaS SaaS
A: Cloud computing provides computing resources over the internet, paid by use. IaaS gives servers and storage, PaaS gives a platform to run applications, and SaaS gives finished software such as Gmail.

Q: What is a graph database? | graph database versus relational database
A: A graph database stores data as nodes and relationships instead of tables, so connected data can be followed directly without joins. It suits social networks, recommendations and knowledge graphs. Neo4j is a popular example, queried with Cypher.
