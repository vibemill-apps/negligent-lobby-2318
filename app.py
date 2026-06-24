import sqlite3
import os
from flask import Flask, render_template, request, jsonify, session

app = Flask(__name__)
app.secret_key = os.urandom(24)

DATABASE = 'highscores.db'

def init_db():
    conn = sqlite3.connect(DATABASE)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS highscores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        score INTEGER NOT NULL
    )''')
    conn.commit()
    conn.close()

init_db()

@app.route('/')
def index():
    conn = sqlite3.connect(DATABASE)
    c = conn.cursor()
    c.execute('SELECT name, score FROM highscores ORDER BY score DESC LIMIT 10')
    top_scores = c.fetchall()
    conn.close()
    return render_template('index.html', top_scores=top_scores)

@app.route('/score', methods=['POST'])
def submit_score():
    data = request.get_json()
    name = data.get('name', '???').strip()[:10]
    score = data.get('score', 0)
    if not isinstance(score, int) or score < 0:
        return jsonify(success=False), 400
    conn = sqlite3.connect(DATABASE)
    c = conn.cursor()
    c.execute('INSERT INTO highscores (name, score) VALUES (?, ?)', (name, score))
    conn.commit()
    conn.close()
    return jsonify(success=True)

@app.route('/highscores')
def get_highscores():
    conn = sqlite3.connect(DATABASE)
    c = conn.cursor()
    c.execute('SELECT name, score FROM highscores ORDER BY score DESC LIMIT 10')
    top_scores = [{'name': row[0], 'score': row[1]} for row in c.fetchall()]
    conn.close()
    return jsonify(top_scores)

if __name__ == '__main__':
    app.run(debug=True)
# nudge
