const express = require("express");
const router = express.Router();
const flashcardModel = require("../models/flashcardsModels");
const requireLogin = require("../middleware/requireLogin");

router.use(requireLogin);

function validateDeck(body){
    const { title, cards } = body || {};

    if(typeof title !== "string" || !Array.isArray(cards) || cards.length === 0 || cards.length > 500){
        return null;
    }

    const valid = cards.every(c => 
        c && typeof c.term === "string" && c.term.trim().length > 0 &&
        typeof c.definition === "string" && c.definition.trim().length > 0
    );

    if(!valid) { return null; }

    return{
        title: title.trim().slice(0, 200) || "Untitled Deck",
        cards: cards.map( c => ({
            term: c.term.trim().slice(0, 500),
            definition: c.definition.trim().slice(0, 2000)
        }))
    };
}

router.get("/", async (req, res) => {
    try {
        res.json(await flashcardModel.getDecksByUser(req.user.id));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Could not load flashcards." });
    }
});

router.get("/:id", async (req, res) => {
    const deckId = Number(req.params.id);

    if(!Number.isInteger(deckId)){
        return res.status(400).json({ error: "Invalid deck id." });
    }

    try {
        const deck = await flashcardModel.getDeckById(deckId, req.user.id);

        if(!deck){
            return res.status(404).json({ error: "Flashcard not found." });
        }

        res.json(deck);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Could not load flashcards." });
    }
});

router.post("/", async (req, res) => {
    const data = validateDeck(req.body);

    if(!data){
        return res.status(400).json({ error: "Invalid flashcard data. Each card needs a term and a definition." });
    }

    try {
        const id = await flashcardModel.createDeck(req.user.id, data.title, data.cards);
        res.status(201).json({ id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error:"Could not save flashcards." });
    }
});

router.put("/:id", async (req, res) => {
    const deckId = Number(req.params.id);
    const data = validateDeck(req.body);

    if(!Number.isInteger(deckId) || !data){
        return res.status(400).json({ error: "Invalid flashcard data." });
    }

    try {
        const updated = await flashcardModel.updateDeck(deckId, req.user.id, data.title, data.cards);

        if(!updated){
            return res.status(404).json({ error: "Flashcards not found." });
        }

        res.json({ id: deckId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Could not save flashcards." });
    }
});

router.delete("/:id", async (req, res) => {
    const deckId = Number(req.params.id);

    if(!Number.isInteger(deckId)){
        return res.status(400).json({ error: "Invalid deck id." });
    }

    try {
        const deleted = await flashcardModel.deleteDeck(deckId, req.user.id);

        if(!deleted){
            return res.status(404).json({ error: "Flashcards not found." });
        }

        res.json({ message: "Flashcards deleted" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Could not delete flashcards." });
    }
});

module.exports = router;