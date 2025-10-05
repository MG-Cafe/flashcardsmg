document.addEventListener('DOMContentLoaded', () => {
    const mobileNavToggle = document.getElementById('mobile-nav-toggle');
    const mobileNav = document.getElementById('mobile-nav');

    if (mobileNavToggle && mobileNav) {
        mobileNavToggle.addEventListener('click', () => {
            mobileNav.classList.toggle('mobile-nav--open');
        });
    }
});
// ---- merged: core-logic below ----
document.addEventListener('DOMContentLoaded', () => {
    const app = {
        STATE_KEY: 'flashcards:v1',
        state: {
            decks: [],
            activeDeckId: null,
        },
        studyQueue: [],
        editingCardId: null,
        elements: {
            // Deck list
            deckListContainer: document.getElementById('deck-list-container'),
            deckList: document.getElementById('deck-list'),
            addDeckBtn: document.getElementById('add-deck-btn'),
            importBtn: document.getElementById('import-btn'),
            exportJsonBtn: document.getElementById('export-json-btn'),
            importFileInput: document.getElementById('import-file-input'),

            // Main view
            mainView: document.getElementById('main-view'),

            // Views
            welcomeView: document.getElementById('welcome-view'),
            studyView: document.getElementById('study-view'),
            editorView: document.getElementById('editor-view'),

            // Study view
            cardContainer: document.getElementById('card-container'),
            cardFront: document.getElementById('card-front'),
            cardBack: document.getElementById('card-back'),
            showAnswerBtn: document.getElementById('show-answer-btn'),
            answerButtons: document.getElementById('answer-buttons'),
            knewItBtn: document.getElementById('knew-it-btn'),
            forgotItBtn: document.getElementById('forgot-it-btn'),
            cardsLeft: document.getElementById('cards-left'),

            // Editor view
            deckEditorControls: document.getElementById('deck-editor-controls'),
            deckNameInput: document.getElementById('deck-name-input'),
            saveDeckNameBtn: document.getElementById('save-deck-name-btn'),
            deleteDeckBtn: document.getElementById('delete-deck-btn'),
            studyDeckBtn: document.getElementById('study-deck-btn'),
            cardList: document.getElementById('card-list'),
            cardEditor: document.getElementById('card-editor'),
            cardFrontInput: document.getElementById('card-front-input'),
            cardBackInput: document.getElementById('card-back-input'),
            saveCardBtn: document.getElementById('save-card-btn'),
            cancelEditCardBtn: document.getElementById('cancel-edit-card-btn'),
        },

        init() {
            this.loadState();
            this.render();
            this.addEventListeners();
        },

        loadState() {
            const storedState = localStorage.getItem(this.STATE_KEY);
            if (storedState) {
                this.state = JSON.parse(storedState);
            }
        },

        saveState() {
            localStorage.setItem(this.STATE_KEY, JSON.stringify(this.state));
        },

        render() {
            this.renderDeckList();

            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);

            if (activeDeck) {
                this.elements.welcomeView.style.display = 'none';
                this.renderEditor();
                if (this.elements.studyView.style.display !== 'block') {
                    this.elements.editorView.style.display = 'block';
                }
            } else {
                this.elements.welcomeView.style.display = 'block';
                this.elements.editorView.style.display = 'none';
                this.elements.studyView.style.display = 'none';
            }
        },

        renderDeckList() {
            this.elements.deckList.innerHTML = '';
            this.state.decks.forEach(deck => {
                const li = document.createElement('li');
                li.textContent = deck.name;
                li.dataset.deckId = deck.id;
                if (deck.id === this.state.activeDeckId) {
                    li.classList.add('active');
                }
                this.elements.deckList.appendChild(li);
            });
        },

        renderEditor() {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            if (!activeDeck) return;

            this.elements.deckNameInput.value = activeDeck.name;
            this.elements.cardList.innerHTML = '';

            activeDeck.cards.forEach(card => {
                const li = document.createElement('li');
                li.dataset.cardId = card.id;
                li.innerHTML = `
                    <span>${card.front} / ${card.back}</span>
                    <div>
                        <button class="edit-card-btn">Edit</button>
                        <button class="delete-card-btn">Delete</button>
                    </div>
                `;
                this.elements.cardList.appendChild(li);
            });
        },

        addEventListeners() {
            this.elements.addDeckBtn.addEventListener('click', () => this.addNewDeck());

            this.elements.deckList.addEventListener('click', (e) => {
                if (e.target.tagName === 'LI') {
                    const deckId = e.target.dataset.deckId;
                    this.state.activeDeckId = deckId;

                    this.elements.studyView.style.display = 'none';
                    this.elements.editorView.style.display = 'block';

                    this.saveState();
                    this.render();
                }
            });

            this.elements.saveDeckNameBtn.addEventListener('click', () => this.renameDeck());
            this.elements.deleteDeckBtn.addEventListener('click', () => this.deleteDeck());
            this.elements.studyDeckBtn.addEventListener('click', () => this.startStudySession());
            this.elements.showAnswerBtn.addEventListener('click', () => this.showAnswer());
            this.elements.knewItBtn.addEventListener('click', () => this.handleAnswer(true));
            this.elements.forgotItBtn.addEventListener('click', () => this.handleAnswer(false));
            this.elements.saveCardBtn.addEventListener('click', () => this.saveCard());
            this.elements.cancelEditCardBtn.addEventListener('click', () => this.cancelEditCard());

            this.elements.cardList.addEventListener('click', (e) => {
                const cardId = e.target.closest('li')?.dataset.cardId;
                if (!cardId) return;

                if (e.target.classList.contains('edit-card-btn')) {
                    this.startEditCard(cardId);
                } else if (e.target.classList.contains('delete-card-btn')) {
                    this.deleteCard(cardId);
                }
            });

            this.elements.importBtn.addEventListener('click', () => this.elements.importFileInput.click());
            this.elements.importFileInput.addEventListener('change', (e) => this.handleFileImport(e));
            this.elements.exportJsonBtn.addEventListener('click', () => this.exportJSON());
        },

        handleFileImport(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target.result;
                if (file.name.endsWith('.json')) {
                    this.importJSON(content);
                } else if (file.name.endsWith('.csv')) {
                    this.importCSV(content);
                } else {
                    alert('Unsupported file type. Please select a .json or .csv file.');
                }
                // Reset file input so the same file can be loaded again
                this.elements.importFileInput.value = '';
            };
            reader.readAsText(file);
        },

        importJSON(jsonString) {
            try {
                const data = JSON.parse(jsonString);
                // We can import either a single deck object or a full state object
                if (data.decks && Array.isArray(data.decks)) { // Full state object
                    if (confirm('This will overwrite all your current decks. Are you sure?')) {
                        this.state = data;
                    }
                } else if (data.name && data.cards && Array.isArray(data.cards)) { // Single deck
                    // check for duplicates by name
                    if (this.state.decks.some(deck => deck.name === data.name)) {
                        if (!confirm(`A deck named "${data.name}" already exists. Overwrite it?`)) {
                            return;
                        }
                        this.state.decks = this.state.decks.filter(deck => deck.name !== data.name);
                    }
                    this.state.decks.push(data);
                } else {
                    throw new Error('Invalid JSON structure.');
                }
                this.saveState();
                this.render();
            } catch (error) {
                alert(`Error importing JSON: ${error.message}`);
            }
        },

        importCSV(csvString) {
            const deckName = prompt('Enter a name for the new deck from CSV:');
            if (!deckName) return;

            try {
                const lines = csvString.split('\n').filter(line => line.trim() !== '');
                const cards = lines.map((line, index) => {
                    const [front, back] = line.split(',');
                    if (!front || !back) {
                        throw new Error(`Invalid CSV format on line ${index + 1}`);
                    }
                    return {
                        id: `card-${Date.now()}-${index}`,
                        front: front.trim(),
                        back: back.trim(),
                        stats: { seen: 0, correct: 0 },
                    };
                });

                const newDeck = {
                    id: `deck-${Date.now()}`,
                    name: deckName,
                    cards: cards,
                };

                this.state.decks.push(newDeck);
                this.state.activeDeckId = newDeck.id;
                this.saveState();
                this.render();
            } catch (error) {
                 alert(`Error importing CSV: ${error.message}`);
            }
        },

        exportJSON() {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            if (!activeDeck) {
                if(confirm("No deck selected. Export all decks?")){
                    this.downloadJSON(this.state, 'flashcards-all-decks.json');
                }
                return;
            }

            this.downloadJSON(activeDeck, `${activeDeck.name}.json`);
        },

        downloadJSON(data, filename) {
            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        },

        saveCard() {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            if (!activeDeck) return;

            const front = this.elements.cardFrontInput.value.trim();
            const back = this.elements.cardBackInput.value.trim();

            if (!front || !back) {
                alert('Card front and back cannot be empty.');
                return;
            }

            if (this.editingCardId) {
                // Update existing card
                const card = activeDeck.cards.find(c => c.id === this.editingCardId);
                card.front = front;
                card.back = back;
            } else {
                // Add new card
                const newCard = {
                    id: `card-${Date.now()}`,
                    front,
                    back,
                    stats: { seen: 0, correct: 0 },
                };
                activeDeck.cards.push(newCard);
            }

            this.cancelEditCard(); // Resets form and editing state
            this.saveState();
            this.renderEditor();
        },

        startEditCard(cardId) {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            const card = activeDeck.cards.find(c => c.id === cardId);
            if (!card) return;

            this.editingCardId = cardId;
            this.elements.cardFrontInput.value = card.front;
            this.elements.cardBackInput.value = card.back;
            this.elements.saveCardBtn.textContent = 'Save Changes';
            this.elements.cancelEditCardBtn.style.display = 'inline-block';
        },

        cancelEditCard() {
            this.editingCardId = null;
            this.elements.cardFrontInput.value = '';
            this.elements.cardBackInput.value = '';
            this.elements.saveCardBtn.textContent = 'Save Card';
            this.elements.cancelEditCardBtn.style.display = 'none';
        },

        deleteCard(cardId) {
             const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
             if (!activeDeck) return;

             if (confirm('Are you sure you want to delete this card?')) {
                activeDeck.cards = activeDeck.cards.filter(c => c.id !== cardId);
                this.saveState();
                this.renderEditor();
             }
        },

        renameDeck() {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            if (!activeDeck) return;

            const newName = this.elements.deckNameInput.value.trim();
            if (newName) {
                activeDeck.name = newName;
                this.saveState();
                this.render(); // Re-render to show the new name in the list
            }
        },

        deleteDeck() {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            if (!activeDeck) return;

            if (confirm(`Are you sure you want to delete the deck "${activeDeck.name}"?`)) {
                this.state.decks = this.state.decks.filter(d => d.id !== this.state.activeDeckId);
                this.state.activeDeckId = null;
                this.saveState();
                this.render();
            }
        },

        addNewDeck() {
            const deckName = prompt('Enter new deck name:');
            if (deckName) {
                const newDeck = {
                    id: `deck-${Date.now()}`,
                    name: deckName,
                    cards: [],
                };
                this.state.decks.push(newDeck);
                this.state.activeDeckId = newDeck.id;
                this.saveState();
                this.render();
            }
        },

        startStudySession() {
            const activeDeck = this.state.decks.find(d => d.id === this.state.activeDeckId);
            if (!activeDeck || activeDeck.cards.length === 0) {
                alert('This deck has no cards to study.');
                return;
            }

            this.studyQueue = this.shuffleArray([...activeDeck.cards]);

            this.elements.editorView.style.display = 'none';
            this.elements.studyView.style.display = 'block';

            this.renderStudyView();
        },

        renderStudyView() {
            if (this.studyQueue.length === 0) {
                alert('Study session complete!');
                this.elements.studyView.style.display = 'none';
                this.elements.editorView.style.display = 'block';
                this.renderEditor();
                return;
            }

            const card = this.studyQueue[0];
            this.elements.cardFront.textContent = card.front;
            this.elements.cardBack.textContent = card.back;
            this.elements.cardBack.style.display = 'none';

            this.elements.showAnswerBtn.style.display = 'block';
            this.elements.answerButtons.style.display = 'none';

            this.elements.cardsLeft.textContent = this.studyQueue.length;
        },

        showAnswer() {
            this.elements.cardBack.style.display = 'block';
            this.elements.showAnswerBtn.style.display = 'none';
            this.elements.answerButtons.style.display = 'block';
        },

        handleAnswer(knewIt) {
            const card = this.studyQueue.shift(); // take card from front of queue

            const cardInDeck = this.state.decks
                .find(d => d.id === this.state.activeDeckId)
                .cards.find(c => c.id === card.id);

            cardInDeck.stats.seen++;
            if (knewIt) {
                cardInDeck.stats.correct++;
            } else {
                // Re-insert 3 positions later
                const reinsertIndex = Math.min(3, this.studyQueue.length);
                this.studyQueue.splice(reinsertIndex, 0, card);
            }

            this.saveState();
            this.renderStudyView();
        },

        shuffleArray(array) {
            for (let i = array.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [array[i], array[j]] = [array[j], array[i]];
            }
            return array;
        },
    };

    app.init();
});