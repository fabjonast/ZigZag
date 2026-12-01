const titleInput = document.getElementById("flashcardTitle");
const saveStatus = document.getElementById("saveStatus");
const saveBtn = document.getElementById("saveFlashcardBtn");
const editTab = document.getElementById("editTab");
const studyTab = document.getElementById("studyTab");
const editView = document.getElementById("editView");
const studyView = document.getElementById("studyView");
const cardList = document.getElementById("cardList");
const addCardBtn = document.getElementById("addCardBtn");
const editError = document.getElementById("editError");
const studyEmpty = document.getElementById("studyEmpty");
const studyArea = document.getElementById("studyArea");
const flashcard = document.getElementById("flashcard");
const cardFront = document.getElementById("cardFront");
const cardBack = document.getElementById("cardBack");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const progress = document.getElementById("progress");

let cards = [{ term: "", definition: "" }];
let deckId = null;
let studyCards = [];
let studyIndex = 0;

function markUnsaved(){
    saveStatus.textContent = "Unsaved changes";
    saveBtn.disabled = false;
}

function renderEditor(){
    cardList.innerHTML = "";

    cards.forEach((card, index) => {
        const row = document.createElement("div");
        row.classList.add("card-row");

        const number = document.createElement("span");
        number.classList.add("card-number");
        number.textContent = index + 1;

        const term = document.createElement("textarea");
        term.placeholder = "Term";
        term.value = card.term;
        term.addEventListener("input", () => {
            card.term = term.value;
            markUnsaved();
        });

        const definition = document.createElement("textarea");
        definition.placeholder = "Definition";
        definition.value = card.definition;
        definition.addEventListener("input", () => {
            card.definition = definition.value;
            markUnsaved();
        });

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.classList.add("remove-card-btn");
        removeBtn.textContent = "x";
        removeBtn.setAttribute("aria-label", "Remove card");
        removeBtn.addEventListener("click", () => {
            cards.splice(index, 1);

            if(cards.length === 0){
                cards.push({ term: "", definition: "" });
            }

            renderEditor();
            markUnsaved();
        });

        row.append(number, term, definition, removeBtn);
        cardList.appendChild(row);
    });
}

addCardBtn.addEventListener("click", () => {
    cards.push({ term: "", definition: "" });
    renderEditor();
    cardList.lastElementChild.querySelector("textarea").focus();
});

titleInput.addEventListener("input", markUnsaved);

async function saveFlashcard() {
    editError.textContent = "";

    const filled = cards.filter(c => c.term.trim() || c.definition.trim());

    if(filled.some(c => !c.term.trim() || !c.definition.trim())){
        editError.textContent = "Every flashcard needs both a term and a definition.";
        return;
    }

    if(filled.length === 0){
        editError.textContent = "Add at least one flashcard.";
        return;
    }

    saveStatus.textContent = "Saving...";
    saveBtn.disabled = true;

    try {
        const response = await fetch(deckId ? `/api/flashcards/${deckId}` : "/api/flashcards", {
            method: deckId ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: titleInput.value.trim() || "Untitled Flashcards",
                cards: filled
            })
        });

        if(response.status === 401){
            window.location.href = "/login.html";
            return;
        }

        const result = await response.json().catch(() => ({}));

        if(!response.ok){
            throw new Error(result.error || `Request failed (${response.status})`);
        }

        if(!deckId){
            deckId = result.id;
            history.replaceState(null, "", `?id=${deckId}`);
        }

        cards = filled;
        renderEditor();
        saveStatus.textContent = "Saved";
    } catch (error) {
        console.error("Error saving flashcards:", error);
        saveStatus.textContent = "Could not save.";
        saveBtn.disabled = false;
    }
}

saveBtn.addEventListener("click", saveFlashcard);

function showView(view){
    const studying = view === "study";

    editView.hidden = studying;
    studyView.hidden = !studying;
    editTab.classList.toggle("active", !studying);
    studyTab.classList.toggle("active", studying);

    if(studying){
        startStudy();
    }
}

editTab.addEventListener("click", () => showView("edit"));
studyTab.addEventListener("click", () => showView("study"));

function startStudy(){
    studyCards = cards.filter(c => c.term.trim() && c.definition.trim());
    studyIndex = 0;

    const hasCards = studyCards.length > 0;
    studyEmpty.hidden = hasCards;
    studyArea.hidden = !hasCards;

    if(hasCards){
        showStudyCard();
    }
}

function showStudyCard(){
    const card = studyCards[studyIndex];

    flashcard.classList.remove("flipped");
    cardFront.textContent = card.term;
    cardBack.textContent = card.definition;
    progress.textContent = `${studyIndex + 1} / ${studyCards.length}`;

    prevBtn.disabled = studyIndex === 0;
    nextBtn.disabled = studyIndex === studyCards.length - 1;
}

function flipCard(){
    flashcard.classList.toggle("flipped");
}

flashcard.addEventListener("click", flipCard);
flashcard.addEventListener("keydown", e => {
    if(e.key === "Enter" || e.key === " "){
        e.preventDefault();
        flipCard();
    }
});

prevBtn.addEventListener("click", () => {
    if(studyIndex > 0){
        studyIndex--;
        showStudyCard();
    }
});

nextBtn.addEventListener("click", () => {
    if(studyIndex < studyCards.length - 1){
        studyIndex++;
        showStudyCard();
    }
});

async function loadDeck(id){
    try {
        const response = await fetch(`/api/flashcards/${id}`);

        if(response.status === 401){
            window.location.href = "/login.html";
            return;
        }

        const data = await response.json().catch(() => ({}));

        if(!response.ok){
            throw new Error(data.error || `Request failed (${response.status})`);
        }

        deckId = data.id;
        titleInput.value = data.title || "";

        if(!Array.isArray(data.cards)){
            throw new Error("The server did not return a flashcards array.");
        }
        cards = data.cards.map(c => ({ term: c.term, definition: c.definition || "" }));

        renderEditor();
        saveStatus.textContent = "Saved";
    } catch (error) {
        console.error("Error loading flashcards:", error);
        editError.textContent = "Could not load flashcards.";
    }
}

renderEditor();

const idFromUrl = new URLSearchParams(window.location.search).get("id");

if(idFromUrl){
    loadDeck(idFromUrl);
}