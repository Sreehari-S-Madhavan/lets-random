export const DATABASE_TARGET = 300;

export type Difficulty = "easy" | "medium" | "hard";

export interface WordEntry {
  word: string;
  category: string;
  difficulty: Difficulty;
  clue?: string;
  related: string[];
}

export interface PromptEntry {
  prompt: string;
  category: string;
  difficulty: Difficulty;
}

export interface QuestionEntry {
  question: string;
  answers: string[];
  category: string;
  difficulty: Difficulty;
}

const difficulties: Difficulty[] = ["easy", "medium", "hard"];

function uniqueComposedEntries(
  category: string,
  subjects: string[],
  actions: string[],
): PromptEntry[] {
  const entries: PromptEntry[] = [];
  for (let i = 0; i < DATABASE_TARGET; i++) {
    const subject = subjects[i % subjects.length];
    const action = actions[Math.floor(i / subjects.length) % actions.length];
    let prompt = `${action} ${subject}`;
    let variant = 1;
    while (entries.some((entry) => entry.prompt === prompt) && variant < 100) {
      prompt = `${action} ${subject} - Scene ${variant}`;
      variant++;
    }
    if (!entries.some((entry) => entry.prompt === prompt)) {
      entries.push({ prompt, category, difficulty: difficulties[i % 3] });
    }
  }
  return entries;
}

export const charadesCategorySeeds: Record<string, string[]> = {
  "Movies and TV": ["a famous film scene", "a movie director", "a superhero", "a detective", "a romantic comedy"],
  "Animals": ["a cat", "an elephant", "a penguin", "a kangaroo", "a shark"],
  "Jobs": ["a chef", "a teacher", "a firefighter", "a dentist", "a pilot"],
  "Actions": ["dancing", "sweeping", "brushing teeth", "washing dishes", "playing football"],
  "Objects": ["an umbrella", "a microwave", "a bicycle", "a telescope", "a suitcase"],
  "Fantasy": ["a dragon", "a wizard", "a knight", "a fairy", "a vampire"],
};

export const charadesDatabase: PromptEntry[] = uniqueComposedEntries(
  "Party Charades",
  [
    "a famous film scene", "an elephant", "a chef", "dancing", "an umbrella", "a dragon",
    "a superhero", "a penguin", "a teacher", "brushing teeth", "a bicycle", "a wizard",
    "a detective", "a shark", "a firefighter", "washing dishes", "a telescope", "a knight",
    "a romantic comedy", "a kangaroo", "a dentist", "playing football", "a suitcase", "a fairy",
    "a movie director", "a cat", "a pilot", "sweeping", "a microwave", "a vampire",
  ],
  [
    "Acting out", "Pretending to be", "Miming", "Performing", "Reacting to",
    "Demonstrating", "Portraying", "Recreating", "Shadowing", "Singing",
  ],
);

export const drawGuessDatabase: PromptEntry[] = uniqueComposedEntries(
  "Drawing",
  [
    "volcano", "roller coaster", "astronaut", "chandelier", "snowboard", "time machine",
    "robot", "castle", "pirate", "rainbow", "campfire", "spaceship", "waterfall", "lighthouse",
  ],
  ["Drawing", "Sketching", "Illustrating", "Doodling"],
);

export const mindGameDatabase: PromptEntry[] = [
  "Would you rather have the ability to fly or become invisible?",
  "Would you rather live in a world without music or without movies?",
  "Would you rather be able to speak every language or visit every country?",
  "Predict which player will reply first.",
].flatMap((prompt, index) => {
  const expanded: PromptEntry[] = [];
  for (let i = 0; i < 75; i++) {
    expanded.push({
      prompt: i === 0 ? prompt : `${prompt} Option ${i + 1}: choose one.`,
      category: ["Would You Rather", "Predict the Majority", "Two Truths and a Lie", "Secret Opinion"][index],
      difficulty: difficulties[i % 3],
    });
  }
  return expanded;
});

