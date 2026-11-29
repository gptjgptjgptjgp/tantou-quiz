(function () {
  "use strict";

  // 間違えた問題の id をこの名前でブラウザに保存する
  var STORAGE_KEY = "tantou-quiz:wrong-ids";

  var state = {
    subject: "すべて",
    mode: "all",      // "all" = 全部の問題 / "wrong" = 間違えた問題だけ
    list: [],         // 今回出題する問題
    index: 0,
    correct: 0,
    answered: false
  };

  // ---------- 便利関数 ----------
  function $(id) { return document.getElementById(id); }

  function show(screenId) {
    ["screen-home", "screen-quiz", "screen-result"].forEach(function (id) {
      $(id).hidden = id !== screenId;
    });
    window.scrollTo(0, 0);
  }

  function shuffle(array) {
    var a = array.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // ---------- 間違えた問題の保存 ----------
  function loadWrongIds() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var ids = raw ? JSON.parse(raw) : [];
      return Array.isArray(ids) ? ids : [];
    } catch (e) {
      return [];
    }
  }

  function saveWrongIds(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch (e) {
      // プライベートモードなどで保存できない場合は何もしない
    }
  }

  function addWrong(id) {
    var ids = loadWrongIds();
    if (ids.indexOf(id) === -1) {
      ids.push(id);
      saveWrongIds(ids);
    }
  }

  function removeWrong(id) {
    saveWrongIds(loadWrongIds().filter(function (x) { return x !== id; }));
  }

  // ---------- 出題する問題を選ぶ ----------
  function pickQuestions(subject, mode) {
    var wrongIds = loadWrongIds();
    return QUESTIONS.filter(function (q) {
      if (subject !== "すべて" && q.subject !== subject) return false;
      if (mode === "wrong" && wrongIds.indexOf(q.id) === -1) return false;
      return true;
    });
  }

  // ---------- スタート画面 ----------
  function refreshHome() {
    var count = pickQuestions(state.subject, "wrong").length;
    $("wrong-count").textContent = count;
    $("home-message").textContent = "";
  }

  function selectIn(containerId, button) {
    var buttons = $(containerId).querySelectorAll(".choice");
    Array.prototype.forEach.call(buttons, function (b) {
      b.classList.toggle("is-selected", b === button);
    });
  }

  function startQuiz(subject, mode) {
    var list = pickQuestions(subject, mode);
    if (list.length === 0) {
      show("screen-home");
      $("home-message").textContent = mode === "wrong"
        ? "この科目に間違えた問題はありません。"
        : "この科目の問題はまだありません。";
      return;
    }
    state.subject = subject;
    state.mode = mode;
    state.list = shuffle(list);
    state.index = 0;
    state.correct = 0;
    show("screen-quiz");
    renderQuestion();
  }

  // ---------- 問題画面 ----------
  function renderQuestion() {
    var q = state.list[state.index];
    var total = state.list.length;
    state.answered = false;

    $("quiz-subject").textContent = q.subject;
    $("quiz-progress").textContent = (state.index + 1) + " / " + total + " 問";
    $("progress-fill").style.width = (state.index / total * 100) + "%";
    $("quiz-text").textContent = q.text;

    var buttons = $("answer-buttons").querySelectorAll(".answer");
    Array.prototype.forEach.call(buttons, function (b) {
      b.disabled = false;
      b.classList.remove("is-chosen");
    });

    $("feedback").hidden = true;
    $("feedback").className = "feedback";
    window.scrollTo(0, 0);
  }

  function answer(choice, button) {
    if (state.answered) return;
    state.answered = true;

    var q = state.list[state.index];
    var isCorrect = choice === q.answer;

    var buttons = $("answer-buttons").querySelectorAll(".answer");
    Array.prototype.forEach.call(buttons, function (b) { b.disabled = true; });
    button.classList.add("is-chosen");

    if (isCorrect) {
      state.correct++;
      removeWrong(q.id); // 解き直して正解したら記録から外す
    } else {
      addWrong(q.id);
    }

    var fb = $("feedback");
    fb.className = "feedback " + (isCorrect ? "ok" : "ng");
    $("feedback-result").textContent = isCorrect ? "正解！" : "不正解";
    $("feedback-answer").textContent = q.answer;
    $("feedback-explain").textContent = q.explain;
    $("feedback-basis").textContent = q.basis;
    $("next-button").textContent =
      state.index + 1 < state.list.length ? "次へ" : "結果を見る";
    fb.hidden = false;
    $("progress-fill").style.width = ((state.index + 1) / state.list.length * 100) + "%";

    fb.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function next() {
    state.index++;
    if (state.index < state.list.length) {
      renderQuestion();
    } else {
      showResult();
    }
  }

  // ---------- 結果画面 ----------
  function showResult() {
    var total = state.list.length;
    var rate = Math.round(state.correct / total * 100);
    $("result-rate").textContent = rate;
    $("result-detail").textContent = total + "問中 " + state.correct + "問 正解";

    var wrongLeft = pickQuestions(state.subject, "wrong").length;
    $("result-wrong-note").textContent = wrongLeft > 0
      ? "間違えた問題として " + wrongLeft + "問 が記録されています。"
      : "記録されている間違えた問題はありません。";
    $("retry-wrong-button").hidden = wrongLeft === 0;

    show("screen-result");
  }

  // ---------- ボタンの動作をつなぐ ----------
  $("subject-buttons").addEventListener("click", function (e) {
    var b = e.target.closest(".choice");
    if (!b) return;
    state.subject = b.dataset.subject;
    selectIn("subject-buttons", b);
    refreshHome();
  });

  $("mode-buttons").addEventListener("click", function (e) {
    var b = e.target.closest(".choice");
    if (!b) return;
    state.mode = b.dataset.mode;
    selectIn("mode-buttons", b);
    $("home-message").textContent = "";
  });

  $("start-button").addEventListener("click", function () {
    startQuiz(state.subject, state.mode);
  });

  $("clear-wrong-button").addEventListener("click", function () {
    if (window.confirm("間違えた問題の記録をすべて消しますか？")) {
      saveWrongIds([]);
      refreshHome();
      $("home-message").textContent = "記録を消しました。";
    }
  });

  $("answer-buttons").addEventListener("click", function (e) {
    var b = e.target.closest(".answer");
    if (!b || b.disabled) return;
    answer(b.dataset.answer, b);
  });

  $("next-button").addEventListener("click", next);

  $("quit-button").addEventListener("click", function () {
    show("screen-home");
    refreshHome();
  });

  $("retry-wrong-button").addEventListener("click", function () {
    selectIn("mode-buttons", document.querySelector('[data-mode="wrong"]'));
    startQuiz(state.subject, "wrong");
  });

  $("home-button").addEventListener("click", function () {
    show("screen-home");
    refreshHome();
  });

  refreshHome();
})();
