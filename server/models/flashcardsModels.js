const pool = require("../db_connect");

async function getDecksByUser(userId) {
  const { rows } = await pool.query(
    `SELECT d.deck_id AS id, d.title, d.updated_at, COUNT(c.card_id)::int AS card_count
        FROM flashcard_decks d LEFT JOIN flashcards c ON c.deck_id = d.deck_id
        WHERE d.user_id = $1
        GROUP BY d.deck_id
        ORDER BY d.updated_at DESC`,
    [userId]
  );
  return rows;
}

async function getDeckById(deckId, userId) {
  const deckResult = await pool.query(
    `SELECT deck_id AS id, title FROM flashcard_decks
        WHERE deck_id = $1 AND user_id = $2`,
    [deckId, userId]
  );

  if (deckResult.rows.length === 0) {
    return null;
  }

  const cardsResult = await pool.query(
    `SELECT card_id AS id, term, definition
    FROM flashcards WHERE deck_id = $1 ORDER BY position`,
    [deckId]
  );

  return { ...deckResult.rows[0], cards: cardsResult.rows };
}

async function insertCards(client, deckId, cards) {
  if (cards.length === 0) {
    return;
  }

  await client.query(
    `INSERT INTO flashcards (deck_id, position, term, definition)
    SELECT $1::int, * FROM unnest($2::int[], $3::text[], $4::text[])`,
    [
      deckId,
      cards.map((_, i) => i),
      cards.map((c) => c.term),
      cards.map((c) => c.definition)
    ],
  );
}

async function createDeck(userId, title, cards) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `INSERT INTO flashcard_decks (user_id, title)
        VALUES ($1, $2)
        RETURNING deck_id AS id`,
      [userId, title]
    );

    await insertCards(client, rows[0].id, cards);
    await client.query("COMMIT");

    return rows[0].id;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

async function updateDeck(deckId, userId, title, cards) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `UPDATE flashcard_decks
        SET title = $1, updated_at = now()
        WHERE deck_id = $2 AND user_id = $3
        RETURNING deck_id`,
      [title, deckId, userId]
    );

    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return false;
    }

    await client.query("DELETE FROM flashcards WHERE deck_id = $1", [deckId]);
    await insertCards(client, deckId, cards);
    await client.query("COMMIT");

    return true;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

async function deleteDeck(deckId, userId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `SELECT deck_id FROM flashcard_decks WHERE deck_id = $1 AND user_id = $2`,
      [deckId, userId]
    );

    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return false;
    }

    await client.query("DELETE FROM flashcards WHERE deck_id = $1", [deckId]);
    await client.query("DELETE FROM flashcard_decks WHERE deck_id = $1", [deckId]);
    await client.query("COMMIT");
    return true;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch (_) {}

    throw error;
  }
}

module.exports = { getDecksByUser, getDeckById, createDeck, updateDeck, deleteDeck };
