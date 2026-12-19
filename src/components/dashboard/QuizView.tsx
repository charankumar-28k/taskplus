import { useState, useMemo, useRef, useEffect } from "react";
import {
  Brain,
  Check,
  X,
  Award,
  RotateCcw,
  Code2,
  Calculator,
  Globe,
  TrendingUp,
  Loader2,
  Sparkles,
  History,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Category = "Java" | "Aptitude" | "GK" | "Trending" | "AI";
type Q = { q: string; opts: string[]; a: number };

// ── Java Bank (50 questions) ──────────────────────────────────────────────────
const JAVA: Q[] = [
  {
    q: "Which keyword inherits a class in Java?",
    opts: ["implements", "extends", "inherits", "super"],
    a: 1,
  },
  { q: "Default value of int in Java?", opts: ["null", "undefined", "0", "-1"], a: 2 },
  { q: "Which is NOT a Java primitive type?", opts: ["int", "boolean", "String", "char"], a: 2 },
  {
    q: "JVM stands for?",
    opts: [
      "Java Virtual Machine",
      "Java Variable Method",
      "Java Verified Module",
      "Java Version Manager",
    ],
    a: 0,
  },
  {
    q: "Entry point method of a Java program?",
    opts: ["start()", "run()", "main()", "init()"],
    a: 2,
  },
  { q: "Output of System.out.println(10 / 3)?", opts: ["3.33", "3", "4", "3.0"], a: 1 },
  {
    q: "Interface to create a thread in Java?",
    opts: ["Runnable", "Callable", "Thread", "Executable"],
    a: 0,
  },
  {
    q: "Size of long data type in Java?",
    opts: ["32 bits", "16 bits", "64 bits", "128 bits"],
    a: 2,
  },
  {
    q: "Collection that does NOT allow duplicates?",
    opts: ["ArrayList", "LinkedList", "HashSet", "Vector"],
    a: 2,
  },
  {
    q: "What does 'final' do on a variable?",
    opts: ["Makes it static", "Makes it constant", "Makes it private", "Makes it volatile"],
    a: 1,
  },
  {
    q: "Most restrictive access modifier in Java?",
    opts: ["public", "protected", "default", "private"],
    a: 3,
  },
  { q: "Parent class of all Java classes?", opts: ["Base", "Super", "Object", "Root"], a: 2 },
  {
    q: "Keyword to prevent method overriding?",
    opts: ["static", "final", "abstract", "sealed"],
    a: 1,
  },
  {
    q: "What does 'static' mean for a method?",
    opts: ["Belongs to instance", "Belongs to class", "Is abstract", "Is final"],
    a: 1,
  },
  {
    q: "Exception thrown on divide by zero?",
    opts: [
      "NullPointerException",
      "ArithmeticException",
      "NumberFormatException",
      "IndexOutOfBoundsException",
    ],
    a: 1,
  },
  {
    q: "Correct array declaration in Java?",
    opts: ["int arr[]", "int[] arr", "array int arr", "Both A and B"],
    a: 3,
  },
  { q: "Keyword to handle exceptions?", opts: ["handle", "catch", "error", "except"], a: 1 },
  {
    q: "Autoboxing converts?",
    opts: ["int to String", "primitive to wrapper", "array to list", "object to primitive"],
    a: 1,
  },
  {
    q: "HashMap internal data structure?",
    opts: ["Array", "LinkedList", "Array + LinkedList", "Tree"],
    a: 2,
  },
  { q: "Default capacity of ArrayList?", opts: ["5", "8", "10", "16"], a: 2 },
  {
    q: "Keyword to call superclass constructor?",
    opts: ["this()", "super()", "parent()", "base()"],
    a: 1,
  },
  {
    q: "'transient' keyword prevents?",
    opts: ["Serialization of field", "Thread safety", "Constant field", "Inheritance"],
    a: 0,
  },
  { q: "ArrayList implements which interface?", opts: ["Set", "Map", "List", "Queue"], a: 2 },
  { q: 'Output of System.out.println("5" + 3)?', opts: ["8", "53", "Error", "5+3"], a: 1 },
  {
    q: "Java version that introduced lambdas?",
    opts: ["Java 6", "Java 7", "Java 8", "Java 9"],
    a: 2,
  },
  {
    q: "Functional interface has?",
    opts: [
      "No methods",
      "Exactly one abstract method",
      "Only static methods",
      "Only default methods",
    ],
    a: 1,
  },
  { q: "Keyword to define a constant?", opts: ["const", "final", "static", "immutable"], a: 1 },
  {
    q: "'instanceof' checks?",
    opts: [
      "If object is null",
      "If object is instance of class",
      "If two objects are equal",
      "If class is abstract",
    ],
    a: 1,
  },
  {
    q: "Collection maintaining insertion order?",
    opts: ["HashSet", "TreeSet", "LinkedHashSet", "PriorityQueue"],
    a: 2,
  },
  {
    q: "'volatile' ensures?",
    opts: [
      "Prevents serialization",
      "Visibility across threads",
      "Constant variable",
      "Prevents GC",
    ],
    a: 1,
  },
  {
    q: "Which loop is guaranteed to execute at least once?",
    opts: ["for", "while", "do-while", "enhanced for"],
    a: 2,
  },
  {
    q: "Java garbage collector reclaims?",
    opts: ["Stack memory", "Heap memory", "Both", "Neither"],
    a: 1,
  },
  {
    q: "Which is a marker interface in Java?",
    opts: ["Runnable", "Serializable", "Comparable", "Cloneable"],
    a: 1,
  },
  { q: "String is __ in Java?", opts: ["Mutable", "Immutable", "Primitive", "Abstract"], a: 1 },
  {
    q: "Which method compares two strings ignoring case?",
    opts: ["equals()", "compareTo()", "equalsIgnoreCase()", "matches()"],
    a: 2,
  },
  { q: "What is the output of: 5 == 5.0 in Java?", opts: ["false", "true", "Error", "0"], a: 1 },
  {
    q: "Which keyword is used for exception propagation?",
    opts: ["throw", "throws", "try", "catch"],
    a: 1,
  },
  {
    q: "Abstract class can have?",
    opts: [
      "Only abstract methods",
      "Only concrete methods",
      "Both abstract and concrete",
      "Neither",
    ],
    a: 2,
  },
  {
    q: "Which collection is thread-safe?",
    opts: ["ArrayList", "HashMap", "Vector", "LinkedList"],
    a: 2,
  },
  {
    q: "Java supports multiple inheritance via?",
    opts: ["Classes", "Abstract classes", "Interfaces", "Enums"],
    a: 2,
  },
  {
    q: "Which is used to read input in Java?",
    opts: ["System.out", "Scanner", "BufferedWriter", "PrintWriter"],
    a: 1,
  },
  {
    q: "What does 'break' do in a loop?",
    opts: ["Skips current iteration", "Exits the loop", "Restarts loop", "None"],
    a: 1,
  },
  {
    q: "Which package is imported by default?",
    opts: ["java.util", "java.io", "java.lang", "java.net"],
    a: 2,
  },
  {
    q: "TreeMap stores keys in?",
    opts: ["Insertion order", "Random order", "Sorted order", "Hash order"],
    a: 2,
  },
  {
    q: "Which method converts String to int?",
    opts: ["Integer.parse()", "Integer.parseInt()", "Int.parse()", "String.toInt()"],
    a: 1,
  },
  {
    q: "What is a constructor?",
    opts: [
      "Method with return type",
      "Method called on object creation",
      "Static method",
      "Abstract method",
    ],
    a: 1,
  },
  {
    q: "Which access modifier is default (no keyword)?",
    opts: ["public", "private", "package-private", "protected"],
    a: 2,
  },
  { q: "Output of Math.max(3, 7)?", opts: ["3", "7", "10", "Error"], a: 1 },
  {
    q: "Which exception is checked?",
    opts: [
      "NullPointerException",
      "ArrayIndexOutOfBoundsException",
      "IOException",
      "ClassCastException",
    ],
    a: 2,
  },
  {
    q: "Java is __ typed language?",
    opts: ["Dynamically", "Weakly", "Statically", "Loosely"],
    a: 2,
  },
];

// ── Aptitude Bank (50 questions) ─────────────────────────────────────────────
const APTITUDE: Q[] = [
  { q: "Train travels 360 km in 4 hrs. Speed in km/h?", opts: ["80", "90", "100", "120"], a: 1 },
  { q: "15% of 200?", opts: ["25", "30", "35", "40"], a: 1 },
  {
    q: "A does work in 10 days, B in 15. Together?",
    opts: ["5 days", "6 days", "7 days", "8 days"],
    a: 1,
  },
  { q: "If 5x = 25, x = ?", opts: ["3", "4", "5", "6"], a: 2 },
  {
    q: "Avg of 5 numbers is 20. One removed, avg = 18. Removed number?",
    opts: ["26", "28", "30", "32"],
    a: 1,
  },
  { q: "Sold for ₹120 at 20% profit. Cost price?", opts: ["₹90", "₹96", "₹100", "₹110"], a: 2 },
  { q: "Prime numbers between 1 and 20?", opts: ["6", "7", "8", "9"], a: 2 },
  { q: "Boys:Girls = 3:2, 30 boys. Girls?", opts: ["15", "18", "20", "25"], a: 2 },
  { q: "Next in: 2, 6, 12, 20, 30, ?", opts: ["40", "42", "44", "46"], a: 1 },
  {
    q: "Pipe fills in 6 hrs, empties in 12 hrs. Net fill time?",
    opts: ["10 hrs", "12 hrs", "14 hrs", "16 hrs"],
    a: 1,
  },
  { q: "SI on ₹1000 at 5% for 2 years?", opts: ["₹50", "₹100", "₹150", "₹200"], a: 1 },
  { q: "8 men do job in 12 days. 6 men take?", opts: ["14", "16", "18", "20"], a: 1 },
  {
    q: "Number increased 20% then decreased 20%. Net change?",
    opts: ["0%", "-4%", "+4%", "-2%"],
    a: 1,
  },
  { q: "LCM of 12 and 18?", opts: ["24", "36", "48", "72"], a: 1 },
  { q: "HCF of 24 and 36?", opts: ["6", "8", "12", "18"], a: 2 },
  { q: "150 km in 3 hrs. Speed in m/s?", opts: ["13.89", "41.67", "50", "55.56"], a: 0 },
  { q: "25% of 25% of 400?", opts: ["10", "25", "50", "100"], a: 1 },
  { q: "3 apples cost ₹15. Cost of 7?", opts: ["₹30", "₹35", "₹40", "₹45"], a: 1 },
  { q: "Sum of first 10 natural numbers?", opts: ["45", "50", "55", "60"], a: 2 },
  {
    q: "Man walks 4 km north, 3 km east. Distance from start?",
    opts: ["5 km", "6 km", "7 km", "8 km"],
    a: 0,
  },
  { q: "Square root of 144?", opts: ["11", "12", "13", "14"], a: 1 },
  { q: "x:y = 2:3, y:z = 4:5. x:z = ?", opts: ["8:15", "2:5", "4:9", "6:10"], a: 0 },
  { q: "CI on ₹1000 at 10% for 2 years?", opts: ["₹200", "₹210", "₹220", "₹230"], a: 1 },
  {
    q: "Boat: 30 km upstream in 6 hrs, downstream in 3 hrs. Speed of stream?",
    opts: ["2.5", "5", "7.5", "10"],
    a: 1,
  },
  { q: "40% of 3/4 of 200?", opts: ["40", "50", "60", "80"], a: 2 },
  { q: "SP = ₹80, loss = 20%. CP?", opts: ["₹96", "₹100", "₹104", "₹110"], a: 1 },
  { q: "Next in: 1, 4, 9, 16, 25, ?", opts: ["30", "34", "36", "40"], a: 2 },
  { q: "Clock at 3:15. Angle between hands?", opts: ["0°", "7.5°", "15°", "22.5°"], a: 1 },
  { q: "2^10 = 1024. 2^11 = ?", opts: ["1048", "2048", "2096", "4096"], a: 1 },
  { q: "Perimeter of 8m × 5m rectangle?", opts: ["26 m", "40 m", "13 m", "20 m"], a: 0 },
  {
    q: "If 12 workers finish in 8 days, 8 workers finish in?",
    opts: ["10", "12", "14", "16"],
    a: 1,
  },
  { q: "What is 0.1 + 0.2 mathematically?", opts: ["0.3", "0.30", "0.03", "3"], a: 0 },
  { q: "Area of circle with radius 7? (π=22/7)", opts: ["44", "154", "22", "308"], a: 1 },
  { q: "A number is 40% of 120. What is it?", opts: ["40", "48", "52", "60"], a: 1 },
  { q: "Speed = 60 km/h. Time for 150 km?", opts: ["2 hrs", "2.5 hrs", "3 hrs", "3.5 hrs"], a: 1 },
  { q: "If 3:x = 12:20, x = ?", opts: ["4", "5", "6", "8"], a: 1 },
  { q: "Discount of 25% on ₹400. SP?", opts: ["₹280", "₹300", "₹320", "₹350"], a: 1 },
  { q: "Next in: 3, 6, 11, 18, 27, ?", opts: ["36", "38", "40", "42"], a: 2 },
  { q: "Volume of cube with side 4 cm?", opts: ["16", "32", "64", "128"], a: 2 },
  { q: "If A = 2B and B = 3C, then A:C = ?", opts: ["2:3", "3:2", "6:1", "1:6"], a: 2 },
  {
    q: "Train 200m long at 72 km/h. Time to cross a pole?",
    opts: ["8 s", "10 s", "12 s", "15 s"],
    a: 1,
  },
  { q: "What percent is 75 of 300?", opts: ["20%", "25%", "30%", "35%"], a: 1 },
  { q: "Diagonal of square with side 5?", opts: ["5", "5√2", "10", "25"], a: 1 },
  { q: "If log 2 = 0.301, log 8 = ?", opts: ["0.602", "0.903", "1.204", "2.408"], a: 1 },
  { q: "Average of 10, 20, 30, 40, 50?", opts: ["25", "30", "35", "40"], a: 1 },
  {
    q: "A sells to B at 10% profit, B sells to C at 10% profit. C pays ₹121. A's CP?",
    opts: ["₹90", "₹100", "₹110", "₹121"],
    a: 1,
  },
  { q: "How many seconds in a day?", opts: ["3600", "43200", "86400", "172800"], a: 2 },
  {
    q: "If 5 cats catch 5 mice in 5 min, 100 cats catch 100 mice in?",
    opts: ["1 min", "5 min", "10 min", "100 min"],
    a: 1,
  },
  { q: "Cube root of 512?", opts: ["6", "7", "8", "9"], a: 2 },
  { q: "What is 1/3 + 1/4?", opts: ["2/7", "7/12", "5/12", "1/2"], a: 1 },
];

// ── GK Bank (50 questions) ───────────────────────────────────────────────────
const GK: Q[] = [
  {
    q: "Father of the Indian Constitution?",
    opts: ["Mahatma Gandhi", "Jawaharlal Nehru", "B.R. Ambedkar", "Sardar Patel"],
    a: 2,
  },
  { q: "Planet closest to the Sun?", opts: ["Venus", "Earth", "Mercury", "Mars"], a: 2 },
  { q: "Capital of Australia?", opts: ["Sydney", "Melbourne", "Canberra", "Brisbane"], a: 2 },
  {
    q: "Who wrote 'Romeo and Juliet'?",
    opts: ["Charles Dickens", "William Shakespeare", "Mark Twain", "Jane Austen"],
    a: 1,
  },
  { q: "Largest ocean on Earth?", opts: ["Atlantic", "Indian", "Arctic", "Pacific"], a: 3 },
  { q: "India gained independence in?", opts: ["1945", "1946", "1947", "1948"], a: 2 },
  { q: "Chemical formula of water?", opts: ["H2O2", "HO", "H2O", "H3O"], a: 2 },
  {
    q: "Who invented the telephone?",
    opts: ["Thomas Edison", "Nikola Tesla", "Alexander Graham Bell", "James Watt"],
    a: 2,
  },
  { q: "Country with largest population?", opts: ["USA", "India", "China", "Russia"], a: 1 },
  { q: "Currency of Japan?", opts: ["Yuan", "Won", "Yen", "Ringgit"], a: 2 },
  { q: "Longest river in the world?", opts: ["Amazon", "Nile", "Yangtze", "Mississippi"], a: 1 },
  {
    q: "Who painted the Mona Lisa?",
    opts: ["Michelangelo", "Raphael", "Leonardo da Vinci", "Donatello"],
    a: 2,
  },
  { q: "Chemical symbol for Gold?", opts: ["Go", "Gd", "Au", "Ag"], a: 2 },
  { q: "Which company developed ChatGPT?", opts: ["Google", "OpenAI", "Meta", "Microsoft"], a: 1 },
  { q: "The Great Wall is in?", opts: ["Japan", "China", "Mongolia", "India"], a: 1 },
  {
    q: "Language with most native speakers?",
    opts: ["English", "Spanish", "Hindi", "Mandarin"],
    a: 3,
  },
  { q: "Bitcoin launched in?", opts: ["2007", "2009", "2011", "2013"], a: 1 },
  { q: "Smallest country by area?", opts: ["Monaco", "Vatican City", "Nauru", "San Marino"], a: 1 },
  { q: "Planet with most moons (2024)?", opts: ["Jupiter", "Saturn", "Uranus", "Neptune"], a: 1 },
  {
    q: "Speed of light in vacuum?",
    opts: ["3×10⁶ m/s", "3×10⁸ m/s", "3×10¹⁰ m/s", "3×10⁴ m/s"],
    a: 1,
  },
  {
    q: "First person to walk on the Moon?",
    opts: ["Buzz Aldrin", "Yuri Gagarin", "Neil Armstrong", "John Glenn"],
    a: 2,
  },
  { q: "Element with atomic number 1?", opts: ["Helium", "Oxygen", "Hydrogen", "Carbon"], a: 2 },
  { q: "Capital of France?", opts: ["Berlin", "Madrid", "Rome", "Paris"], a: 3 },
  { q: "Largest continent?", opts: ["Africa", "North America", "Asia", "Europe"], a: 2 },
  {
    q: "Who discovered penicillin?",
    opts: ["Marie Curie", "Alexander Fleming", "Louis Pasteur", "Edward Jenner"],
    a: 1,
  },
  { q: "National animal of India?", opts: ["Lion", "Elephant", "Tiger", "Peacock"], a: 2 },
  {
    q: "Most abundant gas in Earth's atmosphere?",
    opts: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
    a: 2,
  },
  { q: "Bones in adult human body?", opts: ["196", "206", "216", "226"], a: 1 },
  { q: "Land of the Rising Sun?", opts: ["China", "South Korea", "Japan", "Thailand"], a: 2 },
  {
    q: "Full form of DNA?",
    opts: [
      "Deoxyribose Nucleic Acid",
      "Deoxyribonucleic Acid",
      "Diribonucleic Acid",
      "Deoxyribose Nitrogen Acid",
    ],
    a: 1,
  },
  {
    q: "Highest mountain in the world?",
    opts: ["K2", "Kangchenjunga", "Mount Everest", "Lhotse"],
    a: 2,
  },
  {
    q: "Which planet is known as the Red Planet?",
    opts: ["Venus", "Jupiter", "Mars", "Saturn"],
    a: 2,
  },
  {
    q: "Author of 'Harry Potter'?",
    opts: ["J.R.R. Tolkien", "J.K. Rowling", "C.S. Lewis", "Roald Dahl"],
    a: 1,
  },
  { q: "Largest desert in the world?", opts: ["Sahara", "Arabian", "Gobi", "Antarctic"], a: 3 },
  { q: "Which organ pumps blood?", opts: ["Liver", "Kidney", "Heart", "Lungs"], a: 2 },
  { q: "Capital of Japan?", opts: ["Osaka", "Kyoto", "Hiroshima", "Tokyo"], a: 3 },
  {
    q: "Who invented the light bulb?",
    opts: ["Nikola Tesla", "Alexander Graham Bell", "Thomas Edison", "James Watt"],
    a: 2,
  },
  { q: "Hardest natural substance?", opts: ["Gold", "Iron", "Diamond", "Platinum"], a: 2 },
  {
    q: "Which country gifted the Statue of Liberty to USA?",
    opts: ["UK", "France", "Germany", "Italy"],
    a: 1,
  },
  { q: "How many continents are there?", opts: ["5", "6", "7", "8"], a: 2 },
  {
    q: "Which gas do plants absorb?",
    opts: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"],
    a: 2,
  },
  {
    q: "First Prime Minister of India?",
    opts: ["Sardar Patel", "B.R. Ambedkar", "Jawaharlal Nehru", "Rajendra Prasad"],
    a: 2,
  },
  { q: "Olympic Games held every?", opts: ["2 years", "3 years", "4 years", "5 years"], a: 2 },
  { q: "Largest planet in solar system?", opts: ["Saturn", "Neptune", "Uranus", "Jupiter"], a: 3 },
  { q: "Which blood group is universal donor?", opts: ["A", "B", "AB", "O"], a: 3 },
  { q: "Capital of Canada?", opts: ["Toronto", "Vancouver", "Ottawa", "Montreal"], a: 2 },
  {
    q: "Who wrote 'The Origin of Species'?",
    opts: ["Isaac Newton", "Charles Darwin", "Albert Einstein", "Gregor Mendel"],
    a: 1,
  },
  { q: "Vitamin C deficiency causes?", opts: ["Rickets", "Scurvy", "Beriberi", "Pellagra"], a: 1 },
  {
    q: "Which country has the most natural lakes?",
    opts: ["Russia", "USA", "Brazil", "Canada"],
    a: 3,
  },
  { q: "Sound travels fastest in?", opts: ["Air", "Water", "Vacuum", "Steel"], a: 3 },
];

// ── History helpers ───────────────────────────────────────────────────────────
type HistoryEntry = {
  category: Category;
  score: number;
  total: number;
  date: string;
  topic?: string;
};

function loadHistory(): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("taskflow.quiz.score.")) {
      try {
        entries.push(JSON.parse(localStorage.getItem(key)!));
      } catch {}
    }
  }
  return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function clearHistory() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("taskflow.quiz.score.")) keys.push(key);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const BANK: Record<Exclude<Category, "Trending" | "AI">, Q[]> = {
  Java: JAVA,
  Aptitude: APTITUDE,
  GK,
};

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const j = Math.abs(s) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getDailySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

