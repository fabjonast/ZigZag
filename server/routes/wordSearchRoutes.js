const express = require("express");
const router = express.Router();
const wordSearchModel = require("../models/wordSearchModels");
const requireLogin = require("../middleware/requireLogin");

router.use(requireLogin);

router.get("/", async (req, res) => {
    try {
        res.json(await wordSearchModel.getWordSearchByUser(req.user.id));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Could not load Word Searches." });
    }
});

router.post("/save", async (req, res) => {
    const { title, notes, gridSize, gridData ,words } = req.body;

    if(!title || !gridSize || !gridData || !words){
        return res.status(400).json({
            message: "Missing required word search data."
        });
    }

    try {
        const savedWordSearch = await wordSearchModel.saveWordSearch(req.user.id, {
            title,
            notes,
            gridSize,
            gridData,
            words
        });

        res.status(201).json({
            message: "Word Search saved successfully.",
            wordSearch: savedWordSearch
        });
    } catch (error) {
        console.error("Error saving word search:", error);

        res.status(500).json({
            message: "Could not save word search."
        });
    }
});

router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    if(!Number.isInteger(id)){
        return res.status(400).json({ error: "Invalid id" });
    }
    try{
        const wordSearch = await wordSearchModel.getWordSearchById(id, req.user.id);
        if(!wordSearch) return res.status(404).json({ error: "Word Search not found." });
        res.json(wordSearch);
    } catch(error){
        console.error(error);
        res.status(500).json({ error: "Could not load Word Search."});
    }
});

router.delete("/:id", async (req, res) => {
    const id = Number(req.params.id);
    if(!Number.isInteger(id)){
        return res.status(400).json({ error: "Invalid id" });
    }

    try {
        const deleted = await wordSearchModel.deleteWordSearch(id, req.user.id);
        if(!deleted){
            return res.status(404).json({ error: "Word Search not found." });
        }
        res.json({ message: "Word Search deleted." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Could not delete Word Search." });
    }
});

module.exports = router;