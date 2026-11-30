const pool = require("../db_connect");

async function saveWordSearch(userId, { title, notes, gridSize, gridData, words }) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const materialResult = await client.query(
            `INSERT INTO study_materials (user_id, title, notes)
            VALUES ($1, $2, $3)
            RETURNING material_id`,
            [userId, title, notes]
        );
        const materialId = materialResult.rows[0].material_id;

        const searchResult = await client.query(
            `INSERT INTO word_searches (material_id, grid_size, grid_data)
            VALUES ($1, $2, $3)
            RETURNING word_search_id`,
            [materialId, gridSize, JSON.stringify(gridData)]
        );
        const searchId = searchResult.rows[0].word_search_id;

        for(const word of words){
            await client.query(
                `INSERT INTO words (word_search_id, word, definition, start_row, start_col, end_row, end_col)
                VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [searchId, word.word, word.definition || null, word.start.row, word.start.col, word.end.row, word.end.col]
            );
        }

        await client.query("COMMIT");

        return { id:searchId };
    } catch (error) {
        try{ await client.query("ROLLBACK"); } catch(_) {}
        throw error;
    } finally{
        client.release();
    }
}

async function getWordSearchByUser(userId) {
    const { rows } = await pool.query(
        `SELECT ws.word_search_id AS id, sm.title, ws.grid_size, ws.created_at
        FROM word_searches ws JOIN study_materials sm ON ws.material_id = sm.material_id
        WHERE sm.user_id = $1 ORDER BY ws.created_at DESC`,
        [userId]
    );
    return rows;
}

async function getWordSearchById(searchId, userId) {
    const searchResult = await pool.query(
        `SELECT ws.word_search_id AS id, ws.grid_size, ws.grid_data, sm.title, sm.notes
        FROM word_searches ws JOIN study_materials sm
        ON ws.material_id = sm.material_id
        WHERE ws.word_search_id = $1 AND sm.user_id = $2`,
        [searchId, userId]
    );

    if(searchResult.rows.length === 0){
        return null;
    }

    const wordsResult = await pool.query(
        `SELECT word_id AS id, word, definition, start_row, start_col, end_row, end_col
        FROM words WHERE word_search_id = $1`,
        [searchId]
    );

    const row = searchResult.rows[0];

    return{
        id: row.id,
        title: row.title,
        notes: row.notes,
        gridSize: row.grid_size,
        gridData: row.grid_data,
        words: wordsResult.rows.map(w => ({
            id: w.id,
            word: w.word,
            definition: w.definition || "",
            start: { row: w.start_row, col: w.start_col },
            end: { row: w.end_row, col: w.end_col },
            completed: false
        }))
    };
}

async function deleteWordSearch(searchId, userId){
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `SELECT ws.material_id
            FROM word_searches ws JOIN study_materials sm ON ws.material_id = sm.material_id
            WHERE ws.word_search_id = $1 AND sm.user_id = $2`,
            [searchId, userId]
        );

        if(result.rows.length === 0){
            await client.query("ROLLBACK");
            return false;
        }

        const materialId = result.rows[0].material_id;

        await client.query("DELETE FROM words WHERE word_search_id = $1", [searchId]);
        await client.query("DELETE FROM word_searches WHERE word_search_id = $1", [searchId]);
        await client.query("DELETE FROM study_materials WHERE material_id = $1", [materialId]);

        await client.query("COMMIT");
        return true;
    } catch (error) {
        try { await client.query("ROLLBACK"); } catch (_) {}
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { saveWordSearch, getWordSearchByUser, getWordSearchById, deleteWordSearch };