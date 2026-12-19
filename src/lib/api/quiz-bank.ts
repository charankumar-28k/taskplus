export type QuizCategoryId = "Java" | "Aptitude" | "GK" | "Trending" | "AI";
export type QuizDifficulty = "Easy" | "Medium" | "Hard";

export interface BankQuestion {
  id: string;
  category: Exclude<QuizCategoryId, "AI">;
  subcategory: string;
  difficulty: QuizDifficulty;
  q: string;
  opts: [string, string, string, string];
  a: number;
  explanation: string;
}

export const QUIZ_CATEGORIES: {
  id: QuizCategoryId;
  label: string;
  shortDesc: string;
  color: string;
  subcategories: string[];
}[] = [
  {
    id: "Java",
    label: "Java",
    shortDesc: "Core Java, OOP, Collections, Threads, JDBC & Streams",
    color: "oklch(0.65 0.18 250)",
    subcategories: [
      "All Java",
      "Core Java",
      "OOP",
      "Collections",
      "Exception Handling",
      "Multithreading",
      "JDBC",
      "Streams",
      "Advanced Java",
    ],
  },
  {
    id: "Aptitude",
    label: "Aptitude",
    shortDesc: "Quantitative, Logical Reasoning, Verbal, DI & Problem Solving",
    color: "oklch(0.72 0.17 155)",
    subcategories: [
      "All Aptitude",
      "Quantitative Aptitude",
      "Logical Reasoning",
      "Verbal Ability",
      "Data Interpretation",
      "Problem Solving",
    ],
  },
  {
    id: "GK",
    label: "General Knowledge",
    shortDesc: "Science, Technology, History, Geography & Current Affairs",
    color: "oklch(0.78 0.16 65)",
    subcategories: [
      "All GK",
      "Science",
      "Technology",
      "History",
      "Geography",
      "Current Affairs",
    ],
  },
  {
    id: "Trending",
    label: "Trending Tech",
    shortDesc: "Current technology trends & latest industry developments",
    color: "oklch(0.65 0.22 320)",
    subcategories: [
      "All Trending",
      "Current technology trends",
      "Latest industry developments",
      "Technology-related questions",
    ],
  },
  {
    id: "AI",
    label: "AI Custom",
    shortDesc: "Enter any topic — Groq AI generates custom questions",
    color: "oklch(0.60 0.22 280)",
    subcategories: ["Custom Topic"],
  },
];

function q(
  id: string,
  category: Exclude<QuizCategoryId, "AI">,
  subcategory: string,
  difficulty: QuizDifficulty,
  question: string,
  opts: [string, string, string, string],
  a: number,
  explanation: string,
): BankQuestion {
  return { id, category, subcategory, difficulty, q: question, opts, a, explanation };
}

