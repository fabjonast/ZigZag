const mindMapsList = document.getElementById("mindMapList");
const mindMapsMsg = document.getElementById("mindMapMessage");

const wordSearchList = document.getElementById("wordSearchList");
const wordSearchMsg = document.getElementById("wordSearchMessage");

const flashcardsList = document.getElementById("flashcardsList");
const flashcardsMsg = document.getElementById("flashcardsMessage");

async function loadMindMaps() {
  mindMapsMsg.textContent = "Loading...";

  try {
    const response = await fetch("/api/mindmaps");

    if (response.status === 401) {
      window.location.href = "/login.html";
      return;
    }

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }

    const maps = await response.json();

    if (maps.length === 0) {
      mindMapsMsg.textContent = "You don't have any mind maps yet.";
      return;
    }

    mindMapsMsg.textContent = "";

    maps.forEach((map) => {
      const item = document.createElement("li");

      const link = document.createElement("a");
      link.classList.add("item-card");
      link.href = `/mindMap/MM.html?id=${map.id}`;

      const title = document.createElement("span");
      title.classList.add("item-title");
      title.textContent = map.title;

      const date = document.createElement("span");
      date.classList.add("item-date");
      date.textContent = new Date(map.updated_at).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      });

      link.append(title, date);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.classList.add("delete-btn");
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () =>
        deleteMindMap(map.id, map.title, item),
      );

      item.append(link, deleteBtn);
      mindMapsList.appendChild(item);
    });
  } catch (error) {
    console.error(error);
    mindMapsMsg.textContent = "Could not load your mind maps.";
  }
}

async function loadWordSearches() {
  wordSearchMsg.textContent = "Loading...";

  try {
    const response = await fetch("/api/wordsearch");

    if (response.status === 401) {
      window.location.href = "/login.html";
      return;
    }

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }

    const searches = await response.json();

    if (searches.length === 0) {
      wordSearchMsg.textContent = "You don't have any Word Searches yet.";
      return;
    }

    wordSearchMsg.textContent = "";

    searches.forEach((search) => {
      const item = document.createElement("li");

      const link = document.createElement("a");
      link.classList.add("item-card");
      link.href = `/wordSearch/wordSearch.html?id=${search.id}`;

      const title = document.createElement("span");
      title.classList.add("item-title");
      title.textContent = search.title;

      const date = document.createElement("span");
      date.classList.add("item-date");
      date.textContent = new Date(search.created_at).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      });

      link.append(title, date);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.classList.add("delete-btn");
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () =>
        deleteWordSearch(search.id, search.title, item),
      );

      item.append(link, deleteBtn);
      wordSearchList.appendChild(item);
    });
  } catch (error) {
    console.error(error);
    wordSearchMsg.textContent = "Could not load your Word Searches.";
  }
}

async function loadFlashcards() {
  flashcardsMsg.textContent = "Loading...";

  try {
    const response = await fetch("/api/flashcards");

    if(response.status === 401){
      window.location.href = "/login.html";
      return;
    }

    if(!response.ok){
      throw new Error(`Server responded with ${response.status}`);
    }

    const decks = await response.json();

    if(decks.length === 0){
      flashcardsMsg.textContent = "You don't have any flashcards yet.";
      return;
    }
    flashcardsMsg.textContent = "";

    decks.forEach(deck => {
      const item = document.createElement("li");

      const link = document.createElement("a");
      link.classList.add("item-card");
      link.href = `/flashcards/flashcards.html?id=${deck.id}`;

      const title = document.createElement("span");
      title.classList.add("item-title");
      title.textContent = deck.title;

      const date = document.createElement("span");
      date.classList.add("item-date");
      date.textContent = `${deck.card_count} cards ` + new Date(deck.updated_at).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short"
      });

      link.append(title, date);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.classList.add("delete-btn");
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => deleteFlashcards(deck.id, deck.title, item));

      item.append(link, deleteBtn);
      flashcardsList.appendChild(item);
    });
  } catch (error) {
    console.error(error);
    flashcardsMsg.textContent = "Could not load flashcards.";
  }
}

async function deleteMindMap(id, title, item) {
  if (!confirm(`Delete "${title}"? This can't be undone.`)) return;

  try {
    const response = await fetch(`/api/mindmaps/${id}`, { method: "DELETE" });

    if (response.status === 401) {
      window.location.href = "/login.html";
      return;
    }

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }

    item.remove();

    if (mindMapsList.children.length === 0) {
      mindMapsMsg.textContent = "You don't have any mind maps yet.";
    }
  } catch (error) {
    console.error(error);
    alert("Could not delete Mind Map.");
  }
}

async function deleteWordSearch(id, title, item) {
  if (!confirm(`Delete "${title}"? This can't be undone.`)) return;

  try {
    const response = await fetch(`/api/wordsearch/${id}`, { method: "DELETE" });

    if (response.status === 401) {
      window.location.href = "/login.html";
      return;
    }

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }

    item.remove();

    if (wordSearchList.children.length === 0) {
      wordSearchMsg.textContent = "You don't have any Word Searches yet.";
    }
  } catch (error) {
    console.error(error);
    alert("Could not delete Word Search");
  }
}

async function deleteFlashcards(id, title, item) {
  if(!confirm(`Delete "${title}"? This can't be undone.`)) return;

  try {
    const response = await fetch(`/api/flashcards/${id}`, { method: "DELETE" });

    if(response.status === 401){
      window.location.href = "/login.html";
      return;
    }

    if(!response.ok){
      throw new Error(`Server responded with ${response.status}`);
    }

    item.remove();

    if(flashcardsList.children.length === 0){
      flashcardsMsg.textContent = "You don't have any flashcards yet.";
    }
  } catch (error) {
    console.error(error);
    alert("Could not delete flashcards.");
  }
}

loadMindMaps();
loadWordSearches();
loadFlashcards();