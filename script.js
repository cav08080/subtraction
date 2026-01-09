/**
 * 繰り下がりの引き算練習アプリ
 * さくらんぼ計算による視覚的解説機能付き
 */

// ==========================================================================
// 問題データ
// ==========================================================================

const PROBLEMS = [
    { minuend: 18, subtrahend: 9 }, { minuend: 17, subtrahend: 9 }, { minuend: 17, subtrahend: 8 },
    { minuend: 16, subtrahend: 9 }, { minuend: 16, subtrahend: 8 }, { minuend: 15, subtrahend: 9 },
    { minuend: 15, subtrahend: 8 }, { minuend: 15, subtrahend: 7 }, { minuend: 15, subtrahend: 6 },
    { minuend: 14, subtrahend: 9 }, { minuend: 14, subtrahend: 8 }, { minuend: 14, subtrahend: 7 },
    { minuend: 14, subtrahend: 6 }, { minuend: 14, subtrahend: 5 }, { minuend: 13, subtrahend: 9 },
    { minuend: 13, subtrahend: 8 }, { minuend: 13, subtrahend: 7 }, { minuend: 13, subtrahend: 6 },
    { minuend: 13, subtrahend: 5 }, { minuend: 13, subtrahend: 4 }, { minuend: 12, subtrahend: 9 },
    { minuend: 12, subtrahend: 8 }, { minuend: 12, subtrahend: 7 }, { minuend: 12, subtrahend: 6 },
    { minuend: 12, subtrahend: 5 }, { minuend: 12, subtrahend: 4 }, { minuend: 12, subtrahend: 3 },
    { minuend: 11, subtrahend: 9 }, { minuend: 11, subtrahend: 8 }, { minuend: 11, subtrahend: 7 },
    { minuend: 11, subtrahend: 6 }, { minuend: 11, subtrahend: 5 }, { minuend: 11, subtrahend: 4 },
    { minuend: 11, subtrahend: 3 }, { minuend: 11, subtrahend: 2 }
];

// ==========================================================================
// アプリケーション状態
// ==========================================================================

const state = {
    usedProblems: [],
    currentProblem: null,
    streak: 0,
    highScore: 0,
    practiceCount: 0,
    explanationStep: 0,
    nextHandler: null,
    autoAdvanceTimer: null
};

// ==========================================================================
// DOM要素キャッシュ
// ==========================================================================

const $ = (id) => document.getElementById(id);

const els = {
    streak: $('streak'),
    highScore: $('highScore'),
    practiceCount: $('practiceCount'),
    content: $('content'),
    choices: $('choices'),
    instruction: $('instruction'),
    overlay: $('explanation-overlay'),
    expText: $('explanation-text'),
    exp: {
        minuend: $('exp-minuend-val'),
        subtrahend: $('exp-subtrahend-val'),
        ones: $('exp-ones-val'),
        lines: $('exp-lines-val'),
        split: $('exp-split-val'),
        step3: $('exp-step3-val'),
        step3sub: $('exp-step3-sub-val'),
        step3res: $('exp-step3-res-val'),
        step4: $('exp-step4-val'),
        step4ones: $('exp-step4-ones-val'),
        step4res: $('exp-step4-res-val'),
        step4total: $('exp-step4-total-val'),
        equals: $('exp-equals-val'),
        answer: $('exp-answer-val')
    }
};

// ==========================================================================
// データ永続化
// ==========================================================================

function loadData() {
    const today = new Date().toDateString();
    const saved = JSON.parse(localStorage.getItem('subtractionPractice') || 'null');

    if (saved?.date === today) {
        state.highScore = saved.highScore || 0;
        state.practiceCount = saved.practiceCount || 0;
    } else {
        state.highScore = 0;
        state.practiceCount = 0;
        saveData();
    }
    updateDisplay();
}

function saveData() {
    localStorage.setItem('subtractionPractice', JSON.stringify({
        date: new Date().toDateString(),
        highScore: state.highScore,
        practiceCount: state.practiceCount
    }));
    updateDisplay();
}

function updateDisplay() {
    els.highScore.textContent = state.highScore;
    els.practiceCount.textContent = state.practiceCount;
    els.streak.textContent = state.streak;
}

function scheduleMidnightReset() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(() => {
        state.highScore = 0;
        state.practiceCount = 0;
        state.streak = 0;
        saveData();
        scheduleMidnightReset();
    }, midnight - now);
}

// ==========================================================================
// 問題生成
// ==========================================================================

function getNextProblem() {
    if (state.usedProblems.length === PROBLEMS.length) {
        state.usedProblems = [];
    }

    const available = PROBLEMS
        .map((p, i) => ({ problem: p, index: i }))
        .filter(item => !state.usedProblems.includes(item.index));

    const choice = available[Math.floor(Math.random() * available.length)];
    state.usedProblems.push(choice.index);
    return choice.problem;
}

function generateChoices(answer) {
    const wrongCandidates = [-2, -1, 1, 2]
        .map(d => answer + d)
        .filter(v => v >= 0 && v <= 18);

    const choices = [answer];
    while (choices.length < 3 && wrongCandidates.length > 0) {
        const idx = Math.floor(Math.random() * wrongCandidates.length);
        choices.push(wrongCandidates.splice(idx, 1)[0]);
    }
    return choices.sort(() => Math.random() - 0.5);
}

// ==========================================================================
// ゲームフロー
// ==========================================================================

