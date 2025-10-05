# Flashcards

A simple, offline-first flashcard application that runs in your browser. No build process, no server, just plain HTML, CSS, and JavaScript.

## Features

-   **Create, Edit, and Delete Decks:** Organize your flashcards into decks.
-   **Study Mode:** Review your cards one by one.
-   **Local Storage:** Your data is saved in your browser's local storage.
-   **Import/Export:** Back up your decks to a JSON file and import them later.
-   **CSV Import:** Create new decks from simple CSV files.

## How to Use

1.  Clone this repository or download the files.
2.  Open `index.html` in your web browser.

That's it! You can start creating and studying flashcards right away.

## Import/Export

### JSON

-   **Export:** Click the "Export to JSON" button to download a `flashcards-backup.json` file containing all your decks and cards.
-   **Import:** Click the "Import from JSON" file input, select your backup file, and choose whether to **replace** your current decks or **merge** the imported decks with your existing ones.

**Sample `data.sample.json` format:**

```json
[
  {
    "id": "1",
    "name": "Sample Deck: Capital Cities",
    "cards": [
      {
        "front": "France",
        "back": "Paris",
        "correct": 0,
        "incorrect": 0
      },
      {
        "front": "Japan",
        "back": "Tokyo",
        "correct": 0,
        "incorrect": 0
      }
    ]
  }
]
```

### CSV

You can create a new deck by importing a simple CSV file. The file should have two columns: the first for the card's front and the second for the card's back. The file should not have a header row.

-   **Import:** Click the "Import from CSV" file input, select your `.csv` file, and you will be prompted to enter a name for the new deck.

**Sample `.csv` format:**

```csv
"What is the capital of Spain?","Madrid"
"What is 2 + 2?","4"
"A line with a comma, in quotes","Should be, handled correctly"
```

### Resetting Deck Statistics

When editing a deck, you can click the "Reset Stats" button to reset the "correct" and "incorrect" counters for all cards in that deck. This is useful if you want to start studying a deck from scratch.