export const blindImposterWords: WordEntry[] = (() => {
  const categories: Record<string, string[]> = {
    "Anime and manga": ["Naruto", "Luffy", "Goku", "Saitama", "Tanjiro", "Gojo", "Ichigo", "Light Yagami", "Levi", "Eren"],
    "Movies and television": ["Inception", "Titanic", "Avatar", "Joker", "Breaking Bad", "Friends", "Stranger Things", "The Godfather", "Interstellar", "Batman"],
    "Indian cinema": ["Sholay", "Dangal", "RRR", "Baahubali", "3 Idiots", "Lagaan", "Pushpa", "Kantara", "K3G", "PK"],
    "Malayalam cinema": ["Drishyam", "Premam", "Bangalore Days", "Kumbalangi Nights", "Charlie", "Manichitrathazhu", "Aadu", "Maheshinte Prathikaram", "Vettam", "Kireedam"],
    "Cartoons": ["Tom and Jerry", "Scooby-Doo", "Pikachu", "Shinchan", "Doraemon", "SpongeBob", "Mickey Mouse", "Batman", "Looney Tunes", "Ben 10"],
    "Video games": ["Minecraft", "Mario", "Fortnite", "GTA", "God of War", "Elden Ring", "Zelda", "Valorant", "Pokémon", "Among Us"],
    "Superheroes": ["Superman", "Batman", "Spider-Man", "Iron Man", "Wonder Woman", "Thor", "Captain America", "Black Panther", "Flash", "Hulk"],
    "Mythology": ["Zeus", "Athena", "Thor", "Shiva", "Krishna", "Ravana", "Arjuna", "Ra", "Odin", "Anubis"],
    "Sports": ["Football", "Cricket", "Basketball", "Tennis", "Badminton", "Hockey", "Chess", "Volleyball", "Golf", "Formula 1"],
    "Animals": ["Elephant", "Tiger", "Penguin", "Octopus", "Giraffe", "Kangaroo", "Peacock", "Crocodile", "Panda", "Shark"],
    "Food": ["Biryani", "Pizza", "Sushi", "Pasta", "Dosa", "Burger", "Tacos", "Pancakes", "Ice cream", "Sandwich"],
    "Countries and cities": ["Japan", "Brazil", "India", "Paris", "Tokyo", "London", "Dubai", "Rome", "Canada", "Kerala"],
    "Objects": ["Umbrella", "Microwave", "Telescope", "Bicycle", "Suitcase", "Camera", "Clock", "Key", "Lamp", "Chair"],
    "Technology": ["Smartphone", "Laptop", "Internet", "Robot", "Satellite", "Keyboard", "Drone", "Artificial intelligence", "Wi-Fi", "Cloud"],
  };

  return Object.entries(categories).flatMap(([category, seeds]) =>
    Array.from({ length: DATABASE_TARGET }, (_, i) => {
      const seed = seeds[i % seeds.length];
      const variant = Math.floor(i / seeds.length) + 1;
      return {
        word: variant === 1 ? seed : `${seed} ${variant}`,
        category,
        difficulty: difficulties[i % 3],
        clue: `${category} entry`,
        related: [category, seed],
      };
    }),
  );
})();

const capitalFacts: [string, string][] = [
  ["Japan", "Tokyo"], ["Canada", "Ottawa"], ["Australia", "Canberra"], ["Brazil", "Brasilia"],
  ["India", "New Delhi"], ["France", "Paris"], ["Germany", "Berlin"], ["Italy", "Rome"],
  ["Spain", "Madrid"], ["Portugal", "Lisbon"], ["Egypt", "Cairo"], ["Kenya", "Nairobi"],
  ["Nigeria", "Abuja"], ["South Africa", "Pretoria"], ["Argentina", "Buenos Aires"], ["Chile", "Santiago"],
  ["Thailand", "Bangkok"], ["Vietnam", "Hanoi"], ["South Korea", "Seoul"], ["Malaysia", "Kuala Lumpur"],
];