function showProblem() {
    state.currentProblem = getNextProblem();
    const answer = state.currentProblem.minuend - state.currentProblem.subtrahend;

    els.content.innerHTML = `<div class="problem">${state.currentProblem.minuend} - ${state.currentProblem.subtrahend}</div>`;
    els.instruction.textContent = '答えを選んでください';
    els.choices.innerHTML = '';
    els.choices.classList.remove('hidden');

    generateChoices(answer).forEach(val => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = val;
        btn.onclick = (e) => {
            e.stopPropagation();
            handleAnswer(val, btn, answer);
        };
        els.choices.appendChild(btn);
    });
}

function handleAnswer(selected, btn, correct) {
    document.querySelectorAll('.choice-btn').forEach(b => b.disabled = true);
    cleanupListeners();

    state.practiceCount++;
    const isCorrect = selected === correct;

    if (isCorrect) {
        btn.classList.add('correct');
        state.streak++;
        if (state.streak > state.highScore) state.highScore = state.streak;
        els.instruction.textContent = '正解！3秒後に次へ（画面クリックでスキップ）';
    } else {
        btn.classList.add('incorrect');
        state.streak = 0;
        document.querySelectorAll('.choice-btn')
            .forEach(b => { if (parseInt(b.textContent) === correct) b.classList.add('correct'); });
        els.instruction.textContent = `残念！正しい答えは ${correct} です。クリックで解説をみる`;
    }

    saveData();

    const proceed = (e) => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        cleanupListeners();
        clearTimeout(state.autoAdvanceTimer);
        isCorrect ? showProblem() : startExplanation();
    };

    if (isCorrect) {
        state.autoAdvanceTimer = setTimeout(proceed, 3000);
    }

    setupListener(proceed);
}

// ==========================================================================
// イベントリスナー管理
// ==========================================================================

function setupListener(handler) {
    state.nextHandler = (e) => {
        if (e.type === 'keydown' && e.code !== 'Space') return;
        handler(e);
    };

    setTimeout(() => {
        document.addEventListener('click', state.nextHandler, true);
        document.addEventListener('keydown', state.nextHandler);
    }, 100);
}

function cleanupListeners() {
    if (state.nextHandler) {
        document.removeEventListener('click', state.nextHandler, true);
        document.removeEventListener('keydown', state.nextHandler);
        state.nextHandler = null;
    }
}

// ==========================================================================
// 解説機能（さくらんぼ計算）
// ==========================================================================

function startExplanation() {
    state.explanationStep = 0;
    const { minuend, subtrahend } = state.currentProblem;
    const ones = minuend % 10;
    const remainder = 10 - subtrahend;

    // 値を設定
    els.exp.minuend.textContent = minuend;
    els.exp.subtrahend.textContent = subtrahend;
    els.exp.ones.textContent = ones;
    els.exp.step3sub.textContent = subtrahend;
    els.exp.step3res.textContent = remainder;
    els.exp.step4ones.textContent = ones;
    els.exp.step4res.textContent = remainder;
    els.exp.step4total.textContent = ones + remainder;
    els.exp.answer.textContent = minuend - subtrahend;

    // 表示をリセット
    els.exp.subtrahend.className = '';
    els.exp.ones.className = 'sakuranbo-num';
    els.exp.lines.style.visibility = 'hidden';
    [els.exp.split, els.exp.step3, els.exp.step4, els.exp.equals, els.exp.answer]
        .forEach(el => el.classList.add('hidden-element'));
    document.querySelector('.explanation-hint').textContent = 'クリックしてすすむ';

    els.overlay.classList.remove('hidden');
    advanceExplanation();

    setupListener((e) => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        advanceExplanation();
    });
}

function advanceExplanation() {
    state.explanationStep++;
    const { minuend, subtrahend } = state.currentProblem;
    const ones = minuend % 10;
    const remainder = 10 - subtrahend;

    switch (state.explanationStep) {
        case 1:
            els.exp.subtrahend.classList.add('highlight-red');
            els.expText.innerHTML = `${ones} から <span class="highlight-red">${subtrahend}</span> は ひけない`;
            break;

        case 2:
            els.exp.lines.style.visibility = 'visible';
            els.exp.split.classList.remove('hidden-element');
            els.expText.innerHTML = `${minuend} を ${ones} と <span class="highlight-blue">10</span> に 分ける`;
            break;

        case 3:
            els.exp.step3.classList.remove('hidden-element');
            els.expText.innerHTML = `<span class="highlight-blue">10</span> から <span class="highlight-red">${subtrahend}</span> を ひくと ${remainder}`;
            break;

        case 4:
            els.exp.ones.classList.add('highlight-blue', 'highlighted-box');
            els.exp.step4.classList.remove('hidden-element');
            els.exp.equals.classList.remove('hidden-element');
            els.exp.answer.classList.remove('hidden-element');
            els.expText.innerHTML = `残しておいた <span class="highlight-blue">${ones}</span> と <span class="highlight-blue">${remainder}</span> を たすと 答えは ${minuend - subtrahend}`;
            document.querySelector('.explanation-hint').textContent = 'クリックしてつぎの問題へ';
            break;

        default:
            els.overlay.classList.add('hidden');
            cleanupListeners();
            showProblem();
            break;
    }
}

// ==========================================================================
// アプリケーション初期化
// ==========================================================================

loadData();
scheduleMidnightReset();
showProblem();
