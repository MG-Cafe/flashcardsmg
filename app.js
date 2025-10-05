const state = {
    decks: [],
    currentDeckId: null,
    editingDeckId: null,
};

// DOM Elements
const deckListView = document.getElementById('deck-list-view');
const editorView = document.getElementById('editor-view');
const deckList = document.getElementById('deck-list');
const createDeckBtn = document.getElementById('create-deck-btn');
const editDeckForm = document.getElementById('edit-deck-form');
const deckNameInput = document.getElementById('deck-name-input');
const cardEditorList = document.getElementById('card-editor-list');
const addCardBtn = document.getElementById('add-card-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const exportJsonBtn = document.getElementById('export-json-btn');
const importJsonInput = document.getElementById('import-json-input');
const importCsvInput = document.getElementById('import-csv-input');
const resetStatsBtn = document.getElementById('reset-stats-btn');

// State Management
function saveState() {
    localStorage.setItem('flashcards-data', JSON.stringify(state));
}

function loadState() {
    const data = localStorage.getItem('flashcards-data');
    if (data) {
        const loadedState = JSON.parse(data);
        state.decks = loadedState.decks || [];
    }
}

// View Switching
function showView(view) {
    deckListView.classList.add('hidden');
    editorView.classList.add('hidden');
    view.classList.remove('hidden');
}

// Deck List View
function renderDeckList() {
    deckList.innerHTML = '';
    state.decks.forEach(deck => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${deck.name} (${deck.cards.length} cards)</span>
            <div>
                <button class="edit-btn" data-id="${deck.id}">Edit</button>
                <button class="delete-btn" data-id="${deck.id}">Delete</button>
            </div>
        `;
        deckList.appendChild(li);
    });
    showView(deckListView);
}

// Event Listeners
deckList.addEventListener('click', e => {
    const id = e.target.dataset.id;
    if (e.target.classList.contains('edit-btn')) {
        state.editingDeckId = id;
        renderEditor();
    } else if (e.target.classList.contains('delete-btn')) {
        if (confirm('Are you sure you want to delete this deck?')) {
            state.decks = state.decks.filter(deck => deck.id !== id);
            saveState();
            renderDeckList();
        }
    }
});

createDeckBtn.addEventListener('click', () => {
    state.editingDeckId = null;
    renderEditor();
});

cancelEditBtn.addEventListener('click', () => {
    renderDeckList();
});

// Editor View
function renderEditor() {
    const deck = state.editingDeckId ? state.decks.find(d => d.id === state.editingDeckId) : null;
    const editorDeckName = document.getElementById('editor-deck-name');

    deckNameInput.value = deck ? deck.name : '';
    editorDeckName.textContent = deck ? `Edit Deck: ${deck.name}` : 'Create New Deck';
    cardEditorList.innerHTML = '';

    if (deck) {
        deck.cards.forEach((card, index) => {
            addCardEditor(card.front, card.back, index);
        });
        resetStatsBtn.classList.remove('hidden');
    } else {
        resetStatsBtn.classList.add('hidden');
    }

    showView(editorView);
}

function addCardEditor(front = '', back = '', index) {
    const div = document.createElement('div');
    div.className = 'card-editor';
    div.innerHTML = `
        <textarea placeholder="Front">${front}</textarea>
        <textarea placeholder="Back">${back}</textarea>
        <button type="button" class="remove-card-btn" data-index="${index}">Remove</button>
    `;
    cardEditorList.appendChild(div);
}

addCardBtn.addEventListener('click', () => {
    addCardEditor('', '', cardEditorList.children.length);
});

cardEditorList.addEventListener('click', e => {
    if (e.target.classList.contains('remove-card-btn')) {
        e.target.parentElement.remove();
    }
});

editDeckForm.addEventListener('submit', e => {
    e.preventDefault();
    const newName = deckNameInput.value.trim();
    if (!newName) {
        alert('Deck name cannot be empty.');
        return;
    }

    const cards = [];
    const cardEditors = cardEditorList.querySelectorAll('.card-editor');
    cardEditors.forEach(editor => {
        const textareas = editor.querySelectorAll('textarea');
        const front = textareas[0].value.trim();
        const back = textareas[1].value.trim();
        if (front && back) {
            cards.push({ front, back, correct: 0, incorrect: 0 });
        }
    });

    if (state.editingDeckId) {
        const deck = state.decks.find(d => d.id === state.editingDeckId);
        deck.name = newName;
        deck.cards = cards;
    } else {
        const newDeck = {
            id: Date.now().toString(),
            name: newName,
            cards: cards
        };
        state.decks.push(newDeck);
    }

    saveState();
    renderDeckList();
});

// Import/Export
function exportJSON() {
    const dataStr = JSON.stringify(state.decks, null, 2);
    const dataBlob = new Blob([dataStr], {type: "application/json"});
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.download = 'flashcards-backup.json';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
}

exportJsonBtn.addEventListener('click', exportJSON);

// Refactored for testability
function _importJSON(jsonContent) {
    try {
        const importedDecks = JSON.parse(jsonContent);
        if (!Array.isArray(importedDecks)) {
            throw new Error("Invalid JSON format: must be an array of decks.");
        }

        const choice = prompt("Choose import mode: 'replace' current decks or 'merge' with them?");
        if (choice === 'replace') {
            state.decks = importedDecks;
        } else if (choice === 'merge') {
            state.decks.push(...importedDecks);
        } else {
            alert("Import cancelled.");
            return;
        }

        saveState();
        renderDeckList();
        alert("Decks imported successfully!");
    } catch (error) {
        alert(`Error importing JSON: ${error.message}`);
    }
}

importJsonInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => {
        _importJSON(e.target.result);
        importJsonInput.value = ''; // Reset input
    };
    reader.readAsText(file);
});

function _importCSV(csvContent) {
    try {
        const lines = csvContent.split(/\r?\n/).filter(line => line.trim() !== '');

        const cards = lines.map(line => {
            let inQuotes = false;
            let splitIndex = -1;
            for (let i = 0; i < line.length; i++) {
                if (line[i] === '"') inQuotes = !inQuotes;
                if (line[i] === ',' && !inQuotes) {
                    splitIndex = i;
                    break;
                }
            }
            if (splitIndex === -1) splitIndex = line.indexOf(',');
            if (splitIndex === -1) return null;

            let front = line.substring(0, splitIndex).trim();
            let back = line.substring(splitIndex + 1).trim();

            if (front.startsWith('"') && front.endsWith('"')) front = front.slice(1, -1);
            if (back.startsWith('"') && back.endsWith('"')) back = back.slice(1, -1);

            front = front.replace(/""/g, '"');
            back = back.replace(/""/g, '"');

            if (front && back) return { front, back, correct: 0, incorrect: 0 };
            return null;
        }).filter(Boolean);

        if (cards.length === 0) {
            throw new Error("No valid cards found in CSV.");
        }

        const deckName = prompt(`Enter a name for the new deck (${cards.length} cards found):`);
        if (!deckName) return;

        const newDeck = {
            id: Date.now().toString(),
            name: deckName,
            cards: cards
        };
        state.decks.push(newDeck);
        saveState();
        renderDeckList();
        alert("Deck imported successfully!");
    } catch (error) {
        alert(`Error importing CSV: ${error.message}`);
    }
}

importCsvInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        _importCSV(e.target.result);
        importCsvInput.value = '';
    };
    reader.readAsText(file);
});

resetStatsBtn.addEventListener('click', () => {
    if (!state.editingDeckId) return;

    if (confirm('Are you sure you want to reset the stats for this deck? This cannot be undone.')) {
        const deck = state.decks.find(d => d.id === state.editingDeckId);
        if (deck) {
            deck.cards.forEach(card => {
                card.correct = 0;
                card.incorrect = 0;
            });
            saveState();
            alert('Deck statistics have been reset.');
        }
    }
});

// Expose for testing
window.testInterface = {
    _importJSON,
    _importCSV
};

// Initial Load
loadState();
renderDeckList();