const CATEGORY_META: {
  id: Category;
  label: string;
  icon: React.ReactNode;
  color: string;
  desc: string;
}[] = [
  {
    id: "Java",
    label: "Java",
    icon: <Code2 className="h-6 w-6" />,
    color: "oklch(0.65 0.18 250)",
    desc: "OOP, Collections, Threads & more",
  },
  {
    id: "Aptitude",
    label: "Aptitude",
    icon: <Calculator className="h-6 w-6" />,
    color: "oklch(0.72 0.17 155)",
    desc: "Maths, Reasoning & Problem Solving",
  },
  {
    id: "GK",
    label: "General Knowledge",
    icon: <Globe className="h-6 w-6" />,
    color: "oklch(0.78 0.16 65)",
    desc: "Science, History, World & Current Affairs",
  },
  {
    id: "Trending",
    label: "Trending",
    icon: <TrendingUp className="h-6 w-6" />,
    color: "oklch(0.65 0.22 320)",
    desc: "Live questions from current trends",
  },
  {
    id: "AI",
    label: "AI Custom",
    icon: <Sparkles className="h-6 w-6" />,
    color: "oklch(0.60 0.22 280)",
    desc: "Any topic — generated by Groq AI",
  },
];

// ── Groq LLM fetch ────────────────────────────────────────────────────────────
async function fetchLLMQuestions(topic: string): Promise<Q[]> {
  const res = await fetch("/api/groq/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      reasoning_effort: "low",
      messages: [
        {
          role: "user",
          content: `Generate exactly 10 multiple choice quiz questions about "${topic}". Return ONLY a valid JSON array with no explanation, no markdown, no code block. Format: [{"q":"question","opts":["A","B","C","D"],"a":0}] where "a" is the 0-based index of the correct answer. Each question must have exactly 4 options.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: { message?: string } }).error?.message ?? "Groq API error");
  }
  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Could not parse questions from AI response");
  const parsed = JSON.parse(match[0]) as unknown[];
  const valid = parsed.filter(
    (item): item is Q =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as Q).q === "string" &&
      Array.isArray((item as Q).opts) &&
      (item as Q).opts.length === 4 &&
      (item as Q).opts.every((o) => typeof o === "string") &&
      typeof (item as Q).a === "number" &&
      (item as Q).a >= 0 &&
      (item as Q).a < 4,
  );
  if (valid.length === 0) throw new Error("AI returned invalid question format");
  return valid;
}

// ── Trivia API fetch ──────────────────────────────────────────────────────────
const TRIVIA_KEY = import.meta.env.VITE_TRIVIA_API_KEY as string;

async function fetchTrendingQuestions(): Promise<Q[]> {
  const res = await fetch(
    `https://the-trivia-api.com/v2/questions?categories=current_events,general_knowledge&limit=10`,
    { headers: { "X-API-Key": TRIVIA_KEY } },
  );
  if (!res.ok) throw new Error("fetch failed");
  const data = (await res.json()) as Array<{
    question: { text: string };
    correctAnswer: string;
    incorrectAnswers: string[];
  }>;
  return data.map((item) => {
    const opts = [...item.incorrectAnswers, item.correctAnswer].sort(() => Math.random() - 0.5);
    return { q: item.question.text, opts, a: opts.indexOf(item.correctAnswer) };
  });
}

// ── Component ─────────────────────────────────────────────────────────────────
export function QuizView() {
  const [category, setCategory] = useState<Category | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [trendingQs, setTrendingQs] = useState<Q[]>([]);
  const [loadingTrending, setLoadingTrending] = useState(false);
  const [trendingError, setTrendingError] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiTopicInput, setAiTopicInput] = useState("");
  const [aiQs, setAiQs] = useState<Q[]>([]);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState("");
  const [historyKey, setHistoryKey] = useState(0);
  const [dbHistory, setDbHistory] = useState<HistoryEntry[]>([]);
  const scoreRef = useRef(0);

  // Load quiz history from Supabase
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase
        .from("quiz_history")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(50)
        .then(({ data }) => {
          if (data)
            setDbHistory(
              data.map((r) => ({
                category: r.category as Category,
                score: r.score,
                total: r.total,
                date: r.date,
                topic: r.topic ?? undefined,
              })),
            );
        });
    });
  }, [historyKey]);

  const seed = getDailySeed();
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  useEffect(() => {
    if (category !== "Trending") return;
    setLoadingTrending(true);
    setTrendingError(false);
    fetchTrendingQuestions()
      .then((qs) => {
        setTrendingQs(qs);
        setLoadingTrending(false);
      })
      .catch(() => {
        // fallback: use GK bank
        setTrendingQs(seededShuffle(GK, seed).slice(0, 10));
        setTrendingError(true);
        setLoadingTrending(false);
      });
  }, [category, seed]);

  const questions = useMemo(() => {
    if (!category) return [];
    if (category === "Trending") return trendingQs;
    if (category === "AI") return aiQs;
    return seededShuffle(BANK[category], seed + category.charCodeAt(0)).slice(0, 10);
  }, [category, seed, trendingQs, aiQs]);

  function startQuiz(cat: Category) {
    setCategory(cat);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setDone(false);
    scoreRef.current = 0;
    if (cat !== "AI") setAiTopic("");
  }

  async function generateAIQuiz() {
    const topic = aiTopicInput.trim();
    if (!topic) return;
    setLoadingAI(true);
    setAiError("");
    try {
      const qs = await fetchLLMQuestions(topic);
      setAiQs(qs.slice(0, 10));
      setAiTopic(topic);
      setIdx(0);
      setPicked(null);
      setScore(0);
      setDone(false);
      scoreRef.current = 0;
    } catch (err) {
      setAiError(
        err instanceof Error && err.message
          ? `Failed to generate questions: ${err.message}`
          : "Failed to generate questions. Try a different topic.",
      );
    } finally {
      setLoadingAI(false);
    }
  }

  function choose(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === questions[idx].a) {
      setScore((s) => s + 1);
      scoreRef.current += 1;
    }
  }

  function next() {
    if (idx + 1 >= questions.length) {
      setDone(true);
      // Save to localStorage (achievements fallback)
      try {
        localStorage.setItem(
          `taskflow.quiz.score.${Date.now()}`,
          JSON.stringify({
            category,
            score: scoreRef.current,
            total: questions.length,
            date: new Date().toISOString(),
            topic: aiTopic || undefined,
          }),
        );
      } catch {}
      // Save to Supabase quiz_history
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (!user) return;
        supabase
          .from("quiz_history")
          .insert({
            user_id: user.id,
            category: category!,
            topic: aiTopic || null,
            score: scoreRef.current,
            total: questions.length,
          })
          .then(() => setHistoryKey((k) => k + 1));
      });
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
  }

  function reset() {
    setCategory(null);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setDone(false);
    scoreRef.current = 0;
    setAiTopic("");
    setAiTopicInput("");
    setAiQs([]);
  }

  // ── AI topic input screen ─────────────────────────────────────────────────
  if (category === "AI" && !aiTopic) {
    const aiMeta = CATEGORY_META.find((c) => c.id === "AI")!;
    return (
      <div className="glass-strong mx-auto max-w-xl rounded-3xl p-10 text-center animate-float-up space-y-5">
        <div
          className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl text-white"
          style={{ background: aiMeta.color }}
        >
          <Sparkles className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">AI Custom Quiz</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Enter any topic and Groq AI will generate 10 questions for you
          </p>
        </div>
        <div className="space-y-3">
          <input
            value={aiTopicInput}
            onChange={(e) => setAiTopicInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && generateAIQuiz()}
            placeholder="e.g. React Hooks, World War 2, Cricket…"
            className="w-full rounded-2xl bg-white/40 border border-white/50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground"
            disabled={loadingAI}
            autoFocus
          />
          {aiError && <p className="text-xs text-red-500">{aiError}</p>}
          <Button
            onClick={generateAIQuiz}
            disabled={!aiTopicInput.trim() || loadingAI}
            className="w-full gradient-primary text-white"
          >
            {loadingAI ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Quiz
              </>
            )}
          </Button>
        </div>
        <button
          onClick={reset}
          className="text-sm text-muted-foreground hover:text-foreground transition"
        >
          ← Back to categories
        </button>
      </div>
    );
  }

  // ── Loading state for Trending ─────────────────────────────────────────────
  if (category === "Trending" && loadingTrending) {
    return (
      <div className="glass-strong mx-auto max-w-xl rounded-3xl p-16 text-center animate-float-up">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 font-semibold">Fetching trending questions…</p>
        <p className="mt-1 text-xs text-muted-foreground">Pulling live data from The Trivia API</p>
      </div>
    );
  }

  // ── Category selection ────────────────────────────────────────────────────
  if (!category) {
    // prefer DB history, fall back to localStorage
    const history = dbHistory.length > 0 ? dbHistory : loadHistory();
    void historyKey;
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="glass-strong rounded-3xl p-6 text-center">
          <Brain className="mx-auto h-12 w-12 text-primary mb-3" />
          <h2 className="text-2xl font-bold">Daily Quiz</h2>
          <p className="text-sm text-muted-foreground mt-1">
            10 fresh questions every day · {todayLabel}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            50 questions per category · Trending &amp; AI are live
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {CATEGORY_META.map(({ id, label, icon, color, desc }) => (
            <button
              key={id}
              onClick={() => startQuiz(id)}
              className="glass-strong rounded-3xl p-6 flex flex-col items-center gap-3 hover:-translate-y-1 hover:shadow-2xl transition-all animate-float-up text-center"
            >
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl text-white"
                style={{ background: color }}
              >
                {icon}
              </div>
              <span className="font-bold text-base">{label}</span>
              <span className="text-xs text-muted-foreground">{desc}</span>
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{ background: color }}
              >
                {id === "Trending" || id === "AI" ? "10 Questions · Live" : "10 Questions · Daily"}
              </span>
            </button>
          ))}
        </div>

        {/* ── History panel ── */}
        <div className="glass-strong rounded-3xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2">
              <History className="h-4 w-4 text-primary" /> Quiz History
            </h3>
            {history.length > 0 && (
              <button
                onClick={() => {
                  clearHistory();
                  supabase.auth.getUser().then(({ data: { user } }) => {
                    if (user)
                      supabase
                        .from("quiz_history")
                        .delete()
                        .eq("user_id", user.id)
                        .then(() => {});
                  });
                  setDbHistory([]);
                  setHistoryKey((k) => k + 1);
                }}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-500 transition"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No quizzes taken yet. Start one above!
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {history.map((h, i) => {
                const meta = CATEGORY_META.find((c) => c.id === h.category);
                const pct = Math.round((h.score / h.total) * 100);
                const label =
                  h.category === "AI" && h.topic ? `AI · ${h.topic}` : (meta?.label ?? h.category);
                return (
                  <div
                    key={i}
                    className="glass flex items-center justify-between rounded-2xl px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white text-xs"
                        style={{ background: meta?.color ?? "#888" }}
                      >
                        {meta?.icon}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{label}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(h.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">
                        {h.score}/{h.total}
                      </p>
                      <p
                        className="text-xs"
                        style={{
                          color:
                            pct >= 80
                              ? "oklch(0.6 0.18 155)"
                              : pct >= 50
                                ? "oklch(0.65 0.18 65)"
                                : "oklch(0.6 0.2 25)",
                        }}
                      >
                        {pct}%
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Result screen ─────────────────────────────────────────────────────────
  if (done) {
    const pct = Math.round((scoreRef.current / questions.length) * 100);
    const meta = CATEGORY_META.find((c) => c.id === category)!;
    return (
      <div className="glass-strong mx-auto max-w-xl rounded-3xl p-10 text-center animate-float-up">
        <Award className="mx-auto h-16 w-16 text-[oklch(0.7_0.2_320)]" />
        <h2 className="mt-4 text-3xl font-bold">
          {scoreRef.current} / {questions.length}
        </h2>
        <p className="mt-1 text-lg font-semibold" style={{ color: meta.color }}>
          {meta.label}
        </p>
        <p className="mt-2 text-muted-foreground">
          {pct >= 80
            ? "🎉 Excellent! You're a pro!"
            : pct >= 50
              ? "👍 Good effort! Keep practicing."
              : "📚 Keep studying — you'll get there!"}
        </p>
        {trendingError && (
          <p className="mt-1 text-xs text-yellow-500">⚠ API unavailable — used GK fallback</p>
        )}
        {category === "AI" && aiTopic && (
          <p className="mt-1 text-sm text-muted-foreground">
            Topic: <span className="font-semibold">{aiTopic}</span>
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {category === "Trending" || category === "AI"
            ? "Generate new questions anytime"
            : `New questions tomorrow · ${todayLabel}`}
        </p>
        <div className="mt-6 flex justify-center gap-3 flex-wrap">
          <Button
            onClick={() =>
              category === "AI" ? (setAiTopic(""), setAiQs([])) : startQuiz(category)
            }
            className="gradient-primary text-white"
          >
            <RotateCcw className="mr-1 h-4 w-4" />{" "}
            {category === "AI" ? "New Topic" : "Retry Today's Set"}
          </Button>
          <Button onClick={reset} variant="outline" className="glass-soft border-none">
            Change Category
          </Button>
        </div>
      </div>
    );
  }

  // ── Quiz screen ───────────────────────────────────────────────────────────
  const q = questions[idx];
  const meta = CATEGORY_META.find((c) => c.id === category)!;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="glass-strong rounded-3xl p-6">
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span style={{ color: meta.color }}>{meta.icon}</span>
            {meta.label}
          </span>
          <span>
            Q {idx + 1} / {questions.length} · Score: {score}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/30">
          <div
            className="h-full gradient-primary transition-all"
            style={{ width: `${(idx / questions.length) * 100}%` }}
          />
        </div>

        <h3 className="mt-5 text-xl font-bold">{q.q}</h3>

        <div className="mt-5 grid gap-3">
          {q.opts.map((opt, i) => {
            const isPicked = picked === i;
            const isCorrect = i === q.a;
            const reveal = picked !== null;
            const style = reveal
              ? isCorrect
                ? "border-[oklch(0.65_0.2_155)] bg-[oklch(0.8_0.18_155/0.3)]"
                : isPicked
                  ? "border-[oklch(0.65_0.22_25)] bg-[oklch(0.82_0.2_25/0.3)]"
                  : "opacity-50"
              : "hover:bg-white/40";
            return (
              <button
                key={i}
                onClick={() => choose(i)}
                disabled={reveal}
                className={`glass flex items-center justify-between rounded-2xl border-2 border-transparent p-4 text-left text-sm font-medium transition ${style}`}
              >
                <span>{opt}</span>
                {reveal && isCorrect && <Check className="h-5 w-5 text-[oklch(0.5_0.18_155)]" />}
                {reveal && isPicked && !isCorrect && (
                  <X className="h-5 w-5 text-[oklch(0.55_0.22_25)]" />
                )}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <Button onClick={next} className="mt-5 w-full gradient-primary text-white">
            {idx + 1 >= questions.length ? "See Result" : "Next Question →"}
          </Button>
        )}
      </div>

      <button
        onClick={reset}
        className="glass w-full rounded-2xl py-2.5 text-sm text-muted-foreground hover:bg-white/40 transition"
      >
        ← Change Category
      </button>
    </div>
  );
}

export default QuizView;