export const QUIZ_BANK: BankQuestion[] = [
  // ── JAVA ─────────────────────────────────────────────────────────────────────
  q("j1", "Java", "Core Java", "Easy", "What is the default value of an int instance variable in Java?", ["null", "undefined", "0", "-1"], 2, "Primitive int fields in a Java class default to 0 when not explicitly initialized."),
  q("j2", "Java", "Core Java", "Easy", "Which method is the standard entry point of a standalone Java application?", ["start()", "run()", "main(String[] args)", "init()"], 2, "The JVM looks for `public static void main(String[] args)` to launch a Java application."),
  q("j3", "Java", "Core Java", "Easy", "What is the output of System.out.println(10 / 3) in Java?", ["3.33", "3", "4", "3.0"], 1, "Integer division truncates the fractional remainder, so 10 / 3 evaluates to 3."),
  q("j4", "Java", "Core Java", "Medium", "Which keyword prevents a variable from being cached per thread and ensures visibility across threads?", ["transient", "volatile", "synchronized", "static"], 1, "`volatile` guarantees reads and writes go directly to main memory, ensuring visibility across threads."),
  q("j5", "Java", "Core Java", "Medium", "What does the `transient` keyword do on a class field?", ["Prevents inheritance", "Skips the field during serialization", "Makes it thread-safe", "Marks it immutable"], 1, "Fields marked `transient` are excluded when an object is serialized via ObjectOutputStream."),
  q("j6", "Java", "Core Java", "Hard", "In Java's String pool, what does calling `s.intern()` return?", ["A deep copy of s", "A canonical reference from the String pool", "An immutable char array", "A hash code of s"], 1, "`intern()` returns the pooled String instance equal to `s` (adding it to the pool if absent)."),
  q("j7", "Java", "OOP", "Easy", "Which keyword is used by a class to inherit from a superclass in Java?", ["implements", "extends", "inherits", "super"], 1, "`extends` establishes class inheritance, while `implements` is used for interfaces."),
  q("j8", "Java", "OOP", "Easy", "Which class is the ultimate parent of every class in Java?", ["Base", "System", "Object", "Class"], 2, "`java.lang.Object` is the root of the Java class hierarchy."),
  q("j9", "Java", "OOP", "Medium", "Which keyword prevents a method from being overridden in subclasses?", ["static", "final", "abstract", "private"], 1, "Marking a method `final` forbids subclasses from overriding its implementation."),
  q("j10", "Java", "OOP", "Medium", "Method overloading in Java is resolved at:", ["Runtime", "Compile time", "Link time", "GC cycle"], 1, "Overloaded methods share a name with different parameter lists and are resolved statically at compile time."),
  q("j11", "Java", "OOP", "Hard", "What happens when a subclass defines a static method with the same signature as a static method in its parent class?", ["Runtime polymorphism occurs", "Compilation error", "Method hiding occurs", "Automatic super call"], 2, "Static methods are bound to the class, not the instance, so the subclass method hides rather than overrides the parent's."),
  q("j12", "Java", "Collections", "Easy", "Which Java collection does NOT allow duplicate elements?", ["ArrayList", "LinkedList", "HashSet", "Vector"], 2, "`Set` implementations like `HashSet` enforce uniqueness of elements."),
  q("j13", "Java", "Collections", "Medium", "What is the default initial capacity of an ArrayList when the first element is added in modern JDKs?", ["5", "8", "10", "16"], 2, "ArrayList grows to a default capacity of 10 upon the first insertion."),
  q("j14", "Java", "Collections", "Medium", "Which Map implementation preserves insertion order?", ["HashMap", "TreeMap", "LinkedHashMap", "WeakHashMap"], 2, "`LinkedHashMap` maintains a doubly-linked list across entries to preserve insertion (or access) order."),
  q("j15", "Java", "Collections", "Hard", "Which concurrent map implementation allows thread-safe reads without locking the entire map?", ["Hashtable", "Collections.synchronizedMap", "ConcurrentHashMap", "TreeMap"], 2, "`ConcurrentHashMap` uses fine-grained CAS and bin-level synchronization instead of a global lock."),
  q("j16", "Java", "Exception Handling", "Easy", "Which exception is thrown when dividing an integer by zero in Java?", ["NullPointerException", "ArithmeticException", "NumberFormatException", "IllegalArgumentException"], 1, "Integer division by zero throws `java.lang.ArithmeticException`."),
  q("j17", "Java", "Exception Handling", "Medium", "Which type of exceptions must be either caught or declared in the method's `throws` clause?", ["Error", "RuntimeException", "Checked exceptions", "AssertionError"], 2, "Checked exceptions (subclasses of `Exception` excluding `RuntimeException`) are enforced by the compiler."),
  q("j18", "Java", "Exception Handling", "Hard", "What interface must a resource implement to be used in a `try-with-resources` block?", ["Serializable", "Cloneable", "AutoCloseable", "Disposable"], 2, "Any object implementing `java.lang.AutoCloseable` (or `Closeable`) is closed automatically when exiting try-with-resources."),
  q("j19", "Java", "Multithreading", "Easy", "Which functional interface is commonly implemented to define a task for a Java Thread?", ["Runnable", "Serializable", "Comparable", "Iterable"], 0, "`Runnable` defines a single `run()` method that a `Thread` or `ExecutorService` executes."),
  q("j20", "Java", "Multithreading", "Medium", "Which method pauses the current thread and releases the monitor lock it holds on an object?", ["Thread.sleep()", "Object.wait()", "Thread.yield()", "Thread.join()"], 1, "`wait()` releases the object's intrinsic lock until `notify()` or `notifyAll()` is called, whereas `sleep()` keeps locks."),
  q("j21", "Java", "Multithreading", "Hard", "Which class in `java.util.concurrent` provides a Future whose result can be composed asynchronously with `thenApply`?", ["CountDownLatch", "CyclicBarrier", "CompletableFuture", "Semaphore"], 2, "`CompletableFuture` supports non-blocking pipelines like `thenApply`, `thenCompose`, and `exceptionally`."),
  q("j22", "Java", "JDBC", "Easy", "Which JDBC interface is preferred for executing parameterized SQL queries safely against SQL injection?", ["Statement", "PreparedStatement", "DriverManager", "ResultSet"], 1, "`PreparedStatement` precompiles SQL and binds parameters safely, preventing SQL injection."),
  q("j23", "Java", "JDBC", "Medium", "Which JDBC method executes INSERT, UPDATE, or DELETE statements and returns the affected row count?", ["executeQuery()", "executeUpdate()", "getConnection()", "prepareCall()"], 1, "`executeUpdate()` runs DML/DDL statements and returns the number of modified rows."),
  q("j24", "Java", "JDBC", "Hard", "In JDBC transaction management, which call disables automatic committing after every SQL statement?", ["conn.setReadOnly(true)", "conn.setAutoCommit(false)", "conn.holdability(false)", "conn.begin()"], 1, "Calling `conn.setAutoCommit(false)` groups statements into an explicit transaction until `commit()` or `rollback()`."),
  q("j25", "Java", "Streams", "Easy", "Which Java version introduced the Stream API and lambda expressions?", ["Java 7", "Java 8", "Java 11", "Java 17"], 1, "Java 8 (2014) introduced lambdas, method references, `Optional`, and the `java.util.stream` API."),
  q("j26", "Java", "Streams", "Medium", "Which Stream operation is a terminal operation that triggers pipeline execution?", ["filter()", "map()", "collect()", "peek()"], 2, "`filter`, `map`, and `peek` are lazy intermediate operations; `collect()` is a terminal operation."),
  q("j27", "Java", "Streams", "Hard", "What is the key difference between `Stream.map()` and `Stream.flatMap()`?", ["flatMap runs in parallel only", "flatMap flattens nested streams produced per element into a single stream", "map filters null values", "flatMap mutates the source collection"], 1, "`flatMap` maps each element to a Stream and flattens all resulting streams into one."),
  q("j28", "Java", "Advanced Java", "Medium", "Which annotation ensures the compiler verifies a method actually overrides a superclass or interface method?", ["@SuppressWarnings", "@Override", "@FunctionalInterface", "@Inherited"], 1, "`@Override` instructs the compiler to fail fast if the method signature doesn't match a parent declaration."),
  q("j29", "Java", "Advanced Java", "Hard", "What feature introduced in Java 17 allows a class or interface to restrict which classes may extend or implement it?", ["Records", "Sealed classes", "Pattern matching", "Text blocks"], 1, "`sealed` classes use `permits` to explicitly constrain permitted subclasses."),
  q("j30", "Java", "Advanced Java", "Hard", "In JVM memory management, where are class metadata structures stored since Java 8?", ["PermGen", "Metaspace", "Eden Space", "Stack Frame"], 1, "Java 8 replaced PermGen with native-memory Metaspace for storing class metadata."),

  // ── APTITUDE ─────────────────────────────────────────────────────────────────
  q("a1", "Aptitude", "Quantitative Aptitude", "Easy", "A train 120m long passes a pole in 6 seconds. What is its speed in km/h?", ["60 km/h", "72 km/h", "80 km/h", "54 km/h"], 1, "Speed = 120 / 6 = 20 m/s. Converting to km/h: 20 × 18/5 = 72 km/h."),
  q("a2", "Aptitude", "Quantitative Aptitude", "Easy", "If 20% of a number is 40, what is 50% of that number?", ["80", "100", "120", "90"], 1, "If 20% = 40, the number is 200. 50% of 200 is 100."),
  q("a3", "Aptitude", "Quantitative Aptitude", "Medium", "A can do a job in 12 days and B in 6 days. Together, how many days will they take?", ["3 days", "4 days", "5 days", "6 days"], 1, "Combined daily rate = 1/12 + 1/6 = 3/12 = 1/4, so together they finish in 4 days."),
  q("a4", "Aptitude", "Quantitative Aptitude", "Medium", "The ratio of two numbers is 3:4 and their LCM is 84. What is the larger number?", ["21", "24", "28", "36"], 2, "Let numbers be 3x and 4x. LCM = 12x = 84 => x = 7. Larger number = 4 × 7 = 28."),
  q("a5", "Aptitude", "Quantitative Aptitude", "Hard", "A shopkeeper marks goods 40% above cost price and offers a 25% discount. What is the net profit percentage?", ["5%", "10%", "15%", "12%"], 0, "Assume CP = 100. Marked Price = 140. Selling Price = 140 × 0.75 = 105. Profit = 5%."),
  q("a6", "Aptitude", "Logical Reasoning", "Easy", "Find the next number in the series: 2, 6, 12, 20, 30, ?", ["40", "42", "44", "36"], 1, "Differences increase by 2: +4, +6, +8, +10, +12. So 30 + 12 = 42."),
  q("a7", "Aptitude", "Logical Reasoning", "Medium", "If CAT is coded as 3120, how is DOG coded using alphabetical positions?", ["4157", "4167", "3157", "4158"], 0, "D=4, O=15, G=7 => 4157."),
  q("a8", "Aptitude", "Logical Reasoning", "Medium", "Pointing to a photo, Maya said, 'He is the only son of my grandfather's only son.' Who is he to Maya?", ["Cousin", "Uncle", "Brother", "Father"], 2, "Grandfather's only son is Maya's father; his only son is Maya's brother."),
  q("a9", "Aptitude", "Logical Reasoning", "Hard", "In a row of 40 students, Riya is 14th from the left and Aman is 17th from the right. How many students sit between them?", ["9", "10", "8", "11"], 0, "40 - (14 + 17) = 9 students between them."),
  q("a10", "Aptitude", "Verbal Ability", "Easy", "Choose the word closest in meaning (synonym) to 'ABUNDANT':", ["Scarce", "Plentiful", "Tiny", "Brief"], 1, "'Abundant' means existing in large quantities — synonymous with 'plentiful'."),
  q("a11", "Aptitude", "Verbal Ability", "Medium", "Choose the correct antonym for 'EPHEMERAL':", ["Fleeting", "Temporary", "Permanent", "Fragile"], 2, "'Ephemeral' means short-lived, so its antonym is 'permanent'."),
  q("a12", "Aptitude", "Verbal Ability", "Hard", "Identify the grammatically correct sentence:", ["Neither of the players were ready.", "Neither of the players was ready.", "Neither of the player were ready.", "Neither players was ready."], 1, "'Neither' is singular and takes a singular verb ('was')."),
  q("a13", "Aptitude", "Data Interpretation", "Easy", "Quarterly sales (in units) are 120, 150, 180, 150. What is the average quarterly sales?", ["145", "150", "155", "160"], 1, "(120 + 150 + 180 + 150) / 4 = 600 / 4 = 150."),
  q("a14", "Aptitude", "Data Interpretation", "Medium", "Revenue grew from \$250,000 in Q1 to \$325,000 in Q2. What is the percentage growth?", ["25%", "30%", "35%", "20%"], 1, "Growth = 75,000 / 250,000 = 0.30 = 30%."),
  q("a15", "Aptitude", "Data Interpretation", "Hard", "A pie chart allocates 108° to R&D out of a \$500,000 budget. How much is allocated to R&D?", ["\$120,000", "\$150,000", "\$180,000", "\$135,000"], 1, "(108 / 360) × 500,000 = 0.3 × 500,000 = \$150,000."),
  q("a16", "Aptitude", "Problem Solving", "Easy", "A clock shows 3:00. What is the angle between the hour and minute hands?", ["60°", "90°", "120°", "45°"], 1, "At 3:00, the hands are 3 hours apart: 3 × 30° = 90°."),
  q("a17", "Aptitude", "Problem Solving", "Medium", "Two dice are rolled simultaneously. What is the probability of getting a sum of 7?", ["1/6", "1/12", "5/36", "7/36"], 0, "6 out of 36 outcomes sum to 7: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) => 6/36 = 1/6."),
  q("a18", "Aptitude", "Problem Solving", "Hard", "How many distinct 4-letter arrangements can be formed from the word 'CODE' without repeating letters?", ["12", "16", "24", "48"], 2, "4 distinct letters can be arranged in 4! = 24 ways."),

  // ── GENERAL KNOWLEDGE ────────────────────────────────────────────────────────
  q("g1", "GK", "Science", "Easy", "What is the chemical symbol for Gold?", ["Gd", "Go", "Ag", "Au"], 3, "Au comes from the Latin word for gold, 'aurum'."),
  q("g2", "GK", "Science", "Easy", "Which gas makes up roughly 78% of Earth's atmosphere?", ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"], 2, "Earth's atmosphere is approximately 78% nitrogen, 21% oxygen, and 1% other gases."),
  q("g3", "GK", "Science", "Medium", "Which organelle is known as the powerhouse of the cell for generating ATP?", ["Ribosome", "Golgi apparatus", "Mitochondria", "Lysosome"], 2, "Mitochondria generate most of the cell's supply of adenosine triphosphate (ATP)."),
  q("g4", "GK", "Science", "Hard", "What is the approximate speed of light in a vacuum?", ["3 × 10^6 m/s", "3 × 10^8 m/s", "3 × 10^10 m/s", "1.5 × 10^8 m/s"], 1, "Light travels in a vacuum at 299,792,458 m/s (~3 × 10^8 m/s)."),
  q("g5", "GK", "Technology", "Easy", "What does HTTP stand for?", ["HyperText Transfer Protocol", "High Transmission Text Process", "Hyperlink Transport Terminal", "Host Transfer Text Protocol"], 0, "HTTP stands for HyperText Transfer Protocol, the foundation of data communication on the Web."),
  q("g6", "GK", "Technology", "Medium", "Who is widely credited as the inventor of the World Wide Web in 1989?", ["Alan Turing", "Vint Cerf", "Tim Berners-Lee", "Linus Torvalds"], 2, "Tim Berners-Lee invented the World Wide Web while working at CERN."),
  q("g7", "GK", "Technology", "Hard", "Which data structure operates strictly on a Last-In, First-Out (LIFO) principle?", ["Queue", "Stack", "Binary Heap", "Hash Table"], 1, "A Stack pushes and pops elements from the same end (LIFO)."),
  q("g8", "GK", "History", "Easy", "In which year did Apollo 11 land the first humans on the Moon?", ["1965", "1969", "1971", "1973"], 1, "Apollo 11 landed on the Moon on July 20, 1969."),
  q("g9", "GK", "History", "Medium", "The Gutenberg printing press revolutionized Europe around which century?", ["12th century", "15th century", "17th century", "18th century"], 1, "Johannes Gutenberg introduced movable-type printing in Europe around 1440 (15th century)."),
  q("g10", "GK", "Geography", "Easy", "Which is the largest ocean on Earth by surface area?", ["Atlantic Ocean", "Indian Ocean", "Pacific Ocean", "Arctic Ocean"], 2, "The Pacific Ocean covers roughly 30% of Earth's surface."),
  q("g11", "GK", "Geography", "Medium", "Which river has the largest drainage basin and water discharge in the world?", ["Nile", "Amazon", "Yangtze", "Mississippi"], 1, "The Amazon River carries the largest volume of water of any river on Earth."),
  q("g12", "GK", "Current Affairs", "Easy", "Which international organization publishes the annual World Economic Outlook?", ["UNESCO", "IMF", "WHO", "UNICEF"], 1, "The International Monetary Fund (IMF) publishes the World Economic Outlook twice a year."),
  q("g13", "GK", "Current Affairs", "Medium", "COP climate summits are convened annually under which UN framework?", ["UNFCCC", "UNESCO", "UNDP", "WTO"], 0, "The Conference of the Parties (COP) operates under the UN Framework Convention on Climate Change."),

  // ── TRENDING TECH ────────────────────────────────────────────────────────────
  q("t1", "Trending", "Current technology trends", "Easy", "What does RAG stand for in modern LLM applications?", ["Random Access Generation", "Retrieval-Augmented Generation", "Rapid Agent Graph", "Recursive Attention Gate"], 1, "RAG pairs a vector/keyword retriever with an LLM so responses are grounded in external knowledge."),
  q("t2", "Trending", "Current technology trends", "Medium", "What protocol standardizes how AI assistants connect to external tools, resources, and prompts?", ["MCP (Model Context Protocol)", "SOAP", "gRPC-Web", "GraphQL Federation"], 0, "Model Context Protocol (MCP) provides an open standard for connecting AI models to tools and data sources."),
  q("t3", "Trending", "Current technology trends", "Hard", "Which browser graphics API succeeds WebGL for low-level GPU rendering and compute shaders?", ["Canvas2D", "WebGPU", "WebRTC", "WebAssembly SIMD"], 1, "WebGPU exposes modern GPU pipelines and compute shaders directly to web applications."),
  q("t4", "Trending", "Latest industry developments", "Easy", "Which utility-first CSS framework introduced a Rust-based Oxide engine in v4?", ["Bootstrap", "Tailwind CSS", "Bulma", "Foundation"], 1, "Tailwind CSS v4 introduced the Rust-powered Oxide engine for much faster CSS compilation."),
  q("t5", "Trending", "Latest industry developments", "Medium", "Which bundler built in Rust is powering Vite's next-generation build pipeline?", ["Webpack", "Rollup", "Rolldown", "Parcel"], 2, "Rolldown is a Rust-based Rollup-compatible bundler designed for Vite."),
  q("t6", "Trending", "Latest industry developments", "Hard", "What is the primary benefit of React Server Components (RSC)?", ["They bypass all HTTP requests", "They execute on the server without shipping component JS to the client bundle", "They replace CSS completely", "They require WebSockets"], 1, "RSCs render on the server and stream serialized UI without adding their dependencies to the client JS bundle."),
  q("t7", "Trending", "Technology-related questions", "Easy", "What does OIDC stand for in modern cloud authentication and workload identity?", ["OpenID Connect", "Open Data Interface", "Object Identity Container", "Origin ID Cache"], 0, "OpenID Connect (OIDC) is an identity layer built on top of OAuth 2.0, often used for passwordless cloud federation."),
  q("t8", "Trending", "Technology-related questions", "Medium", "Which Postgres feature enforces per-user row access policies directly at the database layer?", ["Foreign Keys", "Materialized Views", "Row-Level Security (RLS)", "Triggers"], 2, "Row-Level Security (RLS) evaluates SQL policies per row based on the authenticated user context."),
  q("t9", "Trending", "Technology-related questions", "Hard", "In Edge/Serverless architectures, why are short-lived OIDC tokens preferred over static API keys?", ["They compress JSON payloads", "They expire automatically and eliminate long-lived stored secrets", "They increase DNS TTL", "They run on the client GPU"], 1, "Short-lived OIDC tokens drastically reduce blast radius because credentials rotate automatically."),
  q("t10", "Trending", "Current technology trends", "Medium", "What does 'evals' refer to in production AI engineering?", ["Browser CSS animations", "Automated test suites measuring LLM output quality, accuracy, and regressions", "Database vacuuming", "DNS propagation"], 1, "Evals systematically score AI outputs against ground truth or rubrics to catch regressions."),
];