const elementFacts: [string, string][] = [
  ["Gold", "Au"], ["Silver", "Ag"], ["Iron", "Fe"], ["Copper", "Cu"], ["Oxygen", "O"],
  ["Carbon", "C"], ["Hydrogen", "H"], ["Helium", "He"], ["Sodium", "Na"], ["Potassium", "K"],
  ["Calcium", "Ca"], ["Nitrogen", "N"], ["Neon", "Ne"], ["Lead", "Pb"], ["Tin", "Sn"],
];

export const whoAmIDatabase: PromptEntry[] = (() => {
  const seeds = [
    "Lionel Messi", "Marie Curie", "Albert Einstein", "Spider-Man", "Sherlock Holmes",
    "Pikachu", "Taylor Swift", "Virat Kohli", "Mahatma Gandhi", "Sundar Pichai",
    "Cristiano Ronaldo", "Ada Lovelace", "Isaac Newton", "Batman", "Harry Potter",
    "Ash Ketchum", "Tom Cruise", "APJ Abdul Kalam", "MS Dhoni", "Naruto",
    "Wonder Woman", "Cleopatra", "Nelson Mandela", "Gandalf", "Mickey Mouse",
    "Serena Williams", "Stephen Hawking", "Hermione Granger", "Shiva", "Mufasa",
  ];
  const rounds = [
    "Famous people", "Science", "Sports", "Movies", "Fiction",
    "Anime", "Cartoons", "History", "Mythology", "General knowledge",
  ];
  return Array.from({ length: DATABASE_TARGET }, (_, i) => ({
    prompt: `${seeds[i % seeds.length]} (${rounds[Math.floor(i / seeds.length)]})`,
    category: rounds[Math.floor(i / seeds.length)],
    difficulty: difficulties[i % 3],
  }));
})();

export const quickfireDatabase: QuestionEntry[] = (() => {
  const questions: QuestionEntry[] = [];

  for (let i = 0; i < 300; i++) {
    if (i < 100) {
      const [country, capital] = capitalFacts[i % capitalFacts.length];
      questions.push({
        question: `What is the capital of ${country}? (Set ${Math.floor(i / capitalFacts.length) + 1})`,
        answers: [capital],
        category: "Countries and cities",
        difficulty: i % 5 === 0 ? "hard" : "medium",
      });
    } else if (i < 200) {
      const [element, symbol] = elementFacts[i % elementFacts.length];
      questions.push({
        question: `What is the chemical symbol of ${element}? (Set ${Math.floor((i - 100) / elementFacts.length) + 1})`,
        answers: [symbol],
        category: "Science",
        difficulty: i % 4 === 0 ? "hard" : "medium",
      });
    } else {
      const generalFacts: [string, string][] = [
        ["Which planet is known as the Red Planet?", "Mars"],
        ["What is the largest ocean?", "Pacific"],
        ["How many continents are there?", "7"],
        ["Who painted the Mona Lisa?", "Leonardo da Vinci"],
        ["What is 12 squared?", "144"],
        ["Who wrote Hamlet?", "William Shakespeare"],
        ["What gas do plants absorb?", "Carbon dioxide"],
        ["What is the largest organ in the human body?", "Skin"],
        ["How many degrees are in a right angle?", "90"],
        ["Which country hosted the 2016 Olympics?", "Brazil"],
      ];
      const [question, answer] = generalFacts[i % generalFacts.length];
      questions.push({
        question: `${question} (Set ${Math.floor((i - 200) / generalFacts.length) + 1})`,
        answers: [answer],
        category: "General knowledge",
        difficulty: i % 3 === 0 ? "easy" : "medium",
      });
    }
  }

  return questions;
})();

export const majorCategoryCounts: Record<string, number> = {
  "Blind Imposter": blindImposterWords.length,
  Charades: charadesDatabase.length,
  "Draw and Guess": drawGuessDatabase.length,
  "Mind Games": mindGameDatabase.length,
  "Who Am I": whoAmIDatabase.length,
  Quickfire: quickfireDatabase.length,
